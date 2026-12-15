'use client';

import type { ReactNode } from 'react';
import {
  useAnalysisQuery,
  useAnalysisReady,
  updateAnalysisQuery,
} from '@/hooks/useAnalysisQuery';
import { ALL_CITIES } from '@/data/cities';
import { ryanWhiteConfig, type ModelConfig } from '@/config/model-configs';
import AnalysisView from '@/components/AnalysisView';
import ExplorerFrame from '@/components/analysis/ExplorerFrame';
import CityExplorerMap from '@/components/maps/CityExplorerMap';

export default function CityExplorer({
  config = ryanWhiteConfig,
  map = <CityExplorerMap />,
  availableLocations = config.locations,
}: {
  config?: ModelConfig;
  map?: ReactNode;
  availableLocations?: string[];
}) {
  const locations = ALL_CITIES.filter((city) =>
    availableLocations.includes(city.code),
  );
  const ready = useAnalysisReady();
  const query = useAnalysisQuery();
  const location = locations.find((city) => city.code === query.get('loc'));
  return (
    <ExplorerFrame
      ready={ready}
      map={map}
      analysis={
        location ? (
          <AnalysisView
            config={config}
            locationCode={location.code}
            availableLocations={locations}
            onLocationChange={(code) => updateAnalysisQuery({ loc: code })}
            onBackToMap={() => updateAnalysisQuery({ loc: null })}
          />
        ) : null
      }
    />
  );
}
