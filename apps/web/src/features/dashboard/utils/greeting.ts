import { DASHBOARD_TEXTS } from '../constants/texts';

/**
 * Writes the greeting of the dashboard, its title.
 *
 * @param firstName First name of the user, possibly missing or blank.
 * @returns « Bonjour Camille », or « Bonjour » without a first name.
 */
export function formatGreeting(firstName: string | undefined): string {
  const name = firstName?.trim() ?? '';
  return name === '' ? DASHBOARD_TEXTS.greeting : `${DASHBOARD_TEXTS.greeting} ${name}`;
}
