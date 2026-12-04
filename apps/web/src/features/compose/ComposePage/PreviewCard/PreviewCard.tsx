import { Card, NETWORKS } from '@fanal/ui';
import { useState } from 'react';

import type { AccountResponse, MediaResponse, Network } from '../../../../api/types';
import { COMPOSE_TEXTS } from '../../constants/texts';
import { getNetworksOf } from '../../utils/accounts';
import { PreviewPost } from '../PreviewPost/PreviewPost';
import * as styles from './PreviewCard.css';

/** Props of {@link PreviewCard}. */
export interface PreviewCardProps {
  /** Text of the post; empty by default. */
  body?: string;
  /** Accounts of the post, in the order of the workspace; none by default. */
  accounts?: readonly AccountResponse[];
  /**
   * When the post goes out, after the handle: "à l’instant", "10 déc. à 09 h 30".
   *
   * @default 'brouillon'
   */
  when?: string;
  /** Media of the post, in their order: the first one shows under the text. None by default. */
  media?: readonly MediaResponse[];
}

/**
 * "Aperçu" section of the editor, from the Main mockup: a tab per network of the post, and the
 * post as that network could show it, from its first account there, with the sentence that tells
 * a text too long for it and its first media. Without an account, it asks for one.
 */
export function PreviewCard({
  body = '',
  accounts = [],
  when = COMPOSE_TEXTS.previewWhen,
  media,
}: PreviewCardProps) {
  const [pickedNetwork, setPickedNetwork] = useState<Network>();
  const networks = getNetworksOf(accounts);
  const network = networks.find((candidate) => candidate === pickedNetwork) ?? networks[0];
  const account = accounts.find((candidate) => candidate.network === network);

  return (
    <Card title={COMPOSE_TEXTS.previewTitle} meta={COMPOSE_TEXTS.previewMeta}>
      {network && account ? (
        <>
          <div className={styles.tabs}>
            {networks.map((tabNetwork) => {
              const isActive = tabNetwork === network;
              return (
                <button
                  key={tabNetwork}
                  type="button"
                  aria-pressed={isActive}
                  className={styles.tabRecipe({ active: isActive })}
                  onClick={() => {
                    setPickedNetwork(tabNetwork);
                  }}
                >
                  {NETWORKS[tabNetwork].name}
                </button>
              );
            })}
          </div>
          <PreviewPost body={body} account={account} network={network} when={when} media={media} />
        </>
      ) : (
        <p className={styles.empty}>{COMPOSE_TEXTS.previewEmpty}</p>
      )}
    </Card>
  );
}
