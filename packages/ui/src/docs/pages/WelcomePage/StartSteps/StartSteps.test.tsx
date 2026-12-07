import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { START } from '../constants';
import { StartSteps } from './StartSteps';

describe('StartSteps', () => {
  it('numbers the steps of the SbWelcome mockup, each with its code', async () => {
    const { container } = render(<StartSteps steps={START.steps} />);

    const steps = screen.getAllByRole('listitem');
    expect(steps).toHaveLength(3);
    expect(steps[0]).toHaveTextContent(
      '1Ajouter le paquetLe kit vit dans le dépôt, en paquet du workspace.',
    );
    expect(steps[2]?.querySelector('code')).toHaveTextContent(
      "import { Button } from '@fanal/ui'; <Button>Programmer</Button>",
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders nothing without steps', () => {
    const { container } = render(<StartSteps />);

    expect(container).toBeEmptyDOMElement();
  });
});
