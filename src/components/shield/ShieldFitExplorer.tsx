'use client';

import Link from 'next/link';
import FitChart, {
  type FitEstimate,
  type FitObservation,
} from '@/components/calibration/FitChart';
import { shieldMsaConfig } from '@/config/model-configs';
import { shieldBinding, shieldLocations } from '@/config/shield';
import { ALL_CITIES } from '@/data/cities';
import {
  updateAnalysisQuery,
  useAnalysisQuery,
  useAnalysisReady,
} from '@/hooks/useAnalysisQuery';
import {
  useFitObservations,
  useResultManifest,
  useResultPlot,
} from '@/hooks/useResultData';
import type { PlotDataFile } from '@/types/native-plotting';
import type {
  FitObservationPanel,
  FitObservationRow,
} from '@/types/result-data';
import { getFacetChoices, resolveFacet } from '@/utils/analysisFacets';
import { formatValue, type Observation } from '@/utils/calibration';
import { observationGeography, sourceName } from '@/utils/observationLabels';
import {
  getOutcomeDefinition,
  OUTCOME_GROUPS,
  outcomeDefinitionsFor,
} from '@/utils/outcomeDefinitions';

const MODEL = shieldMsaConfig.id;
const FIT = 'calibration';
const STATISTIC = 'median.and.interval';
const DEFAULT_TARGET = 'diagnosis.ps';
const cities = ALL_CITIES.filter((city) => shieldLocations.includes(city.code));
const selectClass =
  'mt-2 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-blue-700 disabled:bg-slate-100';

const sourceLabel = (point: Observation) => sourceName(point.manager_source);
const seriesName = (point: Observation) =>
  `${sourceLabel(point)} · ${point.stratum.location}`;

function chartUnit(plot: PlotDataFile) {
  if (plot.metadata.outcome_metadata?.display_as_percent) return 'percent';
  return /rate|per person/.test(plot.metadata.y_label) ? 'rate' : 'count';
}

function toObservation(row: FitObservationRow, city: string): FitObservation {
  return {
    year: row.year_start,
    value: row.value,
    stratum: { location: observationGeography(row.location, city) },
    manager_source: row.source,
    manager_ontology: '',
    public_source_ids: [],
    outsideWindow: row.in_fit_window === false,
  };
}

/** One chart per population group, over the years that have observations. */
function fitPanels(
  plot: PlotDataFile,
  rows: FitObservationRow[],
  city: string,
) {
  const annual = rows.filter((row) => !row.is_range);
  const first = Math.min(...annual.map((row) => row.year_start));
  const last = Math.max(...annual.map((row) => row.year_start));
  const groups = [
    ...new Set((plot.sim ?? []).map((point) => point['facet.by1'] ?? '')),
  ].sort();
  return groups.map((group) => ({
    group,
    posterior: (plot.sim ?? [])
      .filter(
        (point) =>
          (point['facet.by1'] ?? '') === group &&
          point.year >= first &&
          point.year <= last,
      )
      .map(
        (point): FitEstimate => ({
          year: point.year,
          stratum: {},
          q025: point['value.lower']!,
          q500: point.value,
          q975: point['value.upper']!,
        }),
      )
      .sort((a, b) => a.year - b.year),
    observations: annual
      .filter((row) => (row['facet.by1'] ?? '') === group)
      .map((row) => toObservation(row, city)),
  }));
}

export default function ShieldFitExplorer() {
  const ready = useAnalysisReady();
  return (
    <div className="min-h-screen w-full bg-[#f7f9fb]">
      {ready ? (
        <FitView />
      ) : (
        <p className="p-8" role="status">
          Loading model fit…
        </p>
      )}
    </div>
  );
}

function FitView() {
  const query = useAnalysisQuery();
  const requested = query.get('loc');
  const city = requested ?? cities[0].code;
  const cityName = cities.find((item) => item.code === city)?.name;
  const release = useResultManifest(shieldBinding, MODEL, city);
  const fit = useFitObservations(shieldBinding, release.manifest);
  const targets = release.manifest?.data[FIT];
  const requestedTarget = query.get('target') ?? DEFAULT_TARGET;
  const target = targets?.[requestedTarget] ? requestedTarget : DEFAULT_TARGET;
  const facets = getFacetChoices(targets?.[target]?.[STATISTIC]);
  const facet = resolveFacet(query.get('facet') ?? 'none', facets);
  const result = useResultPlot(shieldBinding, release.manifest, {
    scenario: FIT,
    outcome: target,
    statistic: STATISTIC,
    facet,
  });
  const error = release.error || fit.error || result.error;
  const observed = fit.observations?.panels.find(
    (panel) =>
      panel.scenario_id === FIT &&
      panel.outcome === target &&
      panel.facet === facet,
  );
  const definition = getOutcomeDefinition(target, undefined, MODEL);
  const order = Object.keys(outcomeDefinitionsFor(MODEL));
  const isTarget = !!fit.observations?.fit_windows.components.some(
    ({ outcome_for_sim }) => [outcome_for_sim].flat().includes(target),
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-hopkins-blue">
          SHIELD · Model evidence
        </p>
        <h1
          className="mt-3 text-4xl text-slate-900 sm:text-5xl"
          style={{ fontFamily: 'var(--font-newsreader)' }}
        >
          How well does the model fit?
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-slate-600">
          Compare the calibrated model with observed syphilis, testing and
          population data. All available years are shown, including years the
          calibration did not use.
        </p>
      </div>

      <div className="mt-7 grid gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3 sm:p-6">
        <label className="text-sm font-medium text-slate-700">
          City
          <select
            className={selectClass}
            value={cityName ? city : ''}
            onChange={(event) =>
              updateAnalysisQuery({ loc: event.target.value })
            }
          >
            {!cityName && <option value="">Choose a city</option>}
            {cities.map((item) => (
              <option key={item.code} value={item.code}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Target
          <select
            className={selectClass}
            disabled={!targets}
            value={target}
            onChange={(event) =>
              updateAnalysisQuery({ target: event.target.value, facet: null })
            }
          >
            {OUTCOME_GROUPS.map((group) => {
              const keys = Object.keys(targets ?? { [target]: {} })
                .filter(
                  (key) =>
                    getOutcomeDefinition(key, undefined, MODEL).group === group,
                )
                .sort((a, b) => order.indexOf(a) - order.indexOf(b));
              return keys.length ? (
                <optgroup key={group} label={group}>
                  {keys.map((key) => (
                    <option key={key} value={key}>
                      {getOutcomeDefinition(key, undefined, MODEL).label}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })}
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">
          Breakdown
          <select
            className={selectClass}
            disabled={facets.length < 2}
            value={facet}
            onChange={(event) =>
              updateAnalysisQuery({ facet: event.target.value })
            }
          >
            {facets.map((choice) => (
              <option key={choice.key} value={choice.key}>
                {choice.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 p-5 text-red-900"
        >
          <p>{error}</p>
          <button
            className="mt-3 font-medium underline"
            onClick={() => {
              release.retry();
              fit.retry();
              result.retry();
            }}
          >
            Retry loading
          </button>
        </div>
      )}

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section
          className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-7"
          aria-label="Model fit"
          aria-busy={!error && !(result.plot && fit.observations)}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {fit.observations
              ? isTarget
                ? 'Calibration target'
                : 'Not a calibration target · shown for context'
              : 'Model fit'}
          </p>
          <h2 className="mt-2 text-xl font-semibold leading-snug text-slate-900">
            {definition.label}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {cityName}
            {result.plot && ` · ${unitText(result.plot)}`}
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            {definition.description}
          </p>
          {result.plot && fit.observations ? (
            <FitResult
              key={`${city}/${target}/${facet}`}
              plot={result.plot}
              observed={observed}
              city={city}
              facet={facet}
              target={target}
              label={definition.label}
              isTarget={isTarget}
            />
          ) : (
            !error && (
              <p
                role="status"
                className="py-16 text-center text-slate-500"
              >
                Loading model fit…
              </p>
            )
          )}
        </section>

        <aside className="space-y-6 text-sm text-slate-600">
          <section>
            <h2 className="font-semibold text-slate-900">Reading the chart</h2>
            <p className="mt-2 leading-relaxed">
              The line is the model median. The band holds the middle 95% of
              simulations. Symbols show observed data, one symbol per source
              and area.
            </p>
            <p className="mt-3 leading-relaxed">
              The band describes uncertainty in the model, not in the observed
              values.
            </p>
          </section>
          <section className="border-t border-slate-200 pt-5">
            <h2 className="font-semibold text-slate-900">
              What the fit used
            </h2>
            <p className="mt-2 leading-relaxed">
              Paler symbols fall outside the years, sources or groups the
              calibration was set up to use. For the rest, the results do not
              record whether each value entered the fit.
            </p>
          </section>
          {fit.observations && (
            <section className="border-t border-slate-200 pt-5">
              <h2 className="font-semibold text-slate-900">Source data</h2>
              <p className="mt-2 break-words text-xs leading-relaxed">
                {result.plot?.metadata.scenario_label}. Observed data:{' '}
                {fit.observations.observations_from.release}.
              </p>
              <p className="mt-2 text-xs leading-relaxed">
                Data from local health departments are left out, because some
                departments restrict reuse.
              </p>
            </section>
          )}
        </aside>
      </div>
      <p className="mt-8 text-sm text-slate-500">
        See projections under Doxy-PEP coverage in the{' '}
        <Link
          className="text-hopkins-blue underline"
          href={`/shield/explorer?loc=${encodeURIComponent(city)}`}
        >
          scenario explorer
        </Link>
        .
      </p>
    </div>
  );
}

function unitText(plot: PlotDataFile) {
  return chartUnit(plot) === 'percent' ? 'Percent' : plot.metadata.y_label;
}

function FitResult({
  plot,
  observed,
  city,
  facet,
  target,
  label,
  isTarget,
}: {
  plot: PlotDataFile;
  observed?: FitObservationPanel;
  city: string;
  facet: string;
  target: string;
  label: string;
  isTarget: boolean;
}) {
  const rows = observed?.rows ?? [];
  const unit = chartUnit(plot);
  const statewide = [
    ...new Set(
      rows
        .filter((row) => row.location !== city)
        .map((row) => observationGeography(row.location, city)),
    ),
  ];
  if (!rows.length)
    return (
      <p className="my-7 rounded-md bg-slate-50 p-5 text-slate-600">
        {target === 'fertility.rate'
          ? 'The calibration uses fertility rates by age and race together. Those can’t be combined into a single rate, so no observed values are shown here.'
          : 'No observed data are available for this breakdown.'}
      </p>
    );
  const panels = fitPanels(plot, rows, city);
  const ranges = rows.filter((row) => row.is_range);
  const shown = panels.filter((panel) => panel.observations.length);
  const empty = panels.filter((panel) => !panel.observations.length);
  return (
    <>
      {shown.length > 0 && (
        <div className="mt-6 space-y-9">
          {shown.map((panel) => (
            <div key={panel.group} data-fit-panel={panel.group || 'Total'}>
              {panel.group && (
                <h3 className="mb-2 text-base font-semibold text-slate-900">
                  {panel.group}
                </h3>
              )}
              <FitChart
                posterior={panel.posterior}
                observations={panel.observations}
                unit={unit}
                label={panel.group ? `${label}, ${panel.group}` : label}
                sourceLabel={sourceLabel}
                seriesName={seriesName}
              />
            </div>
          ))}
        </div>
      )}
      {ranges.length > 0 && (
        <RangeTable
          rows={ranges}
          estimates={observed?.model_over_ranges ?? []}
          city={city}
          unit={unit}
        />
      )}
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-600">
        {shown.length > 1 && <p>Each group has its own vertical scale.</p>}
        {shown.length > 0 && empty.length > 0 && (
          <p>
            No observed data for {empty.map((panel) => panel.group).join(', ')}.
          </p>
        )}
        {facet === 'race' && (
          <p>
            Each group combines several reported categories. A year is left
            blank when any of those categories was not reported, even if others
            were.
          </p>
        )}
        {statewide.length > 0 && (
          <p className="rounded-md bg-amber-50 p-4 text-amber-950">
            Some observed values here are for {statewide.join(', ')}, not the
            metro area.
          </p>
        )}
        {!isTarget && (
          <p>The calibration did not fit to this measure.</p>
        )}
      </div>
    </>
  );
}

function RangeTable({
  rows,
  estimates,
  city,
  unit,
}: {
  rows: FitObservationRow[];
  estimates: NonNullable<FitObservationPanel['model_over_ranges']>;
  city: string;
  unit: string;
}) {
  const grouped = rows.some((row) => row['facet.by1']);
  const cell = 'border-b border-slate-100 p-2';
  return (
    <div className="mt-6">
      <p className="text-sm leading-relaxed text-slate-600">
        These observations are totals over several years, so they are compared
        with the model’s total over the same years.
      </p>
      <div
        className="mt-3 overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Scrollable multi-year comparison"
      >
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">
            Observed multi-year totals and the model over the same years
          </caption>
          <thead>
            <tr>
              {[
                'Years',
                ...(grouped ? ['Group'] : []),
                'Observed',
                'Model median',
                'Model 95% interval',
                'Source',
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="border-b border-slate-300 p-2 font-medium"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const model = estimates.find(
                (estimate) =>
                  estimate.year === row.year_label &&
                  estimate['facet.by1'] === row['facet.by1'],
              );
              return (
                <tr key={index}>
                  <td className={`${cell} whitespace-nowrap`}>
                    {row.year_label.replace('-', '–')}
                  </td>
                  {grouped && <td className={cell}>{row['facet.by1']}</td>}
                  <td className={cell}>{formatValue(row.value, unit)}</td>
                  <td className={cell}>
                    {model ? formatValue(model.value, unit) : '—'}
                  </td>
                  <td className={cell}>
                    {model
                      ? `${formatValue(model['value.lower'], unit)}–${formatValue(model['value.upper'], unit)}`
                      : '—'}
                  </td>
                  <td className={cell}>
                    {sourceName(row.source)} ·{' '}
                    {observationGeography(row.location, city)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
