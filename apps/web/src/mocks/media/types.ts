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

/** State of the mocks of the `/media` routes: the descriptions that a test or a user wrote. */
export interface MockMediaState {
  /** Descriptions written through the mocks, by id of media: each replaces that of the seed. */
  altTexts: Map<string, string | null>;
}
