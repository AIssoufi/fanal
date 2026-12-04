import type { MediaKind } from '../../api/types';

/** Media of the library of the mocks, from which each request builds the answer of the API. */
export interface MockMediaSeed {
  /** Id of the media. */
  id: string;
  /** Name that the library shows. */
  name: string;
  /** Image or video. */
  kind: MediaKind;
  /** Type of its file. */
  mimeType: string;
  /** Size of its file, in bytes. */
  size: number;
  /** Description for the people who cannot see it, or `null` until it is written. */
  altText: string | null;
  /** When it was uploaded, in UTC. */
  createdAt: string;
}

/** State of the mocks of the `/media` routes: what a test or a user uploaded and wrote. */
export interface MockMediaState {
  /** Descriptions written through the mocks, by id of media: each replaces that of the seed. */
  altTexts: Map<string, string | null>;
  /** Media uploaded through the mocks, which join the library of Maison Lumen. */
  uploaded: MockMediaSeed[];
}

/** File that `POST /media/upload-url` describes, once read. */
export interface MockUploadRequest {
  /** Name of the file, with its folders and its extension. */
  fileName: string;
  /** Type of the file, in lower case. */
  mimeType: string;
  /** Size of the file, in bytes. */
  size: number;
}
