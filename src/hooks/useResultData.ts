'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import type {
  FitObservations,
  ResultArtifactRef,
  ResultManifest,
  ResultPlotRef,
  ResultReleaseBinding,
  ResultSelection,
} from '@/types/result-data';
import type { PlotDataFile } from '@/types/native-plotting';
import {
  fetchResultJson,
  parseFitObservations,
  parseResultManifest,
  parseResultPlot,
  ResultCache,
  validateResultRef,
  type ResultArtifactKind,
} from '@/utils/resultData';

const manifests = new ResultCache<unknown>(4 * 1024 * 1024, 8);
// Small summaries should survive a normal exploration session. Large breakdowns
// still share the same decoded-byte budget; this is not a JS heap-size limit.
const plots = new ResultCache<unknown>(16 * 1024 * 1024, 64);

function useArtifact(
  baseUrl: string | undefined,
  ref: ResultArtifactRef | undefined,
  kind: ResultArtifactKind,
) {
  const key =
    baseUrl && ref ? `${baseUrl}/${ref.path}:${ref.sha256}:${ref.bytes}` : '';
  const cache = kind === 'manifests' ? manifests : plots;
  const [retryCount, setRetryCount] = useState(0);
  const [state, setState] = useState<{
    key: string;
    data?: unknown;
    error?: string;
  }>({ key: '' });
  const retry = useCallback(() => setRetryCount((value) => value + 1), []);
  // Only key primitives participate in request lifetime; rebuilt ref objects do not reload data.
  const path = ref?.path,
    hash = ref?.sha256,
    bytes = ref?.bytes;
  useEffect(() => {
    if (!key || !baseUrl || !path || !hash || !bytes) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    async function load() {
      try {
        const reference = { path: path!, sha256: hash!, bytes: bytes! };
        validateResultRef(reference, kind);
        const cached = cache.get(key);
        if (cached) {
          if (active) setState({ key, data: cached });
          return;
        }
        setState({ key });
        const data = await fetchResultJson(
          baseUrl!,
          reference,
          controller.signal,
        );
        if (!active) return;
        controller.signal.throwIfAborted();
        cache.set(key, data, reference.bytes);
        setState({ key, data });
      } catch (error) {
        if (active)
          setState({
            key,
            error:
              error instanceof Error && error.name === 'AbortError'
                ? 'Loading took too long. Please retry.'
                : error instanceof Error
                  ? error.message
                  : 'Results could not be loaded. Please retry.',
          });
      } finally {
        clearTimeout(timer);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [key, baseUrl, path, hash, bytes, kind, cache, retryCount]);
  // Resolve verified cache hits in this render, before the request effect. Never
  // borrow the previous selection's data, including on rapid back/forward changes.
  const current = state.key === key ? state : undefined;
  const data = cache.peek(key) ?? current?.data;
  const error = data ? undefined : current?.error;
  return {
    data,
    error,
    loading: !!key && !data && !error,
    retry,
  };
}

export function useResultManifest(
  binding: ResultReleaseBinding | undefined,
  model: string,
  location: string,
) {
  const result = useArtifact(
    binding?.baseUrl,
    binding?.locations[location],
    'manifests',
  );
  const parsed = useMemo(() => {
    if (!result.data) return { manifest: null };
    try {
      return { manifest: parseResultManifest(result.data, model, location) };
    } catch (caught) {
      return {
        manifest: null,
        error:
          caught instanceof Error
            ? caught.message
            : 'These results could not be verified.',
      };
    }
  }, [result.data, model, location]);
  const manifest: ResultManifest | null = parsed.manifest;
  let error = result.error || parsed.error;
  if (!binding?.locations[location])
    error = 'Results are not available for this location.';
  return {
    manifest,
    error,
    loading: !error && !manifest,
    retry: result.retry,
  };
}

export function useResultPlot(
  binding: ResultReleaseBinding | undefined,
  manifest: ResultManifest | null,
  selection: ResultSelection,
  entryPlot?: ResultPlotRef,
) {
  const ref = manifest
    ? manifest.data[selection.scenario]?.[selection.outcome]?.[
        selection.statistic
      ]?.[selection.facet]
    : entryPlot;
  const result = useArtifact(
    binding?.baseUrl,
    ref?.selectable ? ref : undefined,
    'plots',
  );
  let plot: PlotDataFile | null = null;
  let error = result.error;
  if (manifest && !ref?.selectable)
    error = 'This combination is not available. Choose another result.';
  if (result.data && manifest) {
    try {
      plot = parseResultPlot(result.data, manifest.metadata.city, selection);
    } catch (caught) {
      error =
        caught instanceof Error
          ? caught.message
          : 'These results could not be verified.';
    }
  }
  return {
    plot,
    error,
    loading: !!manifest && !error && !plot,
    retry: result.retry,
  };
}

/** Observations for a model-fit view. They arrive separately from the plots. */
export function useFitObservations(
  binding: ResultReleaseBinding | undefined,
  manifest: ResultManifest | null,
) {
  const result = useArtifact(
    binding?.baseUrl,
    manifest?.observations,
    'observations',
  );
  const city = manifest?.metadata.city;
  const parsed = useMemo<{
    observations: FitObservations | null;
    error?: string;
  }>(() => {
    if (!result.data || !city) return { observations: null };
    try {
      return { observations: parseFitObservations(result.data, city) };
    } catch (caught) {
      return {
        observations: null,
        error:
          caught instanceof Error
            ? caught.message
            : 'These results could not be verified.',
      };
    }
  }, [result.data, city]);
  let error = result.error || parsed.error;
  if (manifest && !manifest.observations)
    error = 'Observed data are not available for this location.';
  return { ...parsed, error, retry: result.retry };
}
