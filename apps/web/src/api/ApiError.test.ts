import { describe, expect, it } from 'vitest';

import { ApiError } from './ApiError';

describe('ApiError', () => {
  it('keeps the status and the problem details of the response', () => {
    const problem = { title: 'Post not found', status: 404 };

    const error = new ApiError({ status: 404, problem });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ApiError');
    expect(error.status).toBe(404);
    expect(error.problem).toBe(problem);
    expect(error.message).toBe('Post not found');
  });

  it('names the status when the response has no title', () => {
    const error = new ApiError({ status: 503 });

    expect(error.message).toBe('API error 503');
    expect(error.problem).toBeUndefined();
    expect(error.retryAfterSeconds).toBeUndefined();
  });

  it('keeps the seconds to wait of a 429', () => {
    expect(new ApiError({ status: 429, retryAfterSeconds: 0 }).retryAfterSeconds).toBe(0);
  });
});
