import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { packResults, sha256 } from './lib/result-data-pack.ts';
import {
  ResultCache,
  fetchResultJson,
  parseFitObservations,
  parseResultManifest,
  parseResultPlot,
  validateResultRef,
} from '../src/utils/resultData.ts';
const source = fs.readFileSync('tests/fixtures/baltimore-results.json');
const original = JSON.parse(source);
const packed = packResults(original, 'ryan-white', {
  url: 'https://example.org/C.12580.json',
  sha256: sha256(source),
  bytes: source.length,
});

test('every compressed plot round-trips without changing any scientific or metadata field', () => {
  let count = 0;
  for (const [scenario, outcomes] of Object.entries(original.data))
    for (const [outcome, summaries] of Object.entries(outcomes))
      for (const [statistic, facets] of Object.entries(summaries))
        for (const [facet, plot] of Object.entries(facets)) {
          const ref = packed.manifest.data[scenario][outcome][statistic][facet];
          const bytes = gunzipSync(packed.files.get(ref.path));
          assert.equal(bytes.length, ref.bytes);
          assert.equal(sha256(bytes), ref.sha256);
          assert.deepEqual(JSON.parse(bytes), plot);
          count++;
        }
  assert.equal(count, original.metadata.file_count);
  assert.deepEqual(packed.manifest.metadata, original.metadata);
  assert.ok(
    packed.manifest.data.cessation.incidence['mean.and.interval'].none.bytes <
      10000,
  );
});

test('the catalogue preserves valid combinations and rejects mislabeled or mismatched data', () => {
  assert.ok(
    packed.manifest.data.cessation.incidence['mean.and.interval']['sex+risk']
      .selectable,
  );
  const badSource = structuredClone(original);
  badSource.data.cessation.incidence['mean.and.interval'].none.metadata.city =
    'C.12060';
  assert.throws(
    () => packResults(badSource, 'ryan-white', packed.manifest.source),
    /identity mismatch/,
  );
  assert.throws(() =>
    parseResultManifest(packed.manifest, 'other-model', 'C.12580'),
  );
  assert.throws(
    () => parseResultManifest(packed.manifest, 'ryan-white', 'C.12060'),
    /selected location/,
  );
  const ref =
    packed.manifest.data.cessation.incidence['mean.and.interval'].none;
  assert.throws(() =>
    validateResultRef({ ...ref, path: '../../escape.json' }, 'plots'),
  );
  assert.throws(
    () =>
      parseResultPlot(
        original.data.cessation.incidence['mean.and.interval'].none,
        'C.12580',
        {
          scenario: 'cessation',
          outcome: 'suppression',
          statistic: 'mean.and.interval',
          facet: 'none',
        },
      ),
    /selected analysis/,
  );
});

test('verified reader rejects corruption and oversized streams before using the result', async () => {
  const realFetch = globalThis.fetch;
  const bytes = Buffer.from('{"value":1}');
  const ref = {
    path: `results-v1/plots/${sha256(bytes)}.json`,
    sha256: sha256(bytes),
    bytes: bytes.length,
  };
  const read = () =>
    fetchResultJson('https://example.org', ref, new AbortController().signal);
  try {
    globalThis.fetch = async () => new Response(bytes);
    assert.deepEqual(await read(), { value: 1 });
    globalThis.fetch = async () => new Response('{"value":2}');
    await assert.rejects(read(), /published release/);
    globalThis.fetch = async () => new Response(Buffer.alloc(bytes.length + 1));
    await assert.rejects(read(), /size did not match/);
    globalThis.fetch = async () => new Response(bytes.subarray(1));
    await assert.rejects(read(), /size did not match/);
    globalThis.fetch = async () => new Response('', { status: 404 });
    await assert.rejects(read(), /not available/);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test('plot retention is bounded by both decoded size and recency', () => {
  const cache = new ResultCache(10, 2);
  cache.set('a', { value: 1 }, 4);
  cache.set('b', { value: 2 }, 4);
  assert.deepEqual(cache.get('a'), { value: 1 });
  cache.set('c', { value: 3 }, 4);
  assert.equal(cache.get('b'), undefined);
  cache.set('d', { value: 4 }, 8);
  assert.equal(cache.get('a'), undefined);
  assert.equal(cache.get('c'), undefined);
  cache.set('oversized', {}, 11);
  assert.equal(cache.get('oversized'), undefined);
  assert.deepEqual(cache.get('d'), { value: 4 });
});

test('render-time cache reads do not change eviction order', () => {
  const cache = new ResultCache(100, 2);
  cache.set('a', { value: 1 }, 10);
  cache.set('b', { value: 2 }, 10);
  assert.deepEqual(cache.peek('a'), { value: 1 });
  cache.set('c', { value: 3 }, 10);
  assert.equal(cache.peek('a'), undefined);
  assert.deepEqual(cache.get('b'), { value: 2 });
  cache.set('d', { value: 4 }, 10);
  assert.equal(cache.peek('c'), undefined);
});

test('every configured prerun location has a pinned immutable manifest', async () => {
  const { modelConfigs } = await import('../src/config/model-configs.ts');
  const bindings = JSON.parse(
    fs.readFileSync('src/config/result-data-releases.json'),
  );
  // Unpublished studies are bound only on a local machine. Remove a model from
  // this list when its release is pinned; the check below enforces that.
  const awaitingPublication = ['shield-msa'];
  for (const model of awaitingPublication) assert.equal(bindings[model], undefined);
  // Preview bindings are only for unpublished studies, and only at a preview path.
  const previews = JSON.parse(
    fs.readFileSync('src/config/preview-result-releases.json'),
  );
  for (const [model, preview] of Object.entries(previews)) {
    assert.ok(awaitingPublication.includes(model), model);
    assert.match(preview.baseUrl, /^https:\/\/d320iym4dtm9lj\.cloudfront\.net\/[a-z0-9-]+-preview$/);
    for (const [location, ref] of Object.entries(preview.locations)) {
      assert.ok(modelConfigs[model].locations.includes(location), location);
      validateResultRef(ref, 'manifests');
    }
  }
  const published = Object.entries(modelConfigs).filter(
    ([model]) => !awaitingPublication.includes(model),
  );
  assert.deepEqual(
    Object.keys(bindings).sort(),
    published.map(([model]) => model).sort(),
  );
  for (const [model, config] of published) {
    assert.equal(bindings[model].baseUrl, config.dataUrl);
    assert.deepEqual(
      Object.keys(bindings[model].locations).sort(),
      [...config.locations].sort(),
    );
    for (const ref of Object.values(bindings[model].locations))
      validateResultRef(ref, 'manifests');
  }
});

test('default entry pointers match all pinned releases and refuse other selections or stale pins', async () => {
  const { getResultEntryPlot } = await import(
    '../src/config/result-entry-plots.ts'
  );
  const { modelConfigs } = await import('../src/config/model-configs.ts');
  const releases = JSON.parse(
    fs.readFileSync('src/config/result-data-releases.json'),
  );
  const entries = JSON.parse(
    fs.readFileSync('src/config/result-entry-plots.json'),
  );
  let count = 0;
  for (const [model, binding] of Object.entries(releases)) {
    const config = modelConfigs[model];
    for (const [location, ref] of Object.entries(binding.locations)) {
      const selection = {
        scenario: config.scenarios[0].id,
        outcome: config.defaults.outcome,
        statistic: config.defaults.statistic,
        facet: 'none',
      };
      const entry = entries[model][location];
      assert.equal(entry.manifest, ref.sha256);
      assert.deepEqual(entry.selection, selection);
      assert.deepEqual(
        getResultEntryPlot(binding, model, location, selection),
        entry.plot,
      );
      validateResultRef(entry.plot, 'plots');
      assert.equal(
        getResultEntryPlot(
          {
            ...binding,
            locations: { [location]: { ...ref, sha256: 'a'.repeat(64) } },
          },
          model,
          location,
          selection,
        ),
        undefined,
      );
      for (const key of Object.keys(selection))
        assert.equal(
          getResultEntryPlot(binding, model, location, {
            ...selection,
            [key]: 'different',
          }),
          undefined,
        );
      count++;
    }
  }
  assert.equal(count, 90);
  for (const file of fs
    .readdirSync('tests/fixtures/result-data')
    .filter((name) => name.endsWith('-manifest.json'))) {
    const manifest = JSON.parse(
      fs.readFileSync(`tests/fixtures/result-data/${file}`),
    );
    const entry = entries[manifest.model][manifest.metadata.city];
    const s = entry.selection;
    assert.deepEqual(
      entry.plot,
      manifest.data[s.scenario][s.outcome][s.statistic][s.facet],
    );
  }
});

// Synthetic: the shape of a model-fit observations file, with made-up values.
const fitObservations = {
  schema: 'shield-observations/1',
  city: 'C.12580',
  observations_from: { release: 'example-manager' },
  fit_windows: { components: [{ outcome_for_sim: 'incidence' }] },
  panels: [
    {
      scenario_id: 'calibration',
      outcome: 'incidence',
      facet: 'none',
      rows: [
        { year_label: '2020', year_start: 2020, year_end: 2020, is_range: false, value: 0, source: 'example', location: 'C.12580', in_fit_window: true },
        { year_label: '2011-2015', year_start: 2011, year_end: 2015, is_range: true, value: 12, source: 'example', location: 'MD', in_fit_window: false },
      ],
    },
  ],
};

test('a model fit keeps its observations as a separate verified file', () => {
  const withFit = packResults(original, 'ryan-white', packed.manifest.source, fitObservations);
  const ref = withFit.manifest.observations;
  validateResultRef(ref, 'observations');
  const bytes = gunzipSync(withFit.files.get(ref.path));
  assert.equal(sha256(bytes), ref.sha256);
  assert.deepEqual(JSON.parse(bytes), fitObservations);
  // Plots are unchanged by adding observations.
  assert.deepEqual(withFit.manifest.data, packed.manifest.data);
  assert.equal(packed.manifest.observations, undefined);
  assert.throws(() => parseFitObservations(fitObservations, 'C.12060'), /selected location/);
  const broken = structuredClone(fitObservations);
  broken.panels[0].rows[0].value = 'zero';
  assert.throws(() => packResults(original, 'ryan-white', packed.manifest.source, broken));
  const tampered = structuredClone(withFit.manifest);
  tampered.observations.path = 'results-v1/plots/' + ref.sha256 + '.json';
  assert.throws(() => parseResultManifest(tampered, 'ryan-white', 'C.12580'));
});

test('packing leaves out each model\'s restricted sources, and only that model\'s', () => {
  const rows = (source) =>
    Object.values(source.data).flatMap((o) =>
      Object.values(o).flatMap((s) =>
        Object.values(s).flatMap((f) =>
          Object.values(f).flatMap((p) => (Array.isArray(p.obs) ? p.obs : [])),
        ),
      ),
    );
  const data = structuredClone(original);
  const plot = data.data.cessation.testing['mean.and.interval'].none;
  plot.obs.push({ ...plot.obs[0], source: 'lhd', value: 987654 });
  const observations = structuredClone(fitObservations);
  observations.panels[0].rows.push({ ...observations.panels[0].rows[0], source: 'lhd', value: 987654 });
  const restricted = rows(data).filter((row) => row.source === 'lhd').length;
  assert.ok(restricted > 1);
  // SHIELD: no restricted value survives anywhere, and model values are untouched.
  const shield = packResults(data, 'shield-msa', packed.manifest.source, observations);
  assert.equal(shield.removed, restricted + 1);
  for (const [name, bytes] of shield.files)
    assert.doesNotMatch(gunzipSync(bytes).toString('utf8'), /987654|"lhd"/, name);
  const keptPlot = shield.manifest.data.cessation.testing['mean.and.interval'].none;
  const kept = JSON.parse(gunzipSync(shield.files.get(keptPlot.path)));
  assert.deepEqual(kept.sim, plot.sim);
  assert.deepEqual(kept.obs, plot.obs.filter((row) => row.source !== 'lhd'));
  const keptFit = JSON.parse(gunzipSync(shield.files.get(shield.manifest.observations.path)));
  assert.deepEqual(keptFit, fitObservations);
  // The caller's data is not modified.
  assert.equal(rows(data).filter((row) => row.source === 'lhd').length, restricted);
  // Ryan White is packed exactly as given; its policy is a pending decision.
  const ryanWhite = packResults(data, 'ryan-white', packed.manifest.source, observations);
  assert.equal(ryanWhite.removed, 0);
  for (const [scenario, outcomes] of Object.entries(data.data))
    for (const [outcome, summaries] of Object.entries(outcomes))
      for (const [statistic, facets] of Object.entries(summaries))
        for (const [facet, original_plot] of Object.entries(facets)) {
          const ref = ryanWhite.manifest.data[scenario][outcome][statistic][facet];
          assert.deepEqual(JSON.parse(gunzipSync(ryanWhite.files.get(ref.path))), original_plot);
        }
});
