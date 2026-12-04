import { describe, expect, it } from 'vitest';

import { getControlId } from './utils';

describe('getControlId', () => {
  it('joins the start of the ids, the message and its control', () => {
    expect(getControlId({ idPrefix: 'fil', messageId: 'message-2', control: 'up' })).toBe(
      'fil-message-2-up',
    );
    expect(getControlId({ idPrefix: '', messageId: '', control: 'text' })).toBe('--text');
  });
});
