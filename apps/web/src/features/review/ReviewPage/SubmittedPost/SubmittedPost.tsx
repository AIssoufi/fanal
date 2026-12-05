import { Button, Card, CharCounter } from '@fanal/ui';

import type { PostResponse } from '../../../../api/types';
import { NetworkList } from '../../../../components/NetworkList/NetworkList';
import { MediaThumbnail } from '../../../compose/ComposePage/MediaThumbnail/MediaThumbnail';
import { getNetworksOf } from '../../../compose/utils/accounts';
import { countCharacters } from '../../../compose/utils/characterCount';
import { REVIEW_TEXTS } from '../../constants/texts';
import * as styles from './SubmittedPost.css';

/** Props of {@link SubmittedPost}. */
export interface SubmittedPostProps {
  /** The post that waits for a review; an empty card without one. */
  post?: PostResponse;
  /** Called by « Voir l’aperçu par réseau ». */
  onPreview?: () => void;
}

/**
 * The post that an admin reviews, from the Review mockup: its networks, its text, its first
 * media, the count of its text on each network, and « Voir l’aperçu par réseau ».
 */
export function SubmittedPost({ post, onPreview }: SubmittedPostProps) {
  const networks = getNetworksOf(post?.targets ?? []);
  const body = post?.body ?? '';
  const [media] = post?.media ?? [];
  return (
    <Card className={styles.card}>
      <NetworkList networks={networks} />
      {body.trim() !== '' && <p className={styles.text}>{body}</p>}
      {media && (
        <MediaThumbnail media={media} alt={media.alt_text ?? ''} className={styles.media} />
      )}
      {networks.length > 0 && (
        <div className={styles.counters}>
          {networks.map((network) => (
            <CharCounter
              key={network}
              network={network}
              count={countCharacters({ text: body, network })}
            />
          ))}
        </div>
      )}
      <Button className={styles.preview} onClick={() => onPreview?.()}>
        {REVIEW_TEXTS.preview}
      </Button>
    </Card>
  );
}
