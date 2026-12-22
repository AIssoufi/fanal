import type { PostResponse } from '../../../api/types';
import { toZonedDateTime } from '../../../utils/timeZones';
import { UNSCHEDULE_TEXTS } from '../constants/unscheduleTexts';
import { formatMoveMoment, namePostInSentence } from './moveSentences';

/** Parameters of {@link describeUnscheduling}. */
export interface DescribeUnschedulingParams {
  /** The scheduled post. */
  post: Pick<PostResponse, 'title' | 'scheduled_at' | 'repeat_rule'>;
  /** IANA time zone of the user. */
  timeZone: string;
  /** The day it is, `YYYY-MM-DD`, whose year is left out. */
  today: string;
}

/**
 * Writes the description of « Annuler la programmation ? »: when the post will not go out, that it
 * goes back to the drafts and needs a review again, then that the rest of a daily series stops.
 *
 * @param params The post, the time zone and the day it is.
 * @returns « « Portrait de verrier » ne partira pas le jeudi 3 décembre à 12 h 00 et reviendra
 *   dans les brouillons. … », « Cette publication… » without a title, and no moment without a date.
 */
export function describeUnscheduling({
  post,
  timeZone,
  today,
}: DescribeUnschedulingParams): string {
  const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
  const moment = planned
    ? ` ${UNSCHEDULE_TEXTS.on} ${formatMoveMoment({ ...planned, today })}`
    : '';
  const isDaily = post.repeat_rule !== null;
  const sentences = [
    `${namePostInSentence(post.title)} ${UNSCHEDULE_TEXTS.willNotGoOut}${moment} ${UNSCHEDULE_TEXTS.backToDrafts}`,
    UNSCHEDULE_TEXTS.reviewAgain,
    ...(isDaily ? [UNSCHEDULE_TEXTS.nextOnes] : []),
  ];
  return sentences.join(' ');
}
