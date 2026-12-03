// Variables of the web app that Vite exposes, set in `.env.local` (see `.env.example`).

declare global {
  /** Variables of the web app, all optional: each has a default. */
  interface ImportMetaEnv {
    /** Base URL of the Fanal API, such as "http://localhost:8000". */
    readonly VITE_API_URL?: string;
    /** `off` stops the mocks of the API in development, so that the app calls the real API. */
    readonly VITE_API_MOCKS?: string;
    /** DSN of the Sentry project of the web app. Without it, no error is sent. */
    readonly VITE_SENTRY_DSN?: string;
    /** Environment that Sentry files the errors under; the Vite mode when it is missing. */
    readonly VITE_SENTRY_ENVIRONMENT?: string;
  }
}

export {};
