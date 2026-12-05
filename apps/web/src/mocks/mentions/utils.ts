import type { MentionResponse } from '../../api/types';
import {
  MOCK_DEFAULT_MENTION_COUNT,
  MOCK_MAX_MENTION_COUNT,
  MOCK_MAX_MENTION_QUERY_LENGTH,
  MOCK_MENTIONS,
} from './constants';

/** A limit written in digits only. */
const WHOLE_NUMBER = /^\d+$/u;

/** Marks of the accents, once a text is decomposed. */
const DIACRITICS = /\p{Mn}/gu;

/** A search of the accounts to mention, read from the address of the request. */
export interface MockMentionSearch {
  /** Part of the name or of the handle, without its outer blanks. */
  query: string;
  /** Most accounts to return. */
  limit: number;
}

/**
 * Writes a text without its accents and its case, to compare it with a search, as the API does.
 *
 * @param text Any text.
 * @returns The text folded.
 * @example foldMentionText('Élodie') // 'elodie'
 */
export function foldMentionText(text: string): string {
  return text.normalize('NFKD').replace(DIACRITICS, '').toLowerCase();
}

/**
 * Reads the search of `GET /mentions` from the parameters of its address, as the API takes them.
 *
 * @param params Parameters of the address of the request.
 * @returns The search, or `undefined` for a limit out of range or a search too long (422).
 */
export function readMockMentionSearch(params: URLSearchParams): MockMentionSearch | undefined {
  const query = params.get('q') ?? '';
  const limitValue = params.get('limit');
  if (query.length > MOCK_MAX_MENTION_QUERY_LENGTH) {
    return undefined;
  }
  if (limitValue === null) {
    return { query: query.trim(), limit: MOCK_DEFAULT_MENTION_COUNT };
  }
  if (!WHOLE_NUMBER.test(limitValue)) {
    return undefined;
  }
  const limit = Number(limitValue);
  const isInRange = limit >= 1 && limit <= MOCK_MAX_MENTION_COUNT;
  return isInRange ? { query: query.trim(), limit } : undefined;
}

/**
 * Searches the accounts of the Main mockup as the API does: those whose name or handle holds the
 * query, whatever their case and accents, in their order, up to the limit.
 *
 * @param search The query and the limit.
 * @returns The accounts found; all of them, up to the limit, for a blank query.
 * @example searchMockMentions({ query: 'LYON', limit: 5 }) // [the account of Ville de Lyon]
 */
export function searchMockMentions({ query, limit }: MockMentionSearch): MentionResponse[] {
  const wanted = foldMentionText(query);
  return MOCK_MENTIONS.filter(({ name, handle }) =>
    foldMentionText(`${name} ${handle}`).includes(wanted),
  ).slice(0, limit);
}
