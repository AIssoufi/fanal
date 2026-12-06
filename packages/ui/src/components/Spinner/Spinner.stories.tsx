import type { Meta, StoryObj } from '@storybook/react-vite';

import { Spinner } from './Spinner';

/** Stories of the Spinner component, the mark of the loading button of the DemoAccess mockup. */
const meta = {
  title: 'Composants/Retours/Spinner',
  component: Spinner,
} satisfies Meta<typeof Spinner>;

export default meta;

/** A story of the Spinner component. */
type Story = StoryObj<typeof meta>;

/** The mark turns in the color of the text around it, and stays still for less motion. */
export const Default: Story = {
  name: 'Principal',
};
