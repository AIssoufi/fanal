/** Parameters of {@link getErrorTrackingEnvironment}. */
export interface GetErrorTrackingEnvironmentParams {
  /** Environment set in `VITE_SENTRY_ENVIRONMENT`, such as "preview". */
  configured?: string;
  /** Mode of Vite, such as "development" or "production". */
  mode?: string;
}

/**
 * Picks the environment that Sentry files the errors under: the one set in
 * `VITE_SENTRY_ENVIRONMENT`, or the mode of Vite when it is missing or blank, as the
 * `VITE_SENTRY_ENVIRONMENT=` that `.env.example` leaves empty.
 *
 * @example
 * getErrorTrackingEnvironment({ configured: '', mode: 'production' }); // "production"
 *
 * @returns The environment, or `undefined` when neither is a name.
 */
export function getErrorTrackingEnvironment({
  configured,
  mode,
}: GetErrorTrackingEnvironmentParams = {}): string | undefined {
  for (const candidate of [configured, mode]) {
    const name = typeof candidate === 'string' ? candidate.trim() : '';
    if (name !== '') {
      return name;
    }
  }
  return undefined;
}
