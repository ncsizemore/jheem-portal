import { STATE_CODE_TO_NAME } from '@/data/states';

/** Reader-facing names for observation sources and geographies. */
const SOURCE_NAMES: Record<string, string> = {
  brfss: 'BRFSS survey',
  'cdc.aggregated.county': 'CDC county data, summed',
  'cdc.sti.surveillance.reports': 'CDC STI surveillance reports',
  'cdc.wonder.aggregated.population': 'CDC WONDER',
  'cdc.wonder.natality': 'CDC WONDER natality',
  'census.aggregated.population': 'US Census, county data summed',
  'census.population': 'US Census',
  mmwr: 'CDC MMWR',
};

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source;
}

/** State values describe the whole state, not the metro area being shown. */
export function observationGeography(location: string, city: string): string {
  if (location === city) return 'metro area';
  const state = STATE_CODE_TO_NAME[location];
  return state ? `${state} (statewide)` : location;
}
