import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SegmentedControl } from './SegmentedControl';
import type { SegmentedOption } from './types';

/** Publishing modes of the composer mockup. */
const MODES: SegmentedOption<'now' | 'schedule' | 'draft'>[] = [
  { value: 'now', label: 'Publier maintenant' },
  { value: 'schedule', label: 'Programmer' },
  { value: 'draft', label: 'Brouillon' },
];

describe('SegmentedControl', () => {
  it('renders nothing without options', () => {
    const { container } = render(<SegmentedControl />);

    expect(container).toBeEmptyDOMElement();
  });

  it('is a named group of toggle buttons, with only the selected one pressed', () => {
    render(<SegmentedControl label="Programmation" options={MODES} value="schedule" />);

    expect(screen.getByRole('group', { name: 'Programmation' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('button').map((button) => button.getAttribute('aria-pressed')),
    ).toEqual(['false', 'true', 'false']);
  });

  it('can be named by a visible title', () => {
    render(
      <>
        <h2 id="schedule-title">Programmation</h2>
        <SegmentedControl aria-labelledby="schedule-title" options={MODES} value="now" />
      </>,
    );

    expect(screen.getByRole('group', { name: 'Programmation' })).toBeInTheDocument();
  });

  it('gives the pressed option to onChange, by click or keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SegmentedControl options={MODES} value="schedule" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Brouillon' }));
    await user.tab({ shift: true });
    await user.tab({ shift: true });
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Publier maintenant' })).toHaveFocus();
    expect(onChange.mock.calls).toEqual([['draft'], ['now']]);
  });

  it('does not call onChange for the option already selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SegmentedControl options={MODES} value="schedule" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Programmer' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('presses no option for a value that matches none', () => {
    render(<SegmentedControl options={MODES} value={'later' as 'now'} />);

    expect(screen.queryByRole('button', { pressed: true })).toBeNull();
  });

  it('skips a disabled option, and every option when the control is disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <SegmentedControl
        options={[MODES[0], { ...MODES[1], disabled: true }, MODES[2]] as SegmentedOption[]}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Programmer' }));
    expect(screen.getByRole('button', { name: 'Programmer' })).toBeDisabled();

    rerender(<SegmentedControl options={MODES} onChange={onChange} disabled />);
    await user.tab();

    expect(screen.getAllByRole('button').every((button) => button.hasAttribute('disabled'))).toBe(
      true,
    );
    expect(document.body).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('leaves out repeated and unusable options', () => {
    render(
      <SegmentedControl
        options={[...MODES, MODES[0], { value: 'x' }] as SegmentedOption[]}
        value="now"
      />,
    );

    expect(screen.getAllByRole('button')).toHaveLength(3);
  });
});
