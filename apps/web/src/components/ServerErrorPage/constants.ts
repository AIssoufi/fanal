/** Delay before Fanal tries again by itself, after a try that failed, in milliseconds. */
export const AUTO_RETRY_DELAY_MS = 30_000;

/** Milliseconds in a second, to write the delay in seconds. */
export const MS_PER_SECOND = 1000;

/** Widest the content of the server error page gets, from the mockup. */
export const CONTENT_MAX_WIDTH = '560px';

/** What stays safe while Fanal does not answer, from the mockup. */
export const SAFE_DATA_NOTES = [
  'Le texte en cours d’écriture est gardé sur cet appareil.',
  'Aucune publication n’a été envoyée en double.',
] as const;
