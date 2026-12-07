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

  it('puts the number, the title and the sentence apart from the code', () => {
    render(<StartSteps steps={START.steps} />);

    const [intro, code] = Array.from(screen.getAllByRole('listitem')[1]?.children ?? []);
    expect(intro).toHaveTextContent(
      '2Charger le thèmePolices, styles de base et classe du thème sur la racine.',
    );
    expect(code?.tagName).toBe('PRE');
  });

  it('renders nothing without steps', () => {
    const { container } = render(<StartSteps />);

    expect(container).toBeEmptyDOMElement();
  });
});
