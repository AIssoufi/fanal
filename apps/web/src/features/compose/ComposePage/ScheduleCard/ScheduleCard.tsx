import { Card } from '@fanal/ui';

import { SCHEDULE_TEXTS } from '../../constants/texts';
import { ScheduleFields, type ScheduleFieldsProps } from '../ScheduleFields/ScheduleFields';

/** Props of {@link ScheduleCard}: those of its fields. */
export type ScheduleCardProps = ScheduleFieldsProps;

/**
 * "Programmation" section of the editor, from the Main mockup: a card titled "Programmation"
 * around its fields (`ScheduleFields`), on a computer and a tablet.
 */
export function ScheduleCard(props: ScheduleCardProps) {
  return (
    <Card title={SCHEDULE_TEXTS.title}>
      <ScheduleFields {...props} />
    </Card>
  );
}
