import { APP_URL } from '../../../../.storybook/constants';
import type { IconName } from '../../../components/Icon/types';
import type { PillStatus } from '../../../constants/postStatuses';
import type { DocIconName } from '../../components/DocIcon/DocIcon';
import { REPOSITORY_URL } from '../../constants';

/** First group of the titles of the components in the sidebar. */
export const COMPONENTS_ROOT = 'Composants';

/** Texts of the dark banner at the top of the page (SbWelcome mockup). */
export const HERO = {
  eyebrow: 'Design system',
  description:
    'Le kit d’interface de Fanal\u00a0: jetons, composants React et règles de conception, tels ' +
    'qu’ils tournent dans l’application. Chaque composant est documenté, testé et vérifié par ' +
    'axe, en thème clair et sombre.',
  themes: 'Thème clair et sombre',
  axe: 'Vérifié par axe',
  browse: 'Parcourir les composants',
  openApp: 'Ouvrir l’application',
} as const;

/** Name of a component, in the singular and the plural, after a number. */
export const COMPONENT_UNITS = { singular: 'composant', plural: 'composants' } as const;

/** Smallest count that French writes in the plural: « 0 composant », « 1 composant ». */
export const FRENCH_PLURAL_FROM = 2;

/** Real components shown in the banner, with the texts of the mockup. */
export const HERO_PREVIEW = {
  statuses: ['scheduled', 'pending_review', 'failed'] satisfies PillStatus[],
  fieldLabel: 'Titre de la publication',
  primary: 'Programmer',
  secondary: 'Aperçu',
  toast: 'Publication programmée pour jeudi à 09 h 30.',
} as const;

/** A step of « Commencer ». */
export interface StartStep {
  /** Title of the step. */
  title: string;
  /** What the step does. */
  text: string;
  /** Code of the step. */
  code: string;
}

/** « Commencer »: its title, its lede and its three steps (SbWelcome mockup). */
export const START = {
  title: 'Commencer',
  lede: 'Trois étapes pour utiliser le kit dans une application du dépôt.',
  steps: [
    {
      title: 'Ajouter le paquet',
      text: 'Le kit vit dans le dépôt, en paquet du workspace.',
      code: 'pnpm add @fanal/ui@workspace:^ \\\n  --filter @fanal/web',
    },
    {
      title: 'Charger le thème',
      text: 'Polices, styles de base et classe du thème sur la racine.',
      code: [
        "import '@fanal/tokens/fonts';",
        "import '@fanal/ui/global.css';",
        "import { lightTheme } from '@fanal/tokens';",
        '',
        'root.classList.add(lightTheme);',
      ].join('\n'),
    },
    {
      title: 'Utiliser un composant',
      text: 'Les composants lisent les jetons du thème, sans valeur en dur.',
      code: "import { Button } from '@fanal/ui';\n\n<Button>Programmer</Button>",
    },
  ] satisfies StartStep[],
} as const;

/** « Fondations »: its title and its lede (SbWelcome mockup). */
export const FOUNDATIONS = {
  title: 'Fondations',
  lede: 'Les valeurs dont tout le reste est fait.',
  typography: 'Space Grotesk pour les titres, Inter pour le texte.',
  typeSample: 'Aa',
} as const;

/** Colors of the card of the colors, in their order of the mockup. */
export const FOUNDATION_COLOR_SAMPLES = [
  'ground',
  'ink',
  'accent',
  'signal',
  'danger',
  'warning-tint',
] as const;

/** Margins of the card of the spacing, as squares of their size, from the mockup. */
export const FOUNDATION_SPACING_SAMPLES = [
  'space-2',
  'space-3',
  'space-4',
  'space-6',
  'space-8',
] as const;

/** Icons of the card of the icons. */
export const FOUNDATION_ICON_SAMPLES = [
  'clock',
  'users',
  'calendar',
  'lock',
  'mail',
] as const satisfies readonly IconName[];

/** « Composants »: its title and the end of its lede, after the number of components. */
export const COMPONENTS = {
  title: 'Composants',
  ledeEnd: ', rangés par usage.',
} as const;

/** A principle of the kit. */
export interface Principle {
  /** Drawing above the title. */
  icon: DocIconName;
  /** Title of the principle. */
  title: string;
  /** What the principle means. */
  text: string;
}

/** « Principes »: its title and its three principles (SbWelcome mockup). */
export const PRINCIPLES = {
  title: 'Principes',
  items: [
    {
      icon: 'token',
      title: 'Des jetons, jamais de valeurs en dur',
      text:
        'Couleurs, tailles et marges viennent de tokens.json. Le contrôle des maquettes et le ' +
        'thème du code partent du même fichier.',
    },
    {
      icon: 'accessibility',
      title: 'Accessible par défaut',
      text:
        'Cibles de 44 px (48 sur téléphone), contraste de 4,5:1, focus visible. Chaque story ' +
        'passe axe sans violation.',
    },
    {
      icon: 'document',
      title: 'Écrit pour de vrais écrans',
      text:
        'Textes en français, vouvoiement, phrases courtes. Les exemples viennent de Maison ' +
        'Lumen, la marque de démonstration.',
    },
  ] satisfies Principle[],
} as const;

/** Texts of the foot of the page (SbWelcome mockup). */
export const FOOTER = {
  updatedOn: 'Mis à jour le',
  separator: ' · ',
  linksLabel: 'Liens',
} as const;

/** Links of the foot of the page, each opened in a new tab. */
export const FOOTER_LINKS = [
  { label: 'Application', href: APP_URL },
  { label: 'Documentation de l’API', href: 'https://api.fanal.issoufi.fr/docs' },
  { label: 'Dépôt GitHub', href: REPOSITORY_URL },
] as const;

/** Time zone of the date of the foot, as the app shows dates. */
export const UPDATE_TIME_ZONE = 'Europe/Paris';
