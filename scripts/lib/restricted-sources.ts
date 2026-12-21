import type { AggregatedLocationData } from '../../src/hooks/useCityData';
import type { FitObservations } from '../../src/types/result-data';

/**
 * Observation sources a model's releases do not republish, applied when results
 * are packed, by every route that packs them. Some local health departments
 * restrict reuse of their data, and the managers do not say which department a
 * value came from, so the whole source is left out.
 *
 * Ryan White is deliberately absent: its live releases still carry `lhd` rows,
 * and whether to remove them is the presenter's decision (parked 2026-12-15).
 * Adding a model here changes its next packed release, not anything already live.
 */
export const RESTRICTED_SOURCES_BY_MODEL: Record<string, string[]> = {
  'shield-msa': ['lhd'],
};

/** Remove a model's restricted observations everywhere they are stored. Model values are untouched. */
export function removeRestrictedSources<O extends FitObservations | undefined>(
  model: string,
  data: AggregatedLocationData,
  observations: O,
): { data: AggregatedLocationData; observations: O; removed: number } {
  const restricted = RESTRICTED_SOURCES_BY_MODEL[model];
  if (!restricted?.length) return { data, observations, removed: 0 };
  let removed = 0;
  const keep = <T extends { source: string }>(rows: T[]) => {
    const kept = rows.filter((row) => !restricted.includes(row.source));
    removed += rows.length - kept.length;
    return kept;
  };
  const results = structuredClone(data);
  for (const outcomes of Object.values(results.data))
    for (const statistics of Object.values(outcomes))
      for (const facets of Object.values(statistics))
        for (const plot of Object.values(facets))
          if (Array.isArray(plot.obs)) plot.obs = keep(plot.obs);
  const fit = observations && {
    ...observations,
    panels: observations.panels.map((panel) => ({
      ...panel,
      rows: keep(panel.rows),
    })),
  };
  return { data: results, observations: fit as O, removed };
}
