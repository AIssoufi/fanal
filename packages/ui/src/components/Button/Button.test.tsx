import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { spinner } from '../Spinner/Spinner.css';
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

  it('is neither busy nor marked disabled by default', () => {
    render(<Button>Essayer la démo</Button>);

    const button = screen.getByRole('button');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).not.toHaveAttribute('aria-disabled');
  });

  it('tells a running action, stays focusable and ignores clicks while loading', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button isLoading icon="plus" onClick={onClick}>
        Ouverture de la démo…
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Ouverture de la démo…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toBeEnabled();
    await user.click(button);
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(button).toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('draws the turning mark instead of its icon while loading', () => {
    const { container } = render(
      <Button isLoading icon="plus">
        Ouverture de la démo…
      </Button>,
    );

    const marks = container.querySelectorAll('svg');
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveClass(spinner);
    expect(marks[0]).toHaveAttribute('aria-hidden', 'true');
  });

  it('does not submit its form while loading', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });
    const { container, rerender } = render(
      <form>
        <Button type="submit" isLoading>
          Connexion…
        </Button>
      </form>,
    );
    container.querySelector('form')?.addEventListener('submit', onSubmit);

    await user.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();

    rerender(
      <form>
        <Button type="submit">Se connecter</Button>
      </form>,
    );
    await user.click(screen.getByRole('button'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('runs its action again once the loading is over', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(
      <Button isLoading onClick={onClick}>
        Ouverture de la démo…
      </Button>,
    );

    rerender(<Button onClick={onClick}>Essayer la démo</Button>);
    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

    expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps the busy and disabled marks it is given when not loading', () => {
    render(
      <Button aria-busy aria-disabled>
        Programmer
      </Button>,
    );

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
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
