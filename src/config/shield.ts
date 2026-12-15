import { shieldMsaConfig } from './model-configs';
import { resultDataReleases } from './result-data-releases';

export const shieldBinding = resultDataReleases[shieldMsaConfig.id];
/** Cities with results in the bound release. */
export const shieldLocations = shieldMsaConfig.locations.filter(
  (location) => shieldBinding?.locations[location],
);
