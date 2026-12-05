import type { FigureCard } from '../../../components/FigureCards/types';
import { formatAccountsHint, formatCount } from '../../stats/utils/figures';
import { DASHBOARD_TEXTS } from '../constants/texts';
import type { AccountCount, DraftCount, PublishedCount, ScheduledCount } from './counts';

/** Parameters of {@link hintFor}. */
interface HintForParams {
  /** The count that the line speaks of. */
  count: number;
  /** Writes the line. */
  text: () => string;
}

/**
 * Gives the line under a figure only when its count says something.
 *
 * @param params The count and the line it gives.
 * @returns The line, or `undefined` for a count of zero or a value that is not a count.
 */
function hintFor({ count, text }: HintForParams): string | undefined {
  const hasSomething = Number.isFinite(count) && count > 0;
  return hasSomething ? text() : undefined;
}

/** Rules of the plural in French, which writes 0 and 1 in the singular. */
const pluralRules = new Intl.PluralRules('fr-FR');

/**
 * Writes the drafts with a date, under « Brouillons » on a tablet.
 *
 * @param dated Drafts with a planned date.
 * @returns « 3 datés », « 1 daté ».
 */
function formatDated(dated: number): string {
  const isSingular = pluralRules.select(dated) === 'one';
  return `${formatCount(dated)} ${isSingular ? DASHBOARD_TEXTS.datedOne : DASHBOARD_TEXTS.dated}`;
}

/** Parameters of {@link buildDashboardFigures}. */
export interface BuildDashboardFiguresParams {
  /** Name of the current month, « décembre ». */
  month: string;
  /** Name of the previous month, « novembre ». */
  previousMonth: string;
  /** Posts still to go out this month. */
  scheduled: ScheduledCount;
  /** Drafts of the workspace. */
  drafts: DraftCount;
  /** Publications of the previous month. */
  published: PublishedCount;
  /** Social accounts of the workspace. */
  accounts: AccountCount;
}

/**
 * Writes the four key figures of the Dashboard mockup. A line under a figure shows only when its
 * count is above zero: « dont 0 aujourd’hui » would say nothing. On a tablet, the labels and lines
 * are shorter (« Programmées », « en décembre »), as in the TabletHome mockup; a phone shows the
 * first two only, as the MobileHome mockup does.
 *
 * @param params The months and the counts.
 * @returns « Programmées en décembre », « Brouillons », « Publiées en novembre » and « Comptes
 *   connectés », with their figures and lines.
 * @example
 *   buildDashboardFigures({ month: 'décembre', previousMonth: 'novembre',
 *     scheduled: { total: 8, today: 2 }, drafts: { total: 4, dated: 3 },
 *     published: { publications: 38, accounts: 5 }, accounts: { connected: 5, expiring: 1 } });
 *   // [{ label: 'Programmées en décembre', value: '8', hint: 'dont 2 aujourd’hui' }, …]
 */
export function buildDashboardFigures({
  month,
  previousMonth,
  scheduled,
  drafts,
  published,
  accounts,
}: BuildDashboardFiguresParams): FigureCard[] {
  return [
    {
      label: `${DASHBOARD_TEXTS.scheduledIn} ${month}`,
      value: formatCount(scheduled.total),
      hint: hintFor({
        count: scheduled.today,
        text: () =>
          `${DASHBOARD_TEXTS.including} ${formatCount(scheduled.today)} ${DASHBOARD_TEXTS.today}`,
      }),
      compactLabel: DASHBOARD_TEXTS.scheduled,
      compactHint: `${DASHBOARD_TEXTS.in} ${month}`,
    },
    {
      label: DASHBOARD_TEXTS.drafts,
      value: formatCount(drafts.total),
      hint: hintFor({
        count: drafts.dated,
        text: () => `${formatCount(drafts.dated)} ${DASHBOARD_TEXTS.withPlannedDate}`,
      }),
      compactHint: hintFor({ count: drafts.dated, text: () => formatDated(drafts.dated) }) ?? '',
    },
    {
      label: `${DASHBOARD_TEXTS.publishedIn} ${previousMonth}`,
      value: formatCount(published.publications),
      hint: hintFor({
        count: published.accounts,
        text: () => formatAccountsHint(published.accounts),
      }),
      compactLabel: DASHBOARD_TEXTS.published,
      compactHint: `${DASHBOARD_TEXTS.in} ${previousMonth}`,
      isHiddenOnPhone: true,
    },
    {
      label: DASHBOARD_TEXTS.connectedAccounts,
      value: formatCount(accounts.connected),
      hint: hintFor({
        count: accounts.expiring,
        text: () => `${formatCount(accounts.expiring)} ${DASHBOARD_TEXTS.toReconnectSoon}`,
      }),
      compactLabel: DASHBOARD_TEXTS.accountsTitle,
      compactHint:
        hintFor({
          count: accounts.expiring,
          text: () => `${formatCount(accounts.expiring)} ${DASHBOARD_TEXTS.toReconnect}`,
        }) ?? '',
      isHiddenOnPhone: true,
    },
  ];
}
