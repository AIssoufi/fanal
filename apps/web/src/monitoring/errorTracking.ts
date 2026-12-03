/** The parts of the Sentry SDK that the app uses, loaded once a DSN is set. */
type SentrySdk = typeof import('./sentrySdk');

/** Sentry once it has started; `undefined` before, and for good without a DSN. */
let startedSentry: SentrySdk | undefined;

/** Parameters of {@link startErrorTracking}. */
export interface StartErrorTrackingParams {
  /** DSN of the Sentry project of the web app, from `VITE_SENTRY_DSN`. Nothing starts without. */
  dsn?: string;
  /** Environment that Sentry files the errors under, such as "production". */
  environment?: string;
}

/**
 * Starts sending the errors of the web app to Sentry, when a DSN is set. Sentry then catches the
 * errors that nothing handles, and receives those of the error boundary through
 * {@link trackError}. It sends no personal data and no performance trace, which keeps the
 * project within the free Developer plan.
 *
 * The SDK is loaded only then, in its own file: without a DSN, as on a developer's machine, the
 * app downloads none of it. A DSN that Sentry rejects does not stop the app: Sentry logs
 * "Invalid Sentry Dsn" in the console and sends nothing. Call it once, as the app starts; it
 * never throws.
 *
 * @example
 * void startErrorTracking({ dsn: import.meta.env.VITE_SENTRY_DSN, environment: 'production' });
 *
 * @returns Whether Sentry started: `false` without a DSN, or when its SDK cannot load.
 */
export async function startErrorTracking({
  dsn,
  environment,
}: StartErrorTrackingParams = {}): Promise<boolean> {
  const cleanDsn = typeof dsn === 'string' ? dsn.trim() : '';
  const hasDsn = cleanDsn !== '';
  if (!hasDsn) {
    return false;
  }
  try {
    const sentry = await import('./sentrySdk');
    sentry.init({ dsn: cleanDsn, environment });
    startedSentry = sentry;
    return true;
  } catch (error) {
    console.warn('Fanal error tracking could not start', error);
    return false;
  }
}

/** Parameters of {@link trackError}. */
export interface TrackErrorParams {
  /** Error that broke the app. */
  error?: unknown;
  /** Reference shown to the user, such as "7F3A-21C9", so that the support finds the error. */
  reference?: string;
}

/**
 * Sends an error to Sentry, tagged with the reference that the user reads on the error page.
 * Before Sentry has started, or without a DSN, nothing is sent.
 *
 * @example
 * trackError({ error, reference: '7F3A-21C9' });
 */
export function trackError({ error, reference }: TrackErrorParams): void {
  if (startedSentry === undefined) {
    return;
  }
  const hasReference = typeof reference === 'string' && reference !== '';
  startedSentry.captureException(error, hasReference ? { tags: { reference } } : undefined);
}
