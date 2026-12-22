import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FULL_METADATA_ACCEPT, INSTALL_METADATA_ACCEPT } from './constants.ts';
import { fetchRegistryVersions, fetchVisibleVersions } from './registry.ts';
import { RegistryUnavailableError } from './utils/registryWait.ts';

const fetchMock = vi.fn<typeof fetch>();

/** Metadata of a package that holds some versions. */
function metadataOf(...versions: string[]): string {
  return JSON.stringify({ versions: Object.fromEntries(versions.map((item) => [item, {}])) });
}

/** Reads the short metadata of `@fanal/ui`. */
function readUi(): Promise<string[]> {
  return fetchRegistryVersions({ name: '@fanal/ui', accept: INSTALL_METADATA_ACCEPT });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('fetchRegistryVersions', () => {
  it('lists the versions of the package', async () => {
    fetchMock.mockResolvedValue(new Response(metadataOf('0.2.0', '0.3.0')));

    expect(await readUi()).toEqual(['0.2.0', '0.3.0']);
  });

  it('gives no version for a package that npm does not know', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 404 }));

    expect(await readUi()).toEqual([]);
  });

  it.each([429, 500, 503])('reports a passing failure on a status %i', async (status) => {
    fetchMock.mockResolvedValue(new Response('', { status }));

    const error: unknown = await readUi().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(RegistryUnavailableError);
    expect(String(error)).toContain(`answered ${String(status)} for @fanal/ui`);
  });

  it.each([
    ['network failure', new TypeError('fetch failed')],
    ['timeout', new DOMException('The operation timed out', 'TimeoutError')],
  ])('reports a passing failure on a %s', async (_case, failure) => {
    fetchMock.mockRejectedValue(failure);

    const error: unknown = await readUi().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(RegistryUnavailableError);
    expect(String(error)).toContain(failure.message);
  });

  it.each([
    ['a refusal', new Response('', { status: 403 })],
    ['an answer without versions', new Response('{}')],
    ['an answer that is not JSON', new Response('<html>')],
  ])('reports a lasting error on %s', async (_case, response) => {
    fetchMock.mockResolvedValue(response);

    const error: unknown = await readUi().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(RegistryUnavailableError);
  });
});

describe('fetchVisibleVersions', () => {
  it.each([INSTALL_METADATA_ACCEPT, FULL_METADATA_ACCEPT])(
    'leaves out a version that only the metadata of "%s" shows',
    async (freshAccept) => {
      fetchMock.mockImplementation((_url, init) => {
        const isFresh = new Headers(init?.headers).get('accept') === freshAccept;
        return Promise.resolve(
          new Response(isFresh ? metadataOf('0.2.0', '0.3.0') : metadataOf('0.2.0')),
        );
      });

      expect(await fetchVisibleVersions('@fanal/ui')).toEqual(['0.2.0']);
    },
  );

  it('lists a version that both metadata show', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response(metadataOf('0.3.0'))));

    expect(await fetchVisibleVersions('@fanal/ui')).toEqual(['0.3.0']);
  });
});
