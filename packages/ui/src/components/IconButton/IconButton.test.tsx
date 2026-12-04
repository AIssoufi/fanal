import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ICON_BUTTON_VARIANTS } from './constants';
import { IconButton, type IconButtonProps } from './IconButton';
import { iconButtonRecipe } from './IconButton.css';
import type { IconButtonVariant } from './types';

describe('IconButton', () => {
  it('renders an empty button of type "button" when its props are missing', () => {
    render(<IconButton {...({} as IconButtonProps)} />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toBeEmptyDOMElement();
  });

  it('is named by its label, not by its decorative icon', () => {
    const { container } = render(<IconButton label="Fermer" icon="close" />);

    expect(screen.getByRole('button')).toHaveAccessibleName('Fermer');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws its children after the icon, such as a text glyph', () => {
    render(<IconButton label="Gras">B</IconButton>);

    expect(screen.getByRole('button', { name: 'Gras' })).toHaveTextContent('B');
  });

  it('runs its action on click, Enter and Space', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<IconButton label="Mois suivant" icon="chevronRight" onClick={onClick} />);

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
    render(<IconButton label="Fermer" icon="close" disabled onClick={onClick} />);

    await user.click(screen.getByRole('button'));
    await user.tab();

    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).not.toHaveFocus();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores its action but stays in the tab order when aria-disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <IconButton
        label="Gras"
        aria-disabled
        title="Les réseaux ne publient que du texte brut."
        onClick={onClick}
      />,
    );

    await user.tab();
    await user.keyboard('{Enter} ');
    await user.click(screen.getByRole('button'));

    const button = screen.getByRole('button', { name: 'Gras' });
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAccessibleDescription('Les réseaux ne publient que du texte brut.');
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each(ICON_BUTTON_VARIANTS)('applies the class of the "%s" variant', (variant) => {
    render(<IconButton label="Fermer" variant={variant} />);

    expect(screen.getByRole('button')).toHaveClass(
      iconButtonRecipe.classNames.variants.variant[variant],
    );
  });

  it('keeps the plain look of the base for an unknown variant', () => {
    render(<IconButton label="Fermer" variant={'round' as IconButtonVariant} />);

    const button = screen.getByRole('button');
    expect(button).toHaveClass(iconButtonRecipe.classNames.base);
    expect(button).not.toHaveClass(iconButtonRecipe.classNames.variants.variant.outlined);
  });
});
