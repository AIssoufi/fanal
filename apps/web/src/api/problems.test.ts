import { describe, expect, it } from 'vitest';

import { ApiError } from './ApiError';
import { DEMO_ACCOUNT_LOCKED_PROBLEM, PROBLEM_TYPE_BASE } from './constants';
import {
  getDemoLockMessage,
  getProblemCode,
  parseProblemDetails,
  parseProblemIssues,
  parseRetryAfter,
} from './problems';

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

  it('reads the refused values of a 422', () => {
    const body = {
      title: 'Invalid request',
      errors: [{ field: 'password', code: 'password_rules', message: 'Breaks: digit.' }],
    };

    expect(parseProblemDetails(body)).toEqual({
      title: 'Invalid request',
      errors: [{ field: 'password', code: 'password_rules' }],
    });
  });

  it('drops the members of an unexpected type', () => {
    const body = { title: 42, status: '500', detail: [{ msg: 'field required' }], extra: 'x' };

    expect(parseProblemDetails(body)).toBeUndefined();
  });

  it('keeps the valid members next to invalid ones', () => {
    expect(parseProblemDetails({ title: 'Conflict', status: 409.5, errors: 'none' })).toEqual({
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

describe('parseProblemIssues', () => {
  it('keeps the field and the code of each item', () => {
    const errors = [
      { field: 'email', code: 'incomplete_email', message: 'Give a complete address.' },
      { field: 'name', code: 'blank_name' },
    ];

    expect(parseProblemIssues(errors)).toEqual([
      { field: 'email', code: 'incomplete_email' },
      { field: 'name', code: 'blank_name' },
    ]);
  });

  it('drops the items without a text field and code', () => {
    const errors = [null, 'email', { field: 'email' }, { field: 1, code: 'x' }, { code: 'y' }];

    expect(parseProblemIssues([...errors, { field: 'password', code: 'missing' }])).toEqual([
      { field: 'password', code: 'missing' },
    ]);
  });

  it.each([undefined, null, {}, 'errors', [], [{}], [null]])('finds nothing in %j', (errors) => {
    expect(parseProblemIssues(errors)).toBeUndefined();
  });
});

describe('parseRetryAfter', () => {
  it.each([
    ['720', 720],
    [' 60 ', 60],
    ['0', 0],
  ])('reads %j as %i seconds', (header, seconds) => {
    expect(parseRetryAfter(header)).toBe(seconds);
  });

  it.each([null, '', '  ', '-5', '1.5', '12 minutes', 'Wed, 21 Oct 2026 07:28:00 GMT'])(
    'reads nothing in %j',
    (header) => {
      expect(parseRetryAfter(header)).toBeUndefined();
    },
  );
});

describe('getProblemCode', () => {
  it('gives the end of the type of a problem of Fanal', () => {
    const error = new ApiError({
      status: 409,
      problem: { type: `${PROBLEM_TYPE_BASE}email-taken` },
    });

    expect(getProblemCode(error)).toBe('email-taken');
  });

  it.each([
    ['another kind of problem', { type: 'about:blank' }],
    ['a type without code', { type: PROBLEM_TYPE_BASE }],
    ['a problem without type', { title: 'Not Found' }],
    ['a look-alike address', { type: 'https://example.com/problems/email-taken' }],
  ])('gives nothing for %s', (_case, problem) => {
    expect(getProblemCode(new ApiError({ status: 400, problem }))).toBeUndefined();
  });

  it('gives nothing for an error without a body', () => {
    expect(getProblemCode(new ApiError({ status: 500 }))).toBeUndefined();
  });
});

describe('getDemoLockMessage', () => {
  /** Type of the problem of an action that the demo refuses. */
  const type = `${PROBLEM_TYPE_BASE}${DEMO_ACCOUNT_LOCKED_PROBLEM}`;

  it('gives the sentence of the API that refuses the action', () => {
    const error = new ApiError({ status: 403, problem: { type, detail: ' Rien n’est changé. ' } });

    expect(getDemoLockMessage(error)).toBe('Rien n’est changé.');
  });

  it.each([
    ['a refusal without a sentence', new ApiError({ status: 403, problem: { type } })],
    ['a blank sentence', new ApiError({ status: 403, problem: { type, detail: '  ' } })],
    [
      'another problem',
      new ApiError({
        status: 403,
        problem: { type: `${PROBLEM_TYPE_BASE}forbidden`, detail: 'Only an admin may do this.' },
      }),
    ],
    ['an answer without a body', new ApiError({ status: 403 })],
    ['a request that never arrived', new TypeError('Failed to fetch')],
    ['an object that only looks like it', { problem: { type, detail: 'Non' } }],
    ['nothing', undefined],
    ['null', null],
  ])('gives nothing for %s', (_case, error) => {
    expect(getDemoLockMessage(error)).toBeUndefined();
  });
});
