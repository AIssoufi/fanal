import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Stand-ins of the Sentry SDK, shared by every fresh copy of the module under test. */
const sentry = vi.hoisted(() => ({ init: vi.fn(), captureException: vi.fn() }));

vi.mock('./sentrySdk', () => sentry);

/** A DSN in the format of Sentry, which points to no real project. */
const DSN = 'https://public-key@o1.ingest.sentry.io/1';

/**
 * Loads a fresh copy of the module, whose Sentry has not started yet.
 *
 * @returns The functions of the module.
 */
async function loadErrorTracking() {
  vi.resetModules();
  return import('./errorTracking');
}

beforeEach(() => {
  sentry.init.mockReset();
  sentry.captureException.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('startErrorTracking', () => {
  it('starts nothing without parameters', async () => {
    const { startErrorTracking } = await loadErrorTracking();

    await expect(startErrorTracking()).resolves.toBe(false);
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it.each([undefined, '', '   ', 42, null])('starts nothing for the DSN %j', async (dsn) => {
    const { startErrorTracking } = await loadErrorTracking();

    await expect(startErrorTracking({ dsn: dsn as string | undefined })).resolves.toBe(false);
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it('starts Sentry with the DSN, trimmed, and the environment', async () => {
    const { startErrorTracking } = await loadErrorTracking();

    await expect(startErrorTracking({ dsn: ` ${DSN} `, environment: 'production' })).resolves.toBe(
      true,
    );
    expect(sentry.init).toHaveBeenCalledExactlyOnceWith({ dsn: DSN, environment: 'production' });
  });

  it('leaves the environment to Sentry when it is missing', async () => {
    const { startErrorTracking } = await loadErrorTracking();

    await startErrorTracking({ dsn: DSN });

    expect(sentry.init).toHaveBeenCalledWith({ dsn: DSN, environment: undefined });
  });

  it('warns and goes on without Sentry when it cannot start', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const failure = new Error('Chunk could not load');
    sentry.init.mockImplementation(() => {
      throw failure;
    });
    const { startErrorTracking, trackError } = await loadErrorTracking();

    await expect(startErrorTracking({ dsn: DSN })).resolves.toBe(false);
    trackError({ error: new Error('Page cassée') });

    expect(warn).toHaveBeenCalledExactlyOnceWith('Fanal error tracking could not start', failure);
    expect(sentry.captureException).not.toHaveBeenCalled();
  });
});

describe('trackError', () => {
  it('sends nothing before Sentry has started', async () => {
    const { trackError } = await loadErrorTracking();

    trackError({ error: new Error('Page cassée'), reference: '7F3A-21C9' });

    expect(sentry.captureException).not.toHaveBeenCalled();
  });

  it('sends nothing when Sentry did not start for want of a DSN', async () => {
    const { startErrorTracking, trackError } = await loadErrorTracking();
    await startErrorTracking({ dsn: '' });

    trackError({ error: new Error('Page cassée'), reference: '7F3A-21C9' });

    expect(sentry.captureException).not.toHaveBeenCalled();
  });

  it('tags the error with its reference once Sentry has started', async () => {
    const { startErrorTracking, trackError } = await loadErrorTracking();
    await startErrorTracking({ dsn: DSN });
    const error = new Error('Page cassée');

    trackError({ error, reference: '7F3A-21C9' });

    expect(sentry.captureException).toHaveBeenCalledExactlyOnceWith(error, {
      tags: { reference: '7F3A-21C9' },
    });
  });

  it.each([undefined, ''])(
    'sends the error without a tag for the reference %j',
    async (reference) => {
      const { startErrorTracking, trackError } = await loadErrorTracking();
      await startErrorTracking({ dsn: DSN });
      const error = new Error('Page cassée');

      trackError({ error, reference });

      expect(sentry.captureException).toHaveBeenCalledExactlyOnceWith(error, undefined);
    },
  );

  it('sends a value that is not an error as it is', async () => {
    const { startErrorTracking, trackError } = await loadErrorTracking();
    await startErrorTracking({ dsn: DSN });

    trackError({ error: 'texte' });

    expect(sentry.captureException).toHaveBeenCalledExactlyOnceWith('texte', undefined);
  });
});
