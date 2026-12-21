'use client';

import dynamic from 'next/dynamic';
import ExplorerMapPanel from '@/components/maps/ExplorerMapPanel';
import { shieldMsaConfig } from '@/config/model-configs';
import { shieldLocations, shieldShowsModelFit } from '@/config/shield';
import { ALL_CITIES } from '@/data/cities';
import { updateAnalysisQuery } from '@/hooks/useAnalysisQuery';

const GeographicMap = dynamic(
  () => import('@/components/maps/GeographicMap'),
  { ssr: false },
);

const cities = ALL_CITIES.filter((city) => shieldLocations.includes(city.code));
const total = shieldMsaConfig.locations.length;
const selectCity = (code: string) => updateAnalysisQuery({ loc: code });
const ignore = () => {};
// Every study city is labelled. The default atlas list skips Phoenix,
// Philadelphia and Baltimore; this order lets the crowded East Coast fit.
const labelPriority = ['Seattle', 'Los Angeles', 'Phoenix', 'Houston', 'Chicago', 'Atlanta', 'Miami', 'New York', 'Baltimore', 'Philadelphia'];

export default function ShieldCityMap() {
  return (
    <div className="atlas-explorer">
      <div className="atlas-layout">
        <ExplorerMapPanel
          id="shield-explorer-instructions"
          eyebrow="SHIELD · Syphilis city study"
          title="Explore Doxy-PEP scenarios"
          description="Compare how Doxy-PEP use among eligible men who have sex with men could affect syphilis outcomes in US metropolitan areas."
          calibrationHref={shieldShowsModelFit ? '/shield/calibration' : undefined}
          status={
            cities.length < total
              ? `Results are loaded for ${cities.length} of the study’s ${total} metropolitan areas.`
              : undefined
          }
          legend={
            <p className="atlas-key-note">
              Each marker is a metropolitan area in the study. Markers do not
              show results.
            </p>
          }
        >
          <label htmlFor="shield-explorer-location">
            Choose a metropolitan area
          </label>
          <select
            id="shield-explorer-location"
            value=""
            onChange={(event) => {
              if (event.target.value) selectCity(event.target.value);
            }}
          >
            <option value="">Select a city to explore…</option>
            {cities.map((city) => (
              <option key={city.code} value={city.code}>
                {city.name}
              </option>
            ))}
          </select>
        </ExplorerMapPanel>
        <GeographicMap
          mode="city"
          title="SHIELD study areas"
          subtitle={`${cities.length} metropolitan area${cities.length === 1 ? '' : 's'} with results`}
          locations={cities}
          onSelect={selectCity}
          onPreview={ignore}
          onLeave={ignore}
          onMove={ignore}
          labelPriority={labelPriority}
        />
      </div>
    </div>
  );
}
