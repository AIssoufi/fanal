import { DEMO_PROFILE_TEXTS, PROFILE_TEXTS } from '../constants/texts';
import { type FormatSessionStartParams, formatDemoSessionStart, formatSessionStart } from './dates';

/**
 * Writes the line of the « Session » card of the Profile mockup.
 *
 * @param params The start of the session, the time zone and the current date.
 * @returns « Session ouverte sur cet ordinateur depuis le 1er décembre. », or `undefined` without
 *   a valid start.
 */
export function getSessionLine(params: FormatSessionStartParams): string | undefined {
  const start = formatSessionStart(params);
  return start === undefined ? undefined : `${PROFILE_TEXTS.sessionStart} ${start}.`;
}

/**
 * Writes the line of the « Session » card of Visiteur Démo, from the DemoProfile mockup. Without a
 * valid start, the hour is left out and the end of the line stays.
 *
 * @param params The start of the session, the time zone and the current date.
 * @returns « Dans la démo depuis 14 h 32. La remise à zéro de cette nuit fermera la session. », or
 *   the second sentence alone without a valid start.
 */
export function getDemoSessionLine(params: FormatSessionStartParams): string {
  const start = formatDemoSessionStart(params);
  if (start === undefined) {
    return DEMO_PROFILE_TEXTS.sessionEnd;
  }
  return `${DEMO_PROFILE_TEXTS.sessionStart} ${start}. ${DEMO_PROFILE_TEXTS.sessionEnd}`;
}
