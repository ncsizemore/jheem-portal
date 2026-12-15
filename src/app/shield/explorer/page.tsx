import CityExplorer from '@/components/CityExplorer';
import ExplorerPreloads from '@/components/analysis/ExplorerPreloads';
import ShieldCityMap from '@/components/shield/ShieldCityMap';
import { shieldMsaConfig } from '@/config/model-configs';
import { shieldLocations } from '@/config/shield';

export const metadata = { title: 'Doxy-PEP scenarios | SHIELD | JHEEM Portal' };

export default function ShieldExplorerPage() {
  return (
    <>
      <ExplorerPreloads config={shieldMsaConfig} />
      <CityExplorer
        config={shieldMsaConfig}
        map={<ShieldCityMap />}
        availableLocations={shieldLocations}
      />
    </>
  );
}
