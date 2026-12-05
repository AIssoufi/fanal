import { describe, expect, it } from 'vitest';

import { formatGreeting } from './greeting';

describe('formatGreeting', () => {
  it.each([
    ['Camille', 'Bonjour Camille'],
    [' Léa ', 'Bonjour Léa'],
    ['Jean-Paul', 'Bonjour Jean-Paul'],
  ])('greets %j as %j', (firstName, greeting) => {
    expect(formatGreeting(firstName)).toBe(greeting);
  });

  it.each([[undefined], [''], ['   ']])('greets without a name for %j', (firstName) => {
    expect(formatGreeting(firstName)).toBe('Bonjour');
  });
});
