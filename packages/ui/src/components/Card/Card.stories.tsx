import type { Meta, StoryObj } from '@storybook/react-vite';

import { Card } from './Card';
import * as styles from './Card.stories.css';
import { CardStat } from './CardStat/CardStat';
import { CARD_TONES } from './constants';

/** Stories of the Card component, with the content of the design system preview. */
const meta = {
  title: 'Composants/Données/Card',
  component: Card,
  argTypes: {
    tone: { control: 'inline-radio', options: CARD_TONES },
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
