import { describe, expect, it } from 'vitest';

import type { Network } from '../../../api/types';
import { formatTooLongText, readApiTextExcess, type TextExcess } from './tooLong';

/** Message of a refusal that names no network. */
const GENERIC = 'Ce texte est trop long pour un des réseaux choisis.';

describe('formatTooLongText', () => {
  it('tells what to remove for one network', () => {
    expect(formatTooLongText([{ network: 'x', excess: 12 }])).toBe(
      'Texte trop long pour X\u00a0: retirez 12 caractères ou découpez-le en fil.',
    );
  });

  it('writes one character in the singular', () => {
    expect(formatTooLongText([{ network: 'x', excess: 1 }])).toBe(
      'Texte trop long pour X\u00a0: retirez 1 caractère ou découpez-le en fil.',
    );
  });

  it('writes the thousands as the counters do', () => {
    expect(formatTooLongText([{ network: 'x', excess: 1921 }])).toMatch(
      /^Texte trop long pour X\u00a0: retirez 1\s921 caractères/u,
    );
  });

  it('asks to shorten a text too long for several networks', () => {
    expect(
      formatTooLongText([
        { network: 'linkedin', excess: 1 },
        { network: 'x', excess: 2721 },
      ]),
    ).toBe('Texte trop long pour LinkedIn et X\u00a0: raccourcissez-le ou découpez-le en fil.');
  });

  it('names three networks as a French list', () => {
    expect(
      formatTooLongText([
        { network: 'linkedin', excess: 1 },
        { network: 'tiktok', excess: 2 },
        { network: 'x', excess: 3 },
      ]),
    ).toBe(
      'Texte trop long pour LinkedIn, TikTok et X\u00a0: raccourcissez-le ou découpez-le en fil.',
    );
  });

  it('names a network once, with its first excess', () => {
    expect(
      formatTooLongText([
        { network: 'x', excess: 2 },
        { network: 'x', excess: 5 },
      ]),
    ).toBe('Texte trop long pour X\u00a0: retirez 2 caractères ou découpez-le en fil.');
  });

  it.each<[string, TextExcess[]]>([
    ['no excess', []],
    ['an unknown network', [{ network: 'instagram' as Network, excess: 3 }]],
    ['a zero excess', [{ network: 'x', excess: 0 }]],
    ['a negative excess', [{ network: 'x', excess: -4 }]],
    ['a fractional excess', [{ network: 'x', excess: 1.5 }]],
    ['a NaN excess', [{ network: 'x', excess: Number.NaN }]],
  ])('names no network with %s', (_case, excesses) => {
    expect(formatTooLongText(excesses)).toBe(GENERIC);
  });

  it('leaves out a bad excess among good ones', () => {
    expect(
      formatTooLongText([
        { network: 'linkedin', excess: 0 },
        { network: 'x', excess: 3 },
      ]),
    ).toBe('Texte trop long pour X\u00a0: retirez 3 caractères ou découpez-le en fil.');
  });
});

describe('readApiTextExcess', () => {
  it('reads the network and the excess of a refusal', () => {
    expect(
      readApiTextExcess({ field: 'body', code: 'too_long', network: 'x', excess: 12 }),
    ).toEqual({ network: 'x', excess: 12 });
  });

  it.each([
    ['without them', {}],
    ['with an unknown network', { network: 'instagram', excess: 12 }],
    ['with a network that is not a string', { network: 1, excess: 12 }],
    ['with an excess written as text', { network: 'x', excess: '12' }],
    ['with a zero excess', { network: 'x', excess: 0 }],
    ['with a null excess', { network: 'x', excess: null }],
  ])('reads nothing %s', (_case, extra) => {
    expect(readApiTextExcess({ field: 'body', code: 'too_long', ...extra })).toBeUndefined();
  });
});
