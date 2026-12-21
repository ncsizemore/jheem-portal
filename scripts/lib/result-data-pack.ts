import { createHash } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { deepStrictEqual } from 'node:assert';
import type { AggregatedLocationData } from '../../src/hooks/useCityData';
import type {
  FitObservations,
  ResultArtifactRef,
  ResultManifest,
} from '../../src/types/result-data';
import { getFacetChoices } from '../../src/utils/analysisFacets';
import { removeRestrictedSources } from './restricted-sources';
import {
  parseFitObservations,
  parseResultManifest,
  validateResultRef,
  type ResultArtifactKind,
} from '../../src/utils/resultData';

export const sha256 = (bytes: Uint8Array | string) =>
  createHash('sha256').update(bytes).digest('hex');

/** Repackage only: all plot properties, ordering and values survive. Observations
 * survive too, except sources the model does not republish (restricted-sources.ts). */
export function packResults(
  source_data: AggregatedLocationData,
  model: string,
  source: ResultManifest['source'],
  source_observations?: unknown,
) {
  if (source_observations !== undefined)
    parseFitObservations(source_observations, source_data.metadata.city);
  const { data, observations, removed } = removeRestrictedSources(
    model,
    source_data,
    source_observations as FitObservations | undefined,
  );
  const files = new Map<string, Buffer>();
  const manifest: ResultManifest = {
    schema_version: 'jheem-results/v1',
    model,
    metadata: data.metadata,
    source,
    outcome_labels: {},
    data: {},
  };
  function store(
    value: unknown,
    kind: ResultArtifactKind,
  ): ResultArtifactRef {
    const bytes = Buffer.from(JSON.stringify(value));
    const hash = sha256(bytes);
    const ref = {
      path: `results-v1/${kind}/${hash}.json`,
      sha256: hash,
      bytes: bytes.length,
    };
    validateResultRef(ref, kind);
    const compressed = gzipSync(bytes);
    // Validate the exact artifact that will be uploaded, not a parallel in-memory copy.
    deepStrictEqual(JSON.parse(gunzipSync(compressed).toString('utf8')), value);
    files.set(ref.path, compressed);
    return ref;
  }
  for (const [scenario, outcomes] of Object.entries(data.data)) {
    manifest.data[scenario] = {};
    for (const [outcome, summaries] of Object.entries(outcomes)) {
      manifest.data[scenario][outcome] = {};
      for (const [statistic, plots] of Object.entries(summaries)) {
        const selectable = new Set(
          getFacetChoices(plots).map((choice) => choice.key),
        );
        manifest.data[scenario][outcome][statistic] = {};
        for (const [facet, plot] of Object.entries(plots)) {
          for (const [key, value] of Object.entries({
            city: data.metadata.city,
            scenario,
            outcome,
            statistic,
            facet,
          })) {
            if (plot.metadata[key as keyof typeof plot.metadata] !== value)
              throw new Error(
                `Plot identity mismatch: ${data.metadata.city}/${scenario}/${outcome}/${statistic}/${facet}: ${key}`,
              );
          }
          manifest.data[scenario][outcome][statistic][facet] = {
            ...store(plot, 'plots'),
            selectable: selectable.has(facet),
          };
          manifest.outcome_labels[outcome] ||=
            plot.metadata.outcome_metadata?.display_name || outcome;
        }
      }
    }
  }
  if (observations !== undefined) {
    manifest.observations = store(observations, 'observations');
  }
  parseResultManifest(manifest, model, data.metadata.city);
  const ref = store(manifest, 'manifests');
  return { manifest, ref, files, removed };
}
