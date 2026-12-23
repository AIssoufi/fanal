# Media

A media is an image or a video of the library of a workspace, which its posts can show. The browser sends each file straight to the storage, at an address that the API signs, as the architecture asks: Cloudflare R2 online ([R2](#r2)), the disk of the API on a developer's machine, in the tests and in the CI ([Local storage](#local-storage)). A post shows up to 4 media of the library, in their order ([Posts](post-rules.md)), which the « Ajouter un média » dialog of the editor chooses or uploads ([Editor](#editor)).

## Routes

| Route                    | Does                                                                  | Answers                 |
| ------------------------ | --------------------------------------------------------------------- | ----------------------- |
| `POST /media/upload-url` | Adds a media to the library and signs the address where its file goes | 201, 401, 403, 422      |
| `GET /media`             | Lists the library of the workspace, the last uploaded first           | 200, 401, 403           |
| `PATCH /media/{id}`      | Changes the description of a media for the people who cannot see it   | 200, 401, 403, 404, 422 |

Every route reads the access token in `Authorization: Bearer`, as the `/me` routes do ([Authentication](authentication.md#routes)), and works on the first workspace of the user. A media of another workspace answers 404. Every member reads the library; uploading and describing a media is for the admins and the editors, a viewer gets 403. Without a database, every route answers 503.

Each media gives its `name`, its `kind` (`image` or `video`), its `mime_type`, its `size` in bytes, its `alt_text` (null until written), the `url` where its file is read, and its `created_at`.

## Upload

1. The browser asks `POST /media/upload-url` with the name, the type and the size of the file: `{"file_name": "Suspension Opaline.jpg", "mime_type": "image/jpeg", "size": 2457600}`.
2. The API checks the type and the size, writes the media in the library and answers it with `upload`: the `url`, the `method` (`PUT`), the `headers` to send (`Content-Type`) and `expires_at`, 15 minutes later.
3. The browser sends the file there, with these headers and no access token. The address is signed for the type and the size given: a file of another type or size is refused.
4. The file is then read at the `url` of the media.

| Kind  | Types                                                | Largest file |
| ----- | ---------------------------------------------------- | ------------ |
| Image | `image/jpeg`, `image/png`, `image/webp`, `image/gif` | 10 MiB       |
| Video | `video/mp4`, `video/quicktime`                       | 200 MiB      |

The type is read whatever its case and its surrounding blanks. Another type answers 422 on `mime_type` (`unsupported_type`); an empty or too large file answers 422 on `size` (`empty_file`, `too_large`).

The media is named after its file, without its folders and its extension, and cut to 255 characters: `photos/Le four.png` gives `Le four`. Its file gets a key that nobody guesses, in the folder of its workspace: `<workspace id>/<random id>.jpg`, with the extension of its type rather than that of the uploaded file.

The media joins the library as soon as the address is signed: a sending that fails leaves a media without a file, until a route deletes the media.

## Description

`PATCH /media/{id}` with `{"alt_text": "Suspension en verre soufflé ambré allumée au dessus d’une table en bois"}` describes the media for the screen readers, on the networks that allow it. The description loses its surrounding blanks; a blank one or `null` clears it. It holds 1000 characters at most, the limit of X. An image without description stops the scheduling of the posts that show it, with `no_alt_text` on `media.<rank>`; a video needs none.

## Editor

The « Ajouter une image ou une vidéo » button of the toolbar, and « Ajouter un média » under the text, open the « Ajouter un média » dialog (`apps/web/src/features/compose/ComposePage/MediaPicker`). It reads `GET /media` and shows the library, the media of the post already chosen and numbered in their order. Choosing a media puts it after the others, up to 4; leaving one out removes it from the post. Each image chosen gets a field for its description, filled with the one of the library. « Ajouter le média » saves each description that changed with `PATCH /media/{id}`, then gives the media to the draft, which the autosave sends as `media_ids`.

The « Importer » tab of the dialog sends files of the computer to the library, dropped on its zone or picked with « Parcourir les fichiers », which offers the types of the table above. The editor checks each file as the API does, then uploads it ([Upload](#upload)): `apps/web/src/api/media.ts` asks `POST /media/upload-url` through the typed client, then sends the file with `fetch`, the one call outside the typed client, since the storage stays out of the OpenAPI document. The media that joined the library go first in it and are chosen after the others, up to 4, and the dialog goes back to « Bibliothèque » to describe them. A refused file keeps the dialog on « Importer », with a message that names it: another type, an empty or too large file, or a sending that failed.

The media follow the text of the post, and the first one shows in the previews. « Programmer » and « Publier maintenant » check the descriptions as the API does: an image without one stops the sending, with a message under the media, and the focus goes to the media button of the toolbar.

In development, the mocks of `/media` hold the eight media of the MediaPicker mockup, drawn as striped pictures with their names (`apps/web/src/mocks/media`). They take uploads too: `POST /media/upload-url` checks the file as the API does and signs an address under `/media/files`, where a `PUT` answers 204 and keeps nothing; the new media joins the library until the page reloads.

## Local storage

On a developer's machine, in the tests and in the CI, the API keeps the files under `MEDIA_FOLDER` (`uploads` by default, relative to the folder the API starts in: `apps/api/uploads` with `pnpm api:dev`, ignored by git). It signs the addresses with a key derived from `JWT_SECRET`: without one, the key changes at each start, which only breaks the addresses not used yet.

| Route                    | Does                                                            | Answers       |
| ------------------------ | --------------------------------------------------------------- | ------------- |
| `PUT /media/files/{key}` | Receives the file of a signed address, which `upload.url` gives | 204, 400, 403 |
| `GET /media/files/{key}` | Serves a file, at the `url` of its media                        | 200, 404      |

These routes stand in for R2, so they stay out of the OpenAPI document. The sending needs `expires` and `signature` in its query, as given, and the `Content-Type` and the `Content-Length` that the address was signed for: otherwise 403 (`invalid-upload-url`). A body of another length than its `Content-Length` answers 400 (`upload-size-mismatch`) and leaves no file. The file appears once complete; a new sending at the same address replaces it. Reading needs no token, as on a public R2 bucket: the key is the secret. A key that the API never gives answers 404 (`media-file-not-found`), so no path leaves the folder.

Online, Cloud Run forgets its disk at each start: the API keeps no file there, R2 does.

## R2

Once its five `R2_` settings are set, the API stores the files in a bucket of Cloudflare R2, `fanal-media` in production; without them, on the disk. A part of them stops the API at start, so that a media never lands on the disk of Cloud Run by mistake.

| Setting                | Value in production                                                     |
| ---------------------- | ----------------------------------------------------------------------- |
| `R2_ENDPOINT`          | `https://<account id>.r2.cloudflarestorage.com`, the S3 API of R2       |
| `R2_BUCKET`            | `fanal-media`                                                           |
| `R2_ACCESS_KEY_ID`     | Key of an API token of R2 limited to the bucket, from a GitHub variable |
| `R2_SECRET_ACCESS_KEY` | Its secret, from Secret Manager                                         |
| `R2_PUBLIC_URL`        | `https://media.fanal.issoufi.fr`, the custom domain of the bucket       |

- **Sending**: `upload.url` is an address of the S3 API of R2, `PUT /fanal-media/<key>`, signed by the API with Signature Version 4 in its query (`fanal/adapters/storage/presigned_urls.py`), valid 15 minutes. It signs the `Content-Type` and the `Content-Length` of the file: R2 refuses a file of another type or size, as the disk does. The browser sends the length itself, from the file. The address names the access key of the token, never its secret.
- **Reading**: the `url` of a media is on the custom domain of the bucket, `https://media.fanal.issoufi.fr/<key>`, served by Cloudflare without a token, as on the disk: the key is the secret.
- **Deleting**: the API sends `DELETE /fanal-media/<key>` itself, signed the same way, when a workspace leaves with the account of its last member ([Account deletion](account-deletion.md)).
- **Token**: the API token of R2 has the level « Object Read & Write », limited to the bucket, which both the sending and the deletion of the files need. With « Object Read only », R2 refuses both. The files that a wrong token left behind are the ones of the failed `delete_media_files` jobs: once the token has the right level, queue those jobs again ([Deleting files](queue.md#deleting-files)).
- **CORS**: the bucket lets `https://fanal.issoufi.fr` send `PUT` with `Content-Type`, and read with `GET` and `HEAD`. The previews of the pull requests use the mocks, and never reach it.
- The signature follows the example of the documentation of S3, which its tests check. No SDK of AWS: the API only signs addresses, a few tested lines.
