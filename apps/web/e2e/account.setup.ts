import { test as setup } from '@playwright/test';

import { NAVIGATION_ACCOUNT } from './constants';
import { signUpThroughApi } from './utils';

setup('creates the account of the navigation journeys', async ({ request }) => {
  await signUpThroughApi({ request, account: NAVIGATION_ACCOUNT });
});
