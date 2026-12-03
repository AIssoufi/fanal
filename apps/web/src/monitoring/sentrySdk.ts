// The parts of the Sentry SDK that the app uses. errorTracking.ts loads this module on demand:
// importing `@sentry/browser` whole would bring its replay and feedback widgets along, which
// named exports leave out of the build.
export { captureException, init } from '@sentry/browser';
