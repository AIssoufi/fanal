import { APP_URL, STORY_ORDER } from '../../../../.storybook/constants';
import { DocPage } from '../../components/DocPage/DocPage';
import { listComponentGroups, type SidebarOrder } from '../../utils/componentGroups';
import { ComponentGroupCards } from './ComponentGroupCards/ComponentGroupCards';
import {
  COMPONENTS,
  COMPONENTS_ROOT,
  FOOTER_LINKS,
  FOUNDATIONS,
  PRINCIPLES,
  START,
} from './constants';
import { FoundationCards } from './FoundationCards/FoundationCards';
import { PrincipleCards } from './PrincipleCards/PrincipleCards';
import { BUILD_TIME, COMPONENT_STORY_TITLES, KIT_VERSION } from './sources';
import { StartSteps } from './StartSteps/StartSteps';
import { countComponents, formatComponentCount, formatUpdateDate } from './utils';
import { WelcomeFooter } from './WelcomeFooter/WelcomeFooter';
import { WelcomeHero } from './WelcomeHero/WelcomeHero';
import { WelcomeSection } from './WelcomeSection/WelcomeSection';

/** Props of {@link WelcomePage}. */
export interface WelcomePageProps {
  /** Version of `@fanal/ui`; that of its package.json by default. */
  version?: string;
  /** Moment of the last build, as an ISO 8601 text; the date of the foot is left out without it. */
  builtAt?: unknown;
  /** Titles of the story files; those of the components of the kit by default. */
  storyTitles?: readonly (string | null | undefined)[];
  /** Order of the sidebar, which orders the groups; `STORY_ORDER` by default. */
  order?: SidebarOrder;
  /** Address of the app online; that of the Storybook toolbar by default. */
  appUrl?: string;
}

/**
 * Accueil of the Storybook (SbWelcome mockup): the dark banner, « Commencer », « Fondations »,
 * « Composants », « Principes » and the foot. The groups and the number of components come from
 * the story files, in the order of the sidebar, so the page follows the kit without being
 * edited.
 */
export function WelcomePage({
  version = KIT_VERSION,
  builtAt = BUILD_TIME,
  storyTitles = COMPONENT_STORY_TITLES,
  order = STORY_ORDER,
  appUrl = APP_URL,
}: WelcomePageProps) {
  const groups = listComponentGroups({ titles: storyTitles, root: COMPONENTS_ROOT, order });
  const componentCount = countComponents(groups);

  return (
    <DocPage>
      <WelcomeHero
        version={version}
        componentCount={componentCount}
        browseTitle={groups[0]?.firstTitle}
        appUrl={appUrl}
      />
      <WelcomeSection title={START.title} lede={START.lede}>
        <StartSteps steps={START.steps} />
      </WelcomeSection>
      <WelcomeSection title={FOUNDATIONS.title} lede={FOUNDATIONS.lede}>
        <FoundationCards />
      </WelcomeSection>
      <WelcomeSection
        title={COMPONENTS.title}
        lede={formatComponentCount(componentCount) + COMPONENTS.ledeEnd}
      >
        <ComponentGroupCards groups={groups} />
      </WelcomeSection>
      <WelcomeSection title={PRINCIPLES.title}>
        <PrincipleCards principles={PRINCIPLES.items} />
      </WelcomeSection>
      <WelcomeFooter version={version} updatedOn={formatUpdateDate(builtAt)} links={FOOTER_LINKS} />
    </DocPage>
  );
}
