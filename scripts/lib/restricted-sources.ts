import type { AggregatedLocationData } from '../../src/hooks/useCityData';
import type { FitObservations } from '../../src/types/result-data';

/**
 * Observation sources the portal does not republish. Some local health
 * departments restrict reuse of their data, and the release does not say which
 * department a value came from, so the whole source is left out.
 */
export const RESTRICTED_SOURCES = ['lhd'];
const allowed = (row: { source: string }) =>
  !RESTRICTED_SOURCES.includes(row.source);

/** Remove restricted observations everywhere they are stored. Model values are untouched. */
export function removeRestrictedSources(
  data: AggregatedLocationData,
  observations: FitObservations,
) {
  let removed = 0;
  const keep = <T extends { source: string }>(rows: T[]) => {
    const kept = rows.filter(allowed);
    removed += rows.length - kept.length;
    return kept;
  };
  const results = structuredClone(data);
  for (const outcomes of Object.values(results.data))
    for (const statistics of Object.values(outcomes))
      for (const facets of Object.values(statistics))
        for (const plot of Object.values(facets))
          if (Array.isArray(plot.obs)) plot.obs = keep(plot.obs);
  const fit = {
    ...observations,
    panels: observations.panels.map((panel) => ({
      ...panel,
      rows: keep(panel.rows),
    })),
  };
  return { data: results, observations: fit, removed };
}
