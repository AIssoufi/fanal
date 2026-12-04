import { type APIRequestContext, expect, test } from '@playwright/test';

import { COMPOSE_LINK, NAVIGATION_ACCOUNT } from './constants';
import { API_URL } from './servers';
import { findAxeViolations, signInThroughApi } from './utils';

/**
 * Account of the media journey: the one of the navigation journeys, which look at neither the
 * media nor the drafts. The other journeys already use the 5 sign-ups that the API allows an IP
 * address in an hour.
 */
const MEDIA_ACCOUNT = NAVIGATION_ACCOUNT;

/** Status of an answer of the API that went well. */
const OK_STATUS = 200;

/** Picture of one pixel, the smallest PNG file that the storage keeps. */
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

/** Description that the journey gives the uploaded picture. */
const ALT_TEXT = 'Vase en verre soufflé posé sur l’établi';

/** A media of the library, as `GET /media` answers it. */
interface LibraryMedia {
  /** Name of the media, after its file. */
  name: string;
  /** Description, null until written. */
  alt_text: string | null;
  /** Address where its file is read. */
  url: string;
}

/**
 * Reads the library of the account of the journey through the API.
 *
 * @param request Client of the API of the test.
 * @returns The media, the last uploaded first.
 */
async function readLibrary(request: APIRequestContext): Promise<LibraryMedia[]> {
  const login = await request.post(`${API_URL}/auth/login`, {
    data: { email: MEDIA_ACCOUNT.email, password: MEDIA_ACCOUNT.password, remember: false },
  });
  expect(login.status(), await login.text()).toBe(OK_STATUS);
  const { access_token: accessToken } = (await login.json()) as { access_token: string };
  const response = await request.get(`${API_URL}/media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  expect(response.status(), await response.text()).toBe(OK_STATUS);
  const { items } = (await response.json()) as { items: LibraryMedia[] };
  return items;
}

test('uploads a picture from the computer, describes it and adds it to a post', async ({
  page,
  request,
}) => {
  await signInThroughApi({ page, account: MEDIA_ACCOUNT });
  await page.goto(COMPOSE_LINK.path);

  await page.getByRole('button', { name: 'Ajouter une image ou une vidéo' }).click();
  const dialog = page.getByRole('dialog', { name: 'Ajouter un média' });
  await expect(dialog.getByRole('button', { name: 'Bibliothèque' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await dialog.getByRole('button', { name: 'Importer' }).click();
  await expect(dialog.getByText('Déposez vos fichiers ici')).toBeVisible();
  expect(await findAxeViolations(page)).toEqual([]);

  // A file of another type stays on the computer, with its message.
  const fileInput = dialog.getByLabel('Parcourir les fichiers');
  await fileInput.setInputFiles({
    name: 'Devis.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7'),
  });
  await expect(dialog.getByRole('alert')).toContainText(
    '« Devis.pdf » n’est pas une image ou une vidéo acceptée',
  );

  // A picture goes to the storage, joins the library and is chosen.
  await fileInput.setInputFiles({
    name: 'Vase ambré.png',
    mimeType: 'image/png',
    buffer: PIXEL_PNG,
  });
  // The last uploaded comes first, even when a retry of the journey uploaded one before.
  await expect(dialog.getByRole('button', { name: /^Vase ambré/u }).first()).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dialog.getByRole('button', { name: 'Bibliothèque' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(dialog.getByRole('status')).toHaveText('1 sur 4 choisi');

  await dialog
    .getByRole('textbox', { name: 'Description de l’image pour les personnes malvoyantes' })
    .fill(ALT_TEXT);
  await dialog.getByRole('button', { name: 'Ajouter le média' }).click();

  await expect(dialog).toBeHidden();
  await expect(page.getByRole('main').getByRole('img', { name: 'Vase ambré' })).toBeVisible();

  const [media] = await readLibrary(request);
  expect(media).toMatchObject({ name: 'Vase ambré', alt_text: ALT_TEXT });
  const file = await request.get(media?.url ?? '');
  expect(file.status()).toBe(OK_STATUS);
  expect(await file.body()).toEqual(PIXEL_PNG);
});
