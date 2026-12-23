import { DELETION_TEXTS } from '../../../constants/deletion';
import { DemoLockedCard } from '../DemoLockedCard/DemoLockedCard';

/**
 * Card « Supprimer mon compte » of Visiteur Démo, from the DemoProfile mockup: every visitor
 * shares the account, so the card has no button. The API refuses the deletion too.
 */
export function DemoDeletionCard() {
  return (
    <DemoLockedCard title={DELETION_TEXTS.cardTitle}>{DELETION_TEXTS.demoLocked}</DemoLockedCard>
  );
}
