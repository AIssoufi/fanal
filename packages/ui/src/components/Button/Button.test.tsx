import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';
import { buttonRecipe } from './Button.css';
import { BUTTON_VARIANTS } from './constants';
import type { ButtonVariant } from './types';

describe('Button', () => {
  it('renders an empty button of type "button" without any prop', () => {
    render(<Button />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toBeEmptyDOMElement();
  });

  it('is named by its label and keeps a submit type when asked', () => {
    render(<Button type="submit">Programmer</Button>);

    expect(screen.getByRole('button', { name: 'Programmer' })).toHaveAttribute('type', 'submit');
  });

  it('runs its action on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Programmer</Button>);

    await user.click(screen.getByRole('button'));
    await user.tab();
    await user.tab({ shift: true });
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(screen.getByRole('button')).toHaveFocus();
    expect(onClick).toHaveBeenCalledTimes(3);
  });

  it('does nothing and leaves the tab order when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Indisponible
      </Button>,
    );

    await user.click(screen.getByRole('button'));
    await user.tab();

    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).not.toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('draws a decorative icon that stays out of the name', () => {
    const { container } = render(<Button icon="plus">Ajouter une réponse</Button>);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button')).toHaveAccessibleName('Ajouter une réponse');
  });

  it('draws no icon for an unknown icon name', () => {
    const { container } = render(<Button icon={'sparkles' as never}>Retirer</Button>);

    expect(container.querySelector('svg')).toBeNull();
  });

  it.each(BUTTON_VARIANTS)('applies the class of the "%s" variant', (variant) => {
    render(<Button variant={variant}>Programmer</Button>);

    expect(screen.getByRole('button')).toHaveClass(
      buttonRecipe.classNames.variants.variant[variant],
    );
  });

  it('keeps the base look, which is the secondary one, for an unknown variant', () => {
    render(<Button variant={'loud' as ButtonVariant}>Programmer</Button>);

    const button = screen.getByRole('button');
    expect(button).toHaveClass(buttonRecipe.classNames.base);
    expect(button).not.toHaveClass(buttonRecipe.classNames.variants.variant.primary);
  });

  it('adds the class and the attributes it is given', () => {
    render(
      <Button className="custom" aria-describedby="hint">
        Programmer
      </Button>,
    );

    const button = screen.getByRole('button');
    expect(button).toHaveClass('custom', buttonRecipe.classNames.base);
    expect(button).toHaveAttribute('aria-describedby', 'hint');
  });
});
