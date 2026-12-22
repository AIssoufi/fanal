import { describe, expect, it } from 'vitest';

import { getPublishIssues, hasPublishIssues, readApiPublishIssues } from './publishing';

/** Time of the checks. */
const NOW = new Date('2026-12-03T08:00:00Z');

/** A post that may go out on X, scheduled one minute ahead. */
const READY = {
  body: 'Nos suspensions arrivent jeudi.',
  networks: ['x'],
  mode: 'schedule',
  scheduledAt: new Date('2026-12-03T08:01:00Z'),
  now: NOW,
} as const;

describe('getPublishIssues', () => {
  it('finds nothing missing in a post that may go out', () => {
    expect(getPublishIssues(READY)).toEqual({});
  });

  it('asks for an account and a text', () => {
    expect(getPublishIssues({ ...READY, body: '  \n ', networks: [] })).toEqual({
      account_ids: 'Choisissez au moins un compte.',
      body: 'Écrivez le texte de la publication.',
    });
  });

  it('tells the networks whose limit the text passes', () => {
    const issues = getPublishIssues({
      ...READY,
      body: 'a'.repeat(2201),
      networks: ['facebook', 'tiktok', 'x'],
    });

    expect(issues.body).toBe(
      'Texte trop long pour TikTok et X\u00a0: raccourcissez-le ou découpez-le en fil.',
    );
  });

  it('tells what to remove for a single network', () => {
    const issues = getPublishIssues({ ...READY, body: 'a'.repeat(292) });

    expect(issues.body).toBe(
      'Texte trop long pour X\u00a0: retirez 12 caractères ou découpez-le en fil.',
    );
  });

  it('accepts a text exactly at the limit', () => {
    expect(getPublishIssues({ ...READY, body: 'a'.repeat(280) })).toEqual({});
  });

  it('counts the signature of the accounts in the limit of their network', () => {
    const signatures = { x: ['Maison Lumen'], linkedin: ['Maison Lumen'] };
    const body = 'a'.repeat(280 - 14);

    expect(getPublishIssues({ ...READY, body, signatures })).toEqual({});
    expect(getPublishIssues({ ...READY, body: `${body}a`, signatures }).body).toBe(
      'Texte trop long pour X\u00a0: retirez 1 caractère ou découpez-le en fil.',
    );
  });

  it('signs neither the thread nor a network without a signature', () => {
    const issues = getPublishIssues({
      ...READY,
      body: 'a'.repeat(280),
      thread: ['b'.repeat(280)],
      signatures: { facebook: ['Maison Lumen'] },
    });

    expect(issues).toEqual({});
  });

  it('counts a link of X as 23 characters', () => {
    const body = `${'a'.repeat(256)} https://maisonlumen.fr/${'b'.repeat(80)}`;
    expect(getPublishIssues({ ...READY, body })).toEqual({});
  });

  it('asks for a planned date ahead of now to schedule', () => {
    expect(getPublishIssues({ ...READY, scheduledAt: undefined }).scheduled_at).toBe(
      'Choisissez une date et une heure.',
    );
    expect(getPublishIssues({ ...READY, scheduledAt: NOW }).scheduled_at).toBe(
      'Cette heure est passée. Choisissez une date et une heure à venir.',
    );
  });

  it('needs no date to publish now', () => {
    expect(getPublishIssues({ ...READY, mode: 'now', scheduledAt: undefined })).toEqual({});
  });

  it('tells each network whose limit messages of the thread pass', () => {
    const thread = ['a'.repeat(281), 'Court', 'b'.repeat(2201)];

    expect(getPublishIssues({ ...READY, thread, networks: ['tiktok', 'x'] })).toEqual({
      thread: '1 message trop long pour TikTok, 2 messages trop longs pour X',
    });
    expect(getPublishIssues({ ...READY, thread: ['a'.repeat(280)] })).toEqual({});
    expect(getPublishIssues({ ...READY, thread: [] })).toEqual({});
  });

  it('asks a description for an image, not for a video', () => {
    const described = { kind: 'image', alt_text: 'Lampe ambrée' } as const;
    const undescribed = { kind: 'image', alt_text: ' ' } as const;
    const video = { kind: 'video', alt_text: null } as const;

    expect(getPublishIssues({ ...READY, media: [described, undescribed] })).toEqual({
      media: 'Décrivez chaque image pour les personnes malvoyantes.',
    });
    expect(getPublishIssues({ ...READY, media: [described, video] })).toEqual({});
    expect(getPublishIssues({ ...READY, media: [] })).toEqual({});
    expect(getPublishIssues({ ...READY, mode: 'now', media: [undescribed] })).toHaveProperty(
      'media',
    );
  });

  it('finds nothing missing in a draft', () => {
    expect(
      getPublishIssues({
        ...READY,
        mode: 'draft',
        body: '',
        networks: [],
        media: [{ kind: 'image', alt_text: null }],
        scheduledAt: undefined,
      }),
    ).toEqual({});
  });
});

describe('readApiPublishIssues', () => {
  it('reads each refusal of the API under its field', () => {
    expect(
      readApiPublishIssues([
        { field: 'body', code: 'no_text' },
        { field: 'account_ids', code: 'no_account' },
        { field: 'scheduled_at', code: 'past_date' },
      ]),
    ).toEqual({
      account_ids: 'Choisissez au moins un compte.',
      body: 'Écrivez le texte de la publication.',
      scheduled_at: 'Cette heure est passée. Choisissez une date et une heure à venir.',
    });
  });

  it('names the networks of a too long text, as the editor does', () => {
    expect(
      readApiPublishIssues([
        { field: 'body', code: 'too_long', network: 'x', excess: 2 },
        { field: 'thread.1', code: 'too_long', network: 'tiktok', excess: 1 },
        { field: 'thread.1', code: 'too_long', network: 'x', excess: 1921 },
        { field: 'thread.0', code: 'too_long', network: 'x', excess: 4 },
      ]),
    ).toEqual({
      body: 'Texte trop long pour X\u00a0: retirez 2 caractères ou découpez-le en fil.',
      thread: '1 message trop long pour TikTok, 2 messages trop longs pour X',
    });
    expect(
      readApiPublishIssues([
        { field: 'body', code: 'too_long', network: 'linkedin', excess: 1 },
        { field: 'body', code: 'too_long', network: 'x', excess: 2721 },
      ]),
    ).toEqual({
      body: 'Texte trop long pour LinkedIn et X\u00a0: raccourcissez-le ou découpez-le en fil.',
    });
  });

  it('keeps the first issue of the text before a too long one', () => {
    expect(
      readApiPublishIssues([
        { field: 'body', code: 'no_text' },
        { field: 'body', code: 'too_long', network: 'x', excess: 2 },
      ]),
    ).toEqual({ body: 'Écrivez le texte de la publication.' });
  });

  it('puts a too long message of the thread under the thread, once', () => {
    expect(
      readApiPublishIssues([
        { field: 'thread.1', code: 'too_long' },
        { field: 'thread.0', code: 'too_long' },
        { field: 'body', code: 'too_long' },
      ]),
    ).toEqual({
      body: 'Ce texte est trop long pour un des réseaux choisis.',
      thread: 'Ce texte est trop long pour un des réseaux choisis.',
    });
    expect(readApiPublishIssues([{ field: 'threads', code: 'too_long' }])).toEqual({
      body: 'Ce texte est trop long pour un des réseaux choisis.',
    });
  });

  it('puts an image without description under the media, once', () => {
    expect(
      readApiPublishIssues([
        { field: 'media.2', code: 'no_alt_text' },
        { field: 'media.0', code: 'no_alt_text' },
      ]),
    ).toEqual({ media: 'Décrivez chaque image pour les personnes malvoyantes.' });
  });

  it('leaves out unknown codes and missing issues', () => {
    expect(readApiPublishIssues([{ field: 'body', code: 'toString' }])).toEqual({});
    expect(readApiPublishIssues([])).toEqual({});
    expect(readApiPublishIssues(undefined)).toEqual({});
  });
});

describe('hasPublishIssues', () => {
  it('tells a field with a message', () => {
    expect(hasPublishIssues({ body: 'Écrivez le texte de la publication.' })).toBe(true);
    expect(hasPublishIssues({})).toBe(false);
  });
});
