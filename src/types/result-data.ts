import type { AggregatedLocationData } from '@/hooks/useCityData';

/** Hashes and sizes refer to decoded UTF-8 JSON, before HTTP gzip encoding. */
export interface ResultArtifactRef {
  path: string;
  sha256: string;
  bytes: number;
}
export interface ResultPlotRef extends ResultArtifactRef {
  selectable: boolean;
}
export type ResultCatalog = Record<
  string,
  Record<string, Record<string, Record<string, ResultPlotRef>>>
>;
export interface ResultManifest {
  schema_version: 'jheem-results/v1';
  model: string;
  metadata: AggregatedLocationData['metadata'];
  source: { url: string; sha256: string; bytes: number };
  outcome_labels: Record<string, string>;
  data: ResultCatalog;
  /** Observations behind a model-fit view, where a release includes them. */
  observations?: ResultArtifactRef;
}
/** One observed value as the release recorded it. */
export interface FitObservationRow {
  year_label: string;
  year_start: number;
  year_end: number;
  is_range: boolean;
  value: number;
  source: string;
  location: string;
  'facet.by1'?: string;
  /** Year, source and grouping fall inside the fit's window. This does not
   * establish that the value entered the fit. Null when not recorded. */
  in_fit_window: boolean | null;
}
/** Model totals over the same multi-year period as a range observation. */
export interface FitRangeEstimate {
  year: string;
  value: number;
  'value.lower': number;
  'value.upper': number;
  'facet.by1'?: string;
}
export interface FitObservationPanel {
  scenario_id: string;
  outcome: string;
  facet: string;
  rows: FitObservationRow[];
  model_over_ranges?: FitRangeEstimate[];
}
export interface FitObservations {
  city: string;
  observations_from: { release: string };
  fit_windows: { components: { outcome_for_sim: string | string[] }[] };
  panels: FitObservationPanel[];
}
export interface ResultReleaseBinding {
  baseUrl: string;
  locations: Record<string, ResultArtifactRef>;
}
export interface ResultSelection {
  scenario: string;
  outcome: string;
  statistic: string;
  facet: string;
}
