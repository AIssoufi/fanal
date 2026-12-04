import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { getPasswordChecks } from '../../utils/rules';
import { PasswordRules } from './PasswordRules';

describe('PasswordRules', () => {
  it('lists the three rules of the Signup mockup', async () => {
    const { container } = render(<PasswordRules id="rules" checks={getPasswordChecks('')} />);

    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('id', 'rules');
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '8 caractères minimum',
      'un chiffre',
      'une majuscule',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('ticks the rules met, and them only', () => {
    const { container } = render(<PasswordRules checks={getPasswordChecks('lanterne2')} />);

    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.querySelector('svg') !== null)).toEqual([true, true, false]);
    expect(container.querySelectorAll('li > span[aria-hidden="true"]')).toHaveLength(3);
  });

  it.each([undefined, []])('renders nothing for the checks %j', (checks) => {
    const { container } = render(<PasswordRules checks={checks} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without props', () => {
    const { container } = render(<PasswordRules />);

    expect(container).toBeEmptyDOMElement();
  });
});
