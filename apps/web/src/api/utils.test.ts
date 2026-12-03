import { describe, expect, it } from 'vitest';

import { ApiError } from './ApiError';
import { DEFAULT_API_URL, MAX_READ_RETRIES } from './constants';
import type { ApiResult } from './types';
import {
  getApiBaseUrl,
  isClientError,
  isServerError,
  parseProblemDetails,
  readApiData,
  shouldRetryRead,
  shouldShowServerErrorPage,
} from './utils';

/**
 * Builds what the API client resolves to for a response with a status.
 *
 * @param params The status, and the data or the error body.
 * @returns The result of the call.
 */
function resultOf({ status, data, error }: { status: number; data?: unknown; error?: unknown }) {
  const response = new Response(null, { status });
  return (data === undefined ? { error, response } : { data, response }) as ApiResult<unknown>;
}

/**
 * Calls a function that should throw, and gives what it threw.
 *
 * @param run Function to call.
 * @returns The thrown value.
 */
function catchError(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('Nothing was thrown');
}

describe('getApiBaseUrl', () => {
  it('keeps the configured address without its trailing slashes', () => {
    expect(getApiBaseUrl('https://api.fanal.issoufi.fr//')).toBe('https://api.fanal.issoufi.fr');
  });

  it('trims the spaces around the configured address', () => {
    expect(getApiBaseUrl('  http://localhost:9000  ')).toBe('http://localhost:9000');
  });

  it.each([undefined, null, '', '   ', 8000, {}])('falls back to the local API for %j', (value) => {
    expect(getApiBaseUrl(value)).toBe(DEFAULT_API_URL);
  });
});

describe('parseProblemDetails', () => {
  it('reads every member of a problem details body', () => {
    const body = {
      type: 'https://fanal.issoufi.fr/problems/not-found',
      title: 'Post not found',
      status: 404,
      detail: 'No post 7f3a in this workspace.',
      instance: '/posts/7f3a',
    };

    expect(parseProblemDetails(body)).toEqual(body);
  });

  it('reads the detail of a default FastAPI error', () => {
    expect(parseProblemDetails({ detail: 'Not Found' })).toEqual({ detail: 'Not Found' });
  });

  it('drops the members of an unexpected type', () => {
    const body = { title: 42, status: '500', detail: [{ msg: 'field required' }], extra: 'x' };

    expect(parseProblemDetails(body)).toBeUndefined();
  });

  it('keeps the valid members next to invalid ones', () => {
    expect(parseProblemDetails({ title: 'Conflict', status: 409.5 })).toEqual({
      title: 'Conflict',
    });
  });

  it.each([undefined, null, '', 'Internal Server Error', 500, ['title'], {}])(
    'finds nothing in %j',
    (body) => {
      expect(parseProblemDetails(body)).toBeUndefined();
    },
  );
});

describe('readApiData', () => {
  it('gives the body of a success', () => {
    expect(readApiData(resultOf({ status: 200, data: { status: 'ok' } }))).toEqual({
      status: 'ok',
    });
  });

  it('gives a falsy body as it is', () => {
    expect(readApiData(resultOf({ status: 200, data: 0 }))).toBe(0);
  });

  it('throws the status and the problem details of an error', () => {
    const error = catchError(() =>
      readApiData(resultOf({ status: 404, error: { title: 'Post not found' } })),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, problem: { title: 'Post not found' } });
  });

  it('throws an error without problem details for a text body', () => {
    const error = catchError(() =>
      readApiData(resultOf({ status: 502, error: '<html>Bad Gateway</html>' })),
    );

    expect(error).toMatchObject({ status: 502, problem: undefined });
  });

  it('throws when a success has no body', () => {
    const error = catchError(() => readApiData(resultOf({ status: 204 })));

    expect(error).toMatchObject({ status: 204 });
  });
});

describe('isServerError', () => {
  it.each([500, 503, 599])('is true for a %i answer of the API', (status) => {
    expect(isServerError(new ApiError({ status }))).toBe(true);
  });

  it.each([200, 404, 499, 600])('is false for a %i answer of the API', (status) => {
    expect(isServerError(new ApiError({ status }))).toBe(false);
  });

  it.each([new TypeError('Failed to fetch'), new Error('500'), { status: 500 }, undefined, null])(
    'is false for %j, which is not an answer of the API',
    (error) => {
      expect(isServerError(error)).toBe(false);
    },
  );
});

describe('isClientError', () => {
  it.each([400, 404, 499])('is true for a %i answer of the API', (status) => {
    expect(isClientError(new ApiError({ status }))).toBe(true);
  });

  it.each([399, 500])('is false for a %i answer of the API', (status) => {
    expect(isClientError(new ApiError({ status }))).toBe(false);
  });

  it.each([new TypeError('Failed to fetch'), { status: 404 }, undefined])(
    'is false for %j',
    (error) => {
      expect(isClientError(error)).toBe(false);
    },
  );
});

describe('shouldRetryRead', () => {
  it.each([new ApiError({ status: 503 }), new TypeError('Failed to fetch'), undefined])(
    'tries %j again up to the limit',
    (error) => {
      expect(shouldRetryRead({ failureCount: 0, error })).toBe(true);
      expect(shouldRetryRead({ failureCount: MAX_READ_RETRIES - 1, error })).toBe(true);
      expect(shouldRetryRead({ failureCount: MAX_READ_RETRIES, error })).toBe(false);
    },
  );

  it.each([400, 401, 404, 422])('never tries a %i answer again', (status) => {
    expect(shouldRetryRead({ failureCount: 0, error: new ApiError({ status }) })).toBe(false);
  });
});

describe('shouldShowServerErrorPage', () => {
  it('opens the page for a server error when there is nothing to show', () => {
    expect(
      shouldShowServerErrorPage({ error: new ApiError({ status: 500 }), hasData: false }),
    ).toBe(true);
  });

  it('keeps the page when earlier data is there', () => {
    expect(shouldShowServerErrorPage({ error: new ApiError({ status: 500 }), hasData: true })).toBe(
      false,
    );
  });

  it.each([new ApiError({ status: 404 }), new TypeError('Failed to fetch'), undefined, null])(
    'leaves %j to the screen that reads',
    (error) => {
      expect(shouldShowServerErrorPage({ error, hasData: false })).toBe(false);
    },
  );
});
