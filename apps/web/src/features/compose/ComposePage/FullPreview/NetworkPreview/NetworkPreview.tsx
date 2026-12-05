import { formatCount, getCountLevel, NETWORKS, NetworkBadge } from '@fanal/ui';
import { useId } from 'react';

import type { AccountResponse, MediaResponse, Network } from '../../../../../api/types';
import { countCharacters } from '../../../utils/characterCount';
import { getAccountSignature, signText } from '../../../utils/signature';
import { getNetworkNote } from '../../../utils/preview';
import { PreviewPost } from '../../PreviewPost/PreviewPost';
import { DEFAULT_DEVICE, PREVIEW_LINES } from '../constants';
import type { PreviewDevice } from '../types';
import * as styles from './NetworkPreview.css';

/** Props of {@link NetworkPreview}. */
export interface NetworkPreviewProps {
  /** Network of the column; without one, the column renders nothing. */
  network?: Network;
  /** First account of the post on that network; without one, the column renders nothing. */
  account?: AccountResponse;
  /** Text of the post; empty by default. */
  body?: string;
  /**
   * Messages of the thread, the text included, which the note of X tells from two.
   *
   * @default 1
   */
  messageCount?: number;
  /** When the post goes out, after the handle. */
  when?: string;
  /**
   * Device that the post is drawn for, which sets the lines of the text. An unknown device draws
   * it for a computer.
   *
   * @default 'desktop'
   */
  device?: PreviewDevice;
  /** Media of the post, in their order: the first one shows under the text. None by default. */
  media?: readonly MediaResponse[];
}

/**
 * Column of one network in the full preview, from the FullPreview mockup: the badge and the name
 * of the network with the count of the text, the post cut after the lines that the network
 * shows on the device, and a note on how the network shows the text.
 */
export function NetworkPreview({
  network,
  account,
  body = '',
  messageCount = 1,
  when,
  device = DEFAULT_DEVICE,
  media,
}: NetworkPreviewProps) {
  const nameId = useId();
  if (!network || !account) {
    return null;
  }

  const text = signText({ text: body, signature: getAccountSignature(account) });
  const countParams = {
    count: countCharacters({ text, network }),
    limit: NETWORKS[network].characterLimit,
  };
  const isOver = getCountLevel(countParams) === 'over';
  const note = getNetworkNote({ network, body: text, messageCount });
  const isKnownDevice = device in PREVIEW_LINES;
  const usableDevice = isKnownDevice ? device : DEFAULT_DEVICE;

  return (
    <section aria-labelledby={nameId} className={styles.columnRecipe({ device: usableDevice })}>
      <div className={styles.head}>
        <h3 id={nameId} className={styles.name}>
          <NetworkBadge network={network} size="sm" />
          {NETWORKS[network].name}
        </h3>
        <span className={styles.countRecipe({ over: isOver })}>{formatCount(countParams)}</span>
      </div>
      <PreviewPost
        body={body}
        account={account}
        network={network}
        when={when}
        maxLines={PREVIEW_LINES[usableDevice][network]}
        showsOverLimit={false}
        media={media}
        mediaSize={usableDevice}
        className={styles.post}
      />
      {note && <p className={styles.note}>{note}</p>}
    </section>
  );
}
