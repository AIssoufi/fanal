import { Component, type ReactNode } from 'react';

import { trackError } from '../../monitoring/errorTracking';
import { ServerErrorPage } from '../ServerErrorPage/ServerErrorPage';
import { RECOVERY_CONFIRMATION_DELAY_MS } from './constants';
import { createErrorReference } from './utils';

/** Props of {@link AppErrorBoundary}. */
export interface AppErrorBoundaryProps {
  /** The app, which renders again when the user tries again. */
  children?: ReactNode;
  /**
   * Prepares a new try, such as starting to reload the data of the router, just before the app
   * renders again. The boundary does not wait for it: an error that comes from it within
   * {@link RECOVERY_CONFIRMATION_DELAY_MS} counts as a failed try.
   */
  onRetry?: () => void;
}

/** State of {@link AppErrorBoundary}. */
interface AppErrorBoundaryState {
  /** Whether an error broke the app, which then shows the server error page. */
  hasError: boolean;
  /**
   * Tries since the server error page showed; back to zero once the app runs without an error
   * for {@link RECOVERY_CONFIRMATION_DELAY_MS} after a try.
   */
  retryCount: number;
  /** Reference of the last error, for the support and the error log. */
  reference: string;
  /** When the last error happened. */
  occurredAt?: Date;
}

/**
 * Error boundary of the whole app: an error that breaks a page, or one that the router or the
 * data layer throws, shows the server error page instead of a blank screen. The boundary keeps
 * the count of tries across them, so the page tells how many failed, until the app has run for
 * {@link RECOVERY_CONFIRMATION_DELAY_MS} without an error. It logs each error, and sends it to
 * Sentry, with the reference shown to the user.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  /** No error at first. */
  override state: AppErrorBoundaryState = { hasError: false, retryCount: 0, reference: '' };

  /** Timer that forgets the tries once the app has run long enough without an error. */
  private recoveryTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * Shows the server error page, with a new reference and the moment of the error.
   *
   * @returns The state of a broken app.
   */
  static getDerivedStateFromError(): Partial<AppErrorBoundaryState> {
    return { hasError: true, reference: createErrorReference(), occurredAt: new Date() };
  }

  /**
   * Logs the error and sends it to Sentry with the reference that the page shows, so that the
   * support finds it.
   *
   * @param error Error that broke the app.
   */
  override componentDidCatch(error: unknown): void {
    this.cancelRecovery();
    const { reference } = this.state;
    console.error(`Fanal error ${reference}`, error);
    trackError({ error, reference });
  }

  /**
   * After a try, waits for the app to run without an error for
   * {@link RECOVERY_CONFIRMATION_DELAY_MS}, then forgets the tries.
   */
  override componentDidUpdate(): void {
    const isConfirmingRecovery = !this.state.hasError && this.state.retryCount > 0;
    if (!isConfirmingRecovery || this.recoveryTimer !== undefined) {
      return;
    }
    this.recoveryTimer = setTimeout(() => {
      this.recoveryTimer = undefined;
      this.setState({ retryCount: 0 });
    }, RECOVERY_CONFIRMATION_DELAY_MS);
  }

  /** Stops waiting for the recovery when the app goes away. */
  override componentWillUnmount(): void {
    this.cancelRecovery();
  }

  /** Stops waiting for the recovery: an error came first, or the app goes away. */
  private cancelRecovery(): void {
    clearTimeout(this.recoveryTimer);
    this.recoveryTimer = undefined;
  }

  /** Prepares a new try, then renders the app again: it works, or the page counts one more try. */
  private readonly retry = (): void => {
    try {
      this.props.onRetry?.();
    } catch (error) {
      // The app renders again all the same: if it is still broken, the page shows again.
      console.error('Fanal retry could not be prepared', error);
    }
    this.setState((state) => ({ hasError: false, retryCount: state.retryCount + 1 }));
  };

  /**
   * Renders the app, or the server error page after an error.
   *
   * @returns The app or the page.
   */
  override render(): ReactNode {
    const { hasError, retryCount, reference, occurredAt } = this.state;
    if (!hasError) {
      return this.props.children;
    }
    return (
      <ServerErrorPage
        failedAttempts={retryCount}
        reference={reference}
        occurredAt={occurredAt}
        onRetry={this.retry}
      />
    );
  }
}
