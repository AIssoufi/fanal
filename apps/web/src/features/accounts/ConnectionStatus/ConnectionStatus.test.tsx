import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ConnectionState } from '../types';
import { ConnectionStatus } from './ConnectionStatus';
import * as styles from './ConnectionStatus.css';

describe('ConnectionStatus', () => {
  it('draws a connected account in green', () => {
    render(<ConnectionStatus state={{ kind: 'connected' }} label="Connecté" />);

    expect(screen.getByText('Connecté')).toHaveClass(styles.status.connected);
  });

  it.each<[string, ConnectionState]>([
    ['Connexion expire dans 5 jours', { kind: 'expiring', days: 5 }],
    ['Connexion expirée', { kind: 'expired' }],
  ])('draws « %s » in the danger color', (label, state) => {
    const { container } = render(<ConnectionStatus state={state} label={label} />);

    expect(screen.getByText(label)).toHaveClass(styles.status.expired);
    expect(container.querySelector('[aria-hidden="true"]')).toHaveClass(styles.dot.expired);
  });

  it('takes a connected account without a state', () => {
    render(<ConnectionStatus label="Connecté" />);

    expect(screen.getByText('Connecté')).toHaveClass(styles.status.connected);
  });

  it('renders nothing without words, and does not throw without props', () => {
    const { container } = render(<ConnectionStatus />);
    const empty = render(<ConnectionStatus state={{ kind: 'expired' }} label="" />);

    expect(container).toBeEmptyDOMElement();
    expect(empty.container).toBeEmptyDOMElement();
  });
});
