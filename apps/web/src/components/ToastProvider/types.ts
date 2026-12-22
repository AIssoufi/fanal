/** What every toast may tell, whatever its tone. */
interface ToastRequestBase {
  /**
   * Group of the toast, such as the moves of the calendar: it takes the place of the toast of the
   * same group on screen, so that only the last one offers its action. None by default, which
   * stacks the toast with the others.
   */
  group?: string;
}

/**
 * Toast that confirms an action or informs, which goes away by itself after a few seconds:
 * "Brouillon enregistré · Annuler".
 */
export interface InfoToastRequest extends ToastRequestBase {
  /** Tone of the toast. */
  tone?: 'default';
  /** What happened, such as "Brouillon enregistré". */
  message: string;
  /** Short line above the message, such as « Bienvenue dans Maison Lumen ». None by default. */
  title?: string;
  /** Text of the action, such as "Annuler" or "Voir". */
  actionLabel?: string;
  /** Called when the user presses the action; the toast then goes away. */
  onAction?: () => void;
}

/**
 * Toast that reports a failure. It stays until the user acts, so it needs an action:
 * "Impossible d'enregistrer le brouillon. · Réessayer".
 */
export interface ErrorToastRequest extends ToastRequestBase {
  /** Tone of the toast. */
  tone: 'error';
  /** What failed, such as "Impossible d’enregistrer le brouillon.". */
  message: string;
  /** No title: an error tells what failed in its message. */
  title?: never;
  /** Text of the action, such as "Réessayer". */
  actionLabel: string;
  /** Called when the user presses the action; the toast then goes away. */
  onAction: () => void;
}

/** Toast to show, from {@link InfoToastRequest} or {@link ErrorToastRequest}. */
export type ToastRequest = InfoToastRequest | ErrorToastRequest;

/** Toast on screen: the request, with the id that dismisses it. */
export type ToastEntry = ToastRequest & {
  /** Id of the toast, unique among those shown. */
  id: string;
};

/** What the app can do with toasts, from `useToast`. */
export interface ToastApi {
  /** Shows a toast and returns its id. */
  showToast: (request: ToastRequest) => string;
  /** Takes away the toast of this id, if it is still shown. */
  dismissToast: (id: string) => void;
}

/** Change to the list of toasts on screen. */
export type ToastAction =
  | {
      /** Adds a toast at the end of the list, in place of the one of its group. */
      type: 'show';
      /** The toast to add. */
      toast: ToastEntry;
    }
  | {
      /** Takes a toast away. */
      type: 'dismiss';
      /** Id of the toast to take away. */
      id: string;
    };
