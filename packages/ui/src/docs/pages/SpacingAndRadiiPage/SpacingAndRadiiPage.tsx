import { DocPage } from '../../components/DocPage/DocPage';
import { FOUNDATIONS_EYEBROW } from '../../constants';
import { RADIUS_TOKENS, SPACING_TOKENS, type ValueToken } from '../../tokenSource';
import { formatSpacingSummary } from '../../utils/tokens';
import { SECTION_TITLES, SPACING_AND_RADII_TITLE } from './constants';
import { ValueTokenSection } from './ValueTokenSection/ValueTokenSection';

/** Props of {@link SpacingAndRadiiPage}. */
export interface SpacingAndRadiiPageProps {
  /** Margins; those of `tokens.json` by default. */
  spacing?: readonly ValueToken[];
  /** Radii; those of `tokens.json` by default. */
  radii?: readonly ValueToken[];
}

/**
 * Fondations, Espacements et rayons: every margin of `tokens.json` as a bar of its length, every
 * radius as a square with its corner, each with its value and its usage. No mockup draws it: it
 * takes the frame of the Typographie page, and its lede is the sentence of its card on the
 * Accueil page, counted from the file.
 */
export function SpacingAndRadiiPage({
  spacing = SPACING_TOKENS,
  radii = RADIUS_TOKENS,
}: SpacingAndRadiiPageProps) {
  return (
    <DocPage
      eyebrow={FOUNDATIONS_EYEBROW}
      title={SPACING_AND_RADII_TITLE}
      lede={formatSpacingSummary({ spacing, radii })}
    >
      <ValueTokenSection title={SECTION_TITLES.spacing} tokens={spacing} group="space" />
      <ValueTokenSection
        title={SECTION_TITLES.radii}
        tokens={radii}
        group="radius"
        sample="corner"
      />
    </DocPage>
  );
}
