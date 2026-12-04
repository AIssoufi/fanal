import { POST_START_ELLIPSIS, POST_START_LENGTH, TRAILING_PUNCTUATION } from '../constants/posts';

/** Parameters of {@link namePost}. */
export interface NamePostParams {
  /** Title of the post, possibly empty. */
  title: string | null;
  /** Text of the post. */
  body: string;
}

/**
 * Names a post as its e-mail of failure does: its title, or else the first 50 characters of its
 * text, cut between two words.
 *
 * @param params The title and the text.
 * @returns "Ouverture du week-end", or "Nos nouvelles suspensions en verre soufflé…".
 * @example namePost({ title: null, body: 'Arrivage jeudi.' }) // "Arrivage jeudi."
 */
export function namePost({ title, body }: NamePostParams): string {
  const trimmedTitle = title?.trim() ?? '';
  if (trimmedTitle !== '') {
    return trimmedTitle;
  }
  const text = body.split(/\s+/u).filter(Boolean).join(' ');
  if (text.length <= POST_START_LENGTH) {
    return text;
  }
  // One character more tells whether the last word ends at the limit.
  const cut = text.slice(0, POST_START_LENGTH + 1);
  const lastBreak = cut.lastIndexOf(' ');
  const start = lastBreak > 0 ? cut.slice(0, lastBreak) : cut.slice(0, POST_START_LENGTH);
  return `${start.replace(TRAILING_PUNCTUATION, '')}${POST_START_ELLIPSIS}`;
}
