/** Reader-facing definitions, based on the EHE and Ryan White outcome specifications.
 * Keep storage keys unchanged. Outcome units remain authoritative in each release.
 */
export interface OutcomeDefinition {
  label: string;
  description: string;
  group: string;
  note?: string;
}
const HIV = 'HIV outcomes';
const PREVENTION = 'Prevention and testing';
const RW = 'Ryan White services';
const CLIENT_NOTE =
  'These are modeled client populations. After a funding interruption, the count does not indicate that funded services continue to be delivered.';
export const OUTCOME_DEFINITIONS: Record<string, OutcomeDefinition> = {
  incidence: {
    label: 'New HIV infections',
    description:
      'The number of new HIV infections each year. An infection may occur before it is diagnosed.',
    group: HIV,
  },
  new: {
    label: 'New HIV diagnoses',
    description:
      'The number of people newly diagnosed with HIV each year, including infections acquired in earlier years.',
    group: HIV,
  },
  'diagnosed.prevalence': {
    label: 'People living with diagnosed HIV',
    description:
      'The modeled number of people living with HIV who have received a diagnosis.',
    group: HIV,
  },
  awareness: {
    label: 'HIV diagnosis awareness',
    description:
      'The percentage of people living with HIV who know their diagnosis.',
    group: HIV,
  },
  suppression: {
    label: 'Viral suppression',
    description:
      'The percentage of people with diagnosed HIV whose virus is suppressed by treatment.',
    group: HIV,
  },
  testing: {
    label: 'HIV testing in the past year',
    description:
      'The modeled percentage of adults tested for HIV in the past year.',
    group: PREVENTION,
    note: 'Testing rates are converted to annual proportions and weighted by the modeled adult population without HIV. Age-group results begin at 18 years.',
  },
  'prep.uptake': {
    label: 'People prescribed PrEP',
    description:
      'The number of people receiving a PrEP prescription in the past year. PrEP (pre-exposure prophylaxis) is medication to prevent HIV.',
    group: PREVENTION,
  },
  'prep.uptake.proportion': {
    label: 'PrEP coverage',
    description:
      'The percentage of people with indications for PrEP who received a prescription in the past year.',
    group: PREVENTION,
  },
  'rw.clients': {
    label: 'Ryan White clients',
    description:
      'The modeled number of people associated with any Ryan White services.',
    group: RW,
    note: CLIENT_NOTE,
  },
  'adap.clients': {
    label: 'ADAP clients',
    description:
      'The modeled number of clients associated with the AIDS Drug Assistance Program (ADAP).',
    group: RW,
    note: CLIENT_NOTE,
  },
  'non.adap.clients': {
    label: 'Clients of other Ryan White services',
    description:
      'The modeled number of clients associated with Ryan White services other than ADAP. These clients may also use ADAP.',
    group: RW,
    note: CLIENT_NOTE,
  },
  'oahs.clients': {
    label: 'Outpatient care clients (OAHS)',
    description:
      'The modeled number of clients associated with Ryan White Outpatient Ambulatory Health Services (OAHS).',
    group: RW,
    note: CLIENT_NOTE,
  },
  'adap.proportion': {
    label: 'ADAP clients relative to other service clients',
    description:
      'ADAP client count divided by the number of clients of other Ryan White services, expressed as a percentage. These service groups can overlap.',
    group: RW,
  },
  'adap.suppression': {
    label: 'Viral suppression among ADAP clients',
    description:
      'The percentage of AIDS Drug Assistance Program (ADAP) clients whose HIV is suppressed by treatment.',
    group: RW,
  },
  'oahs.suppression': {
    label: 'Viral suppression among outpatient care clients',
    description:
      'The percentage of Ryan White Outpatient Ambulatory Health Services (OAHS) clients whose HIV is suppressed by treatment.',
    group: RW,
  },
};

const SYPHILIS = 'Syphilis outcomes';
const POPULATION = 'Population';
/** SHIELD models syphilis. It shares storage keys such as `incidence` with the
 * HIV models, so it must never fall through to the HIV definitions above.
 * Based on the outcome descriptions in SHIELD's model specification.
 */
const SHIELD_OUTCOME_DEFINITIONS: Record<string, OutcomeDefinition> = {
  incidence: {
    label: 'New syphilis infections',
    description:
      'The number of people infected with syphilis each year. An infection may occur before it is diagnosed, or never be diagnosed.',
    group: SYPHILIS,
  },
  'diagnosis.total': {
    label: 'Syphilis diagnoses, all stages',
    description: 'The number of syphilis diagnoses each year, at any stage.',
    group: SYPHILIS,
  },
  'diagnosis.ps': {
    label: 'Primary and secondary syphilis diagnoses',
    description:
      'The number of people diagnosed with primary or secondary syphilis each year. These are the stages with symptoms.',
    group: SYPHILIS,
  },
  'diagnosis.el.misclassified': {
    label: 'Early latent syphilis diagnoses',
    description:
      'The number of diagnoses reported as early latent syphilis each year.',
    group: SYPHILIS,
    note: 'The model allows for misclassified stages, as in reported data. This count includes some infections that are really at another stage.',
  },
  'diagnosis.late.misclassified': {
    label: 'Late syphilis diagnoses',
    description:
      'The number of diagnoses reported as late latent, tertiary or central nervous system syphilis each year. The observed data also count infections of unknown duration.',
    group: SYPHILIS,
    note: 'The model allows for misclassified stages, as in reported data. This count includes some infections that are really early latent.',
  },
  'prop.male.ps.diag.among.msm': {
    label: 'MSM share of male primary and secondary diagnoses',
    description:
      'The percentage of primary and secondary syphilis diagnoses in males that are among men who have sex with men (MSM).',
    group: SYPHILIS,
  },
  'ps.diag.rate.among.msm': {
    label: 'Primary and secondary diagnosis rate among MSM',
    description:
      'Primary and secondary syphilis diagnoses among men who have sex with men (MSM), divided by the MSM population.',
    group: SYPHILIS,
  },
  'doxy.coverage': {
    label: 'People using Doxy-PEP',
    description:
      'The number of eligible men who have sex with men (MSM) using Doxy-PEP each year. Doxy-PEP is doxycycline taken after sex to prevent syphilis and other bacterial infections.',
    group: PREVENTION,
    note: 'Coverage percentages in the scenario names are shares of eligible MSM, not of all MSM or of the whole population.',
  },
  'hiv.testing': {
    label: 'HIV testing in the past year',
    description:
      'The modeled percentage of people who received an HIV test in the past year.',
    group: PREVENTION,
  },
  population: {
    label: 'Population',
    description: 'The modeled population size.',
    group: POPULATION,
  },
  deaths: {
    label: 'Deaths',
    description: 'The number of deaths from any cause each year.',
    group: POPULATION,
  },
  'fertility.rate': {
    label: 'Fertility rate',
    description: 'The modeled fertility rate.',
    group: POPULATION,
  },
  immigration: {
    label: 'People moving in',
    description: 'The number of people moving into the area.',
    group: POPULATION,
  },
  emigration: {
    label: 'People moving out',
    description: 'The number of people moving out of the area.',
    group: POPULATION,
  },
};

/** Group order in the outcome menu. */
export const OUTCOME_GROUPS = [
  HIV,
  SYPHILIS,
  PREVENTION,
  RW,
  POPULATION,
  'Other outcomes',
];

export function outcomeDefinitionsFor(
  modelId?: string,
): Record<string, OutcomeDefinition> {
  return modelId?.startsWith('shield-')
    ? SHIELD_OUTCOME_DEFINITIONS
    : OUTCOME_DEFINITIONS;
}

export function getOutcomeDefinition(
  key: string,
  fallback?: string,
  modelId?: string,
): OutcomeDefinition {
  return (
    outcomeDefinitionsFor(modelId)[key] ?? {
      label: fallback || key.replace(/[._]/g, ' '),
      description:
        'Model estimates for the selected outcome, location, and scenario.',
      group: 'Other outcomes',
    }
  );
}

export const SUMMARY_LABELS: Record<string, string> = {
  'mean.and.interval': 'Average (mean)',
  'median.and.interval': 'Median',
  'individual.simulation': 'Individual simulations',
};
export function summaryDescription(statistic: string, intervals: boolean) {
  const main =
    statistic === 'individual.simulation'
      ? 'Each line shows one model simulation.'
      : statistic === 'median.and.interval'
        ? 'Lines show the median (middle estimate) across model simulations.'
        : 'Lines show the average (mean) across model simulations.';
  return (
    main +
    (intervals && statistic !== 'individual.simulation'
      ? ' Shaded bands show the middle 95% of simulated estimates for each year.'
      : '')
  );
}
