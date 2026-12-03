// Variables of the web app that Vite exposes, set in `.env.local` (see `.env.example`).

declare global {
  /** Variables of the web app, all optional: each has a default. */
  interface ImportMetaEnv {
    /** Base URL of the Fanal API, such as "http://localhost:8000". */
    readonly VITE_API_URL?: string;
    /** `off` stops the mocks of the API in development, so that the app calls the real API. */
    readonly VITE_API_MOCKS?: string;
  }
}

export {};
