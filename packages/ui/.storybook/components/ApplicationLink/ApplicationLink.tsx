// The interface of Storybook compiles JSX to React.createElement unless the file asks for the
// automatic runtime, which it provides.
/** @jsxRuntime automatic */
import { Button } from 'storybook/internal/components';

import { APP_LINK_LABEL, APP_URL } from '../../constants';

/**
 * « Application » in the toolbar of Storybook: a link to the app online, in a new tab. The
 * SbWelcome mockup puts it at the foot of the sidebar, which Storybook does not offer.
 */
export function ApplicationLink() {
  return (
    <Button asChild variant="ghost" size="small" ariaLabel={false}>
      <a href={APP_URL} target="_blank" rel="noreferrer">
        {APP_LINK_LABEL}
      </a>
    </Button>
  );
}
