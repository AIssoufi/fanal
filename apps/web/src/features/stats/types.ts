import type { StatsPeriod } from '../../api/types';

/** One period of the Stats screen, with the texts that the mockup gives it. */
export interface StatsPeriodOption {
  /** Period asked of the API. */
  value: StatsPeriod;
  /** Short name, on its button: "30 jours". */
  label: string;
  /** Long name, above the title and in the summary of the chart: "30 derniers jours". */
  longLabel: string;
  /** Step of the chart, beside its title: "Par semaine". */
  unit: string;
  /** Start of the label of a week under the chart: "Sem. " for "Sem. 45", "S" for "S38". */
  weekPrefix: string;
}
