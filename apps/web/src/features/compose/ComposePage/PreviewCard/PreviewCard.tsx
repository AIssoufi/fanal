import { Card, getOverLimitSentence, NETWORKS } from '@fanal/ui';
import { useState } from 'react';

import type { AccountResponse, Network } from '../../../../api/types';
import { getInitials } from '../../../../components/Avatar/utils';
import { COMPOSE_TEXTS } from '../../constants/texts';
import { getNetworksOf } from '../../utils/accounts';
import { countCharacters } from '../../utils/characterCount';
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
}

/**
 * "Aperçu" section of the editor, from the Main mockup: a tab per network of the post, and the
 * post as that network could show it, from its first account there, with the sentence that tells
 * a text too long for it. Without an account, it asks for one.
 */
export function PreviewCard({
  body = '',
  accounts = [],
  when = COMPOSE_TEXTS.previewWhen,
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
          <PreviewPost body={body} account={account} network={network} when={when} />
        </>
      ) : (
        <p className={styles.empty}>{COMPOSE_TEXTS.previewEmpty}</p>
      )}
    </Card>
  );
}

/** Props of {@link PreviewPost}. */
interface PreviewPostProps {
  /** Text of the post. */
  body: string;
  /** Account that the post goes out from. Required: the preview shows its name and handle. */
  account: AccountResponse;
  /** Network of the preview. Required: it sets the limit of the text. */
  network: Network;
  /** When the post goes out. */
  when: string;
}

/**
 * Post of the preview: the initials, name and handle of the account, when it goes out,
 * the text, the sentence that tells a text too long, and the actions of a network.
 */
function PreviewPost({ body, account, network, when }: PreviewPostProps) {
  const overLimitSentence = getOverLimitSentence({
    count: countCharacters({ text: body, network }),
    limit: NETWORKS[network].characterLimit,
    network,
  });

  return (
    <article className={styles.post}>
      <div className={styles.author}>
        <span aria-hidden="true" className={styles.avatar}>
          {getInitials(account.display_name)}
        </span>
        <div className={styles.identity}>
          <span className={styles.name}>{account.display_name}</span>
          <span className={styles.handle}>
            {account.handle} · {when}
          </span>
        </div>
      </div>
      <p className={styles.text}>{body}</p>
      {overLimitSentence && <p className={styles.overLimit}>{overLimitSentence}</p>}
      <div className={styles.actions}>
        {COMPOSE_TEXTS.previewActions.map((action) => (
          <span key={action}>{action}</span>
        ))}
      </div>
    </article>
  );
}
