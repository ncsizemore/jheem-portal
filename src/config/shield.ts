import { shieldMsaConfig } from './model-configs';
import { resultDataReleases } from './result-data-releases';

export const shieldBinding = resultDataReleases[shieldMsaConfig.id];
/** Cities with results in the bound release. */
export const shieldLocations = shieldMsaConfig.locations.filter(
  (location) => shieldBinding?.locations[location],
);

/**
 * The one setting for the model-fit pages. When false, /shield/calibration is
 * "not found" and no page, menu or map links to it. On while the study team
 * reviews the preview; whether they go live waits for that review.
 */
export const shieldShowsModelFit = true;
