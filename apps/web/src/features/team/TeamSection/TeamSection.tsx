import { Button, Card } from '@fanal/ui';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { membersQueryOptions } from '../../../api/team';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { TEAM_TEXTS } from '../constants/texts';
import { useMemberReview } from '../hooks/useMemberReview/useMemberReview';
import { InviteMemberDialog } from './InviteMemberDialog/InviteMemberDialog';
import { MemberRow } from './MemberRow/MemberRow';
import * as styles from './TeamSection.css';

/**
 * "Équipe" section of the Accounts mockup: who can write, schedule and review, with their role
 * and their review. An admin sees "Inviter un membre", which opens the InviteMember dialog, and
 * ticks the review of the editors; the other members read the team. The team comes from the
 * query that the route loaded; a read that fails reaches the server error page.
 */
export function TeamSection() {
  const { data: team } = useSuspenseQuery(membersQueryOptions());
  const canManage = useCanManageTeam();
  const { changeReview } = useMemberReview();
  const session = useStore(sessionStore, (state) => state.session ?? state.expiredSession);
  const [dialogKey, setDialogKey] = useState(0);
  const [isInviting, setIsInviting] = useState(false);

  // A new dialog replaces the closed one, so that the next invitation starts empty. It mounts
  // closed: a dialog that mounted open would close itself in the double effects of development.
  function closeInvitation(): void {
    setIsInviting(false);
    setDialogKey((key) => key + 1);
  }

  return (
    <Card>
      <div className={styles.head}>
        <div className={styles.heading}>
          <h2 className={styles.title}>{TEAM_TEXTS.title}</h2>
          <p className={styles.description}>{TEAM_TEXTS.description}</p>
        </div>
        {canManage && (
          <Button
            onClick={() => {
              setIsInviting(true);
            }}
          >
            {TEAM_TEXTS.invite}
          </Button>
        )}
      </div>
      <ul className={styles.list}>
        {team.items.map((member) => (
          <MemberRow
            key={member.user_id}
            member={member}
            isSelf={member.user_id === session?.user.id}
            canManage={canManage}
            onReviewChange={(requiresReview) => {
              changeReview({ userId: member.user_id, requiresReview });
            }}
          />
        ))}
      </ul>
      {canManage && (
        <InviteMemberDialog
          key={dialogKey}
          open={isInviting}
          workspaceName={session?.workspace.name}
          onClose={closeInvitation}
        />
      )}
    </Card>
  );
}
