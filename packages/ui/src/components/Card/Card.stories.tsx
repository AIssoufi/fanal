import type { Meta, StoryObj } from '@storybook/react-vite';

import { Card } from './Card';
import * as styles from './Card.stories.css';
import { CardStat } from './CardStat/CardStat';
import { CARD_TONES } from './constants';

/** Stories of the Card component, with the content of the design system preview. */
const meta = {
  title: 'Composants/Données/Card',
  component: Card,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Conteneur d’une section de page sur un sujet, comme «\u00a0Publier sur\u00a0», «\u00a0Contenu\u00a0» ou «\u00a0Programmation\u00a0», avec un titre et une information à droite.',
      },
      mockup: 'Main.dc.html',
      usage: {
        do: [
          'Une carte par sujet.',
          'Un titre de niveau 2 sous le titre de la page, de niveau 3 dans une autre section.',
          'Le ton sombre pour les encarts «\u00a0Conseil\u00a0».',
        ],
        dont: ['Plusieurs sujets dans une même carte.'],
      },
      a11y: [
        'Le titre est un vrai titre (`h2` ou `h3`), pour la navigation par titres.',
        'Sans titre ni information, la carte n’a pas d’en-tête.',
      ],
      tokens: [
        'surface',
        'border',
        'ink',
        'ink-muted',
        'nav',
        'on-nav',
        'on-nav-muted',
        'radius-xl',
      ],
      variantColumns: 2,
    },
  },
  argTypes: {
    title: { description: 'Titre de la section' },
    meta: { description: 'Information courte à droite du titre, comme le fuseau horaire' },
    headingLevel: {
      description: 'Niveau du titre\u00a0: 2 sous le titre de la page, 3 dans une autre section',
    },
    tone: {
      control: 'inline-radio',
      options: CARD_TONES,
      description: 'Ton\u00a0: `nav` pour les encarts sombres «\u00a0Conseil\u00a0»',
    },
    titleRef: {
      description:
        'Référence du titre, pour y placer le focus quand le bouton qui l’avait disparaît',
    },
    className: { description: 'Classe ajoutée à la carte, pour la placer dans sa page' },
    children: { description: 'Contenu de la section' },
  },
} satisfies Meta<typeof Card>;

export default meta;

/** A story of the Card component. */
type Story = StoryObj<typeof meta>;

/** A page section with its title and meta. */
export const Section: Story = {
  name: 'Section',
  args: {
    title: 'Programmation',
    meta: 'Europe/Paris',
    children: (
      <p className={styles.text}>Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes.</p>
    ),
  },
};

/** A key figure of a summary. */
export const Stat: Story = {
  name: 'Chiffre clé',
  args: {
    className: styles.statCard,
    children: <CardStat value={12} label="Programmées ce mois" />,
  },
};

/** The dark inset of a tip. */
export const Nav: Story = {
  name: 'Encart sombre',
  args: {
    tone: 'nav',
    children: <p className={styles.navText}>Sur X, un texte long passe mieux découpé en fil.</p>,
  },
};
