#!/usr/bin/env -S node --import tsx
/**
 * Make exported SHIELD results readable by a portal running on this machine.
 *
 *   node --import tsx scripts/prepare-shield-local.ts --output PRIVATE_DIR EXPORT_DIR...
 *   node --import tsx scripts/prepare-shield-local.ts --output STAGING_DIR --publish BASE_URL EXPORT_DIR...
 *
 * EXPORT_DIR is a completed export holding export-record.json. The output directory must be
 * outside this repository: the results are unpublished.
 *
 * Without --publish, only a link to the output (public/data/shield-local) and .env.local are
 * written here, and git ignores both. With --publish, nothing here changes: the output holds the
 * files exactly as uploaded (gzip, for Content-Encoding: gzip), uploads.tsv listing each one,
 * and binding.json for src/config/preview-result-releases.json.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { packResults, sha256 } from './lib/result-data-pack';
import { removeRestrictedSources } from './lib/restricted-sources';
import { shieldMsaConfig as config } from '../src/config/model-configs';
import type { AggregatedLocationData } from '../src/hooks/useCityData';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const at = args.indexOf('--output');
if (at < 0 || !args[at + 1]) throw new Error('--output PRIVATE_DIR is required');
const output = path.resolve(args[at + 1]);
const pub = args.indexOf('--publish');
const publishUrl = pub < 0 ? undefined : args[pub + 1];
if (pub >= 0 && !/^https:\/\/[^/]+\/[a-z0-9-]+$/.test(publishUrl ?? ''))
  throw new Error('--publish needs a base URL such as https://cdn.example/shield-preview');
const options = new Set([at, at + 1, ...(pub < 0 ? [] : [pub, pub + 1])]);
const exports = args.filter((_, i) => !options.has(i));
if (publishUrl && fs.existsSync(output) && fs.readdirSync(output).length)
  throw new Error('The staging directory must be new or empty');
if (!exports.length) throw new Error('Give at least one EXPORT_DIR');
if (!path.relative(root, output).startsWith('..'))
  throw new Error('PRIVATE_DIR must be outside this repository');

interface ExportRecord {
  schema: string;
  status: string;
  location: string;
  files: { path: string; bytes: number; sha256: string }[];
}

/** Use only files the exporter recorded, unchanged since it finished. */
function verifyExport(directory: string): ExportRecord {
  const record: ExportRecord = JSON.parse(
    fs.readFileSync(path.join(directory, 'export-record.json'), 'utf8'),
  );
  if (record.schema !== 'shield-website-export/1' || record.status !== 'complete')
    throw new Error(`${directory} is not a completed SHIELD export`);
  if (!config.locations.includes(record.location))
    throw new Error(`Unknown SHIELD location ${record.location}`);
  for (const file of record.files) {
    const bytes = fs.readFileSync(path.join(directory, file.path));
    if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256)
      throw new Error(`${file.path} does not match the export record`);
  }
  const listed = new Set(record.files.map((file) => file.path));
  for (const entry of fs.readdirSync(path.join(directory, 'plots'), {
    recursive: true,
    withFileTypes: true,
  })) {
    const name = path.relative(directory, path.join(entry.parentPath, entry.name));
    if (entry.isFile() && !listed.has(name))
      throw new Error(`${name} is not in the export record`);
  }
  return record;
}

const locations: Record<string, unknown> = {};
const uploads: string[] = ['key\tstored_bytes\tdecoded_bytes\tsha256_of_decoded'];
for (const directory of exports.map((value) => path.resolve(value))) {
  const { location, files } = verifyExport(directory);
  if (locations[location]) throw new Error(`${location} was given twice`);
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'shield-aggregate-'));
  const aggregate = path.join(scratch, `${location}.json`);
  // The same aggregation step the site's data workflow runs.
  execFileSync(
    process.execPath,
    ['--import', 'tsx', 'scripts/aggregate-city-data.ts', path.join(directory, 'plots'), aggregate],
    { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] },
  );
  const aggregated: AggregatedLocationData = JSON.parse(
    fs.readFileSync(aggregate, 'utf8'),
  );
  fs.unlinkSync(aggregate);
  fs.rmdirSync(scratch);
  const { data, observations, removed } = removeRestrictedSources(
    aggregated,
    JSON.parse(
      fs.readFileSync(path.join(directory, 'observations', `${location}.json`), 'utf8'),
    ),
  );
  const bytes = Buffer.from(JSON.stringify(data));
  const plots = files.filter((file) => file.path.startsWith('plots/')).length;
  if (data.metadata.city !== location || data.metadata.file_count !== plots)
    throw new Error(`${location}: expected ${plots} plots, aggregated ${data.metadata.file_count}`);
  const packed = packResults(
    data,
    config.id,
    { url: `${config.dataUrl}/${location}.json`, sha256: sha256(bytes), bytes: bytes.length },
    observations,
  );
  for (const [name, content] of packed.files) {
    const destination = path.join(output, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true, mode: 0o700 });
    // Published files are stored compressed; a local server sends plain JSON.
    const decoded = gunzipSync(content);
    fs.writeFileSync(destination, publishUrl ? content : decoded, { mode: 0o600 });
    uploads.push([name, content.length, decoded.length, sha256(decoded)].join('\t'));
  }
  locations[location] = packed.ref;
  console.log(
    `${location}: ${plots} plots, scenarios ${data.metadata.scenarios.join(', ')}; ${removed} restricted observation rows removed`,
  );
}

if (publishUrl) {
  fs.writeFileSync(path.join(output, 'uploads.tsv'), uploads.join('\n') + '\n', { mode: 0o600 });
  fs.writeFileSync(
    path.join(output, 'binding.json'),
    JSON.stringify({ [config.id]: { baseUrl: publishUrl, locations } }, null, 2) + '\n',
    { mode: 0o600 },
  );
  console.log(`Staged ${uploads.length - 1} files for ${Object.keys(locations).length} cities. Nothing in this repository changed.`);
  process.exit(0);
}

const link = path.join(root, 'public/data/shield-local');
if (!fs.lstatSync(link, { throwIfNoEntry: false })) fs.symlinkSync(output, link);
else if (fs.realpathSync(link) !== fs.realpathSync(output))
  throw new Error(`${link} already points somewhere else`);
const environment = path.join(root, '.env.local');
const key = 'NEXT_PUBLIC_LOCAL_RESULT_RELEASES=';
const kept = fs.existsSync(environment)
  ? fs.readFileSync(environment, 'utf8').split('\n').filter((line) => line && !line.startsWith(key))
  : [];
const releases = { [config.id]: { baseUrl: '/data/shield-local', locations } };
fs.writeFileSync(environment, [...kept, `${key}'${JSON.stringify(releases)}'`, ''].join('\n'), {
  mode: 0o600,
});
console.log(`Bound ${Object.keys(locations).length} of ${config.locations.length} cities in .env.local. Restart the portal to pick them up.`);
