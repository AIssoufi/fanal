import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../api/ApiError';
import { MEDIA_MAX_SIZES } from '../constants/media';
import { formatUploadIssue, getUploadIssue, readUploadIssue } from './uploads';

describe('getUploadIssue', () => {
  it.each([
    [{ type: 'image/png', size: 1 }],
    [{ type: ' IMAGE/JPEG ', size: MEDIA_MAX_SIZES.image }],
    [{ type: 'video/quicktime', size: MEDIA_MAX_SIZES.video }],
  ])('takes %j', (file) => {
    expect(getUploadIssue(file)).toBeUndefined();
  });

  it.each([
    [{ type: 'application/pdf', size: 10 }, 'unsupported_type'],
    [{ type: '', size: 10 }, 'unsupported_type'],
    [{ type: 'constructor', size: 10 }, 'unsupported_type'],
    [{ type: 'image/png', size: 0 }, 'empty_file'],
    [{ type: 'image/png', size: -1 }, 'empty_file'],
    [{ type: 'image/png', size: MEDIA_MAX_SIZES.image + 1 }, 'too_large'],
    [{ type: 'video/mp4', size: MEDIA_MAX_SIZES.video + 1 }, 'too_large'],
  ])('refuses %j', (file, issue) => {
    expect(getUploadIssue(file)).toBe(issue);
  });
});

describe('readUploadIssue', () => {
  it('reads the first issue of the API that the editor knows', () => {
    const error = new ApiError({
      status: 422,
      problem: {
        errors: [
          { field: 'file_name', code: 'missing' },
          { field: 'size', code: 'too_large' },
        ],
      },
    });

    expect(readUploadIssue(error)).toBe('too_large');
  });

  it.each([
    [new ApiError({ status: 422, problem: { errors: [{ field: 'a', code: 'toString' }] } })],
    [new ApiError({ status: 403 })],
    [new TypeError('Failed to fetch')],
    [undefined],
  ])('takes %s as a failed sending', (error) => {
    expect(readUploadIssue(error)).toBe('failed');
  });
});

describe('formatUploadIssue', () => {
  it('writes the reason after the name of the file', () => {
    expect(formatUploadIssue({ issue: 'empty_file', fileName: 'Le four.png' })).toBe(
      '«\u00a0Le four.png\u00a0» est vide.',
    );
    expect(formatUploadIssue({ issue: 'failed', fileName: '' })).toBe(
      '«\u00a0\u00a0» n’a pas pu être envoyé. Réessayez.',
    );
  });
});
