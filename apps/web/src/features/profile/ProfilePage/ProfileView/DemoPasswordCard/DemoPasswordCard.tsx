import { ResponsiveText } from '../../../../../components/ResponsiveText/ResponsiveText';
import { DEMO_PROFILE_TEXTS, PROFILE_TEXTS } from '../../../constants/texts';
import { DemoLockedCard } from '../DemoLockedCard/DemoLockedCard';

/**
 * Card « Mot de passe » of Visiteur Démo, from the DemoProfile mockup: a lock and the sentence that
 * tells why there is no password to change, without a form. A phone writes the shorter sentence
 * of the MobileDemo mockup; screen readers read the long one everywhere.
 */
export function DemoPasswordCard() {
  return (
    <DemoLockedCard title={PROFILE_TEXTS.passwordTitle}>
      <ResponsiveText
        wide={DEMO_PROFILE_TEXTS.noPassword}
        compact={DEMO_PROFILE_TEXTS.noPasswordCompact}
        from="tablet"
      />
    </DemoLockedCard>
  );
}
