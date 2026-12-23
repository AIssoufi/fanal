import { Button, Card } from '@fanal/ui';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { membersQueryOptions } from '../../../api/team';
import type { MemberResponse, Role } from '../../../api/types';
import { DemoLockedNotice } from '../../../components/DemoLockedNotice/DemoLockedNotice';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { useIsDemoSession } from '../../../hooks/useIsDemoSession/useIsDemoSession';
import { TEAM_TEXTS } from '../constants/texts';
import { useMemberReview } from '../hooks/useMemberReview/useMemberReview';
import { useMemberRole } from '../hooks/useMemberRole/useMemberRole';
import { countAdmins, isDemotion } from '../utils/roleChange';
import { AloneState } from './AloneState/AloneState';
import { DemotionDialog } from './DemotionDialog/DemotionDialog';
import { InviteMemberDialog } from './InviteMemberDialog/InviteMemberDialog';
import { MemberRow } from './MemberRow/MemberRow';
import * as styles from './TeamSection.css';

/** Role that an admin chose for a member, before it leaves. */
interface Demotion {
  /** Member as the team shows them. */
  member: MemberResponse;
  /** Role chosen in their menu. */
  role: Role;
}

/**
 * "Équipe" section of the Accounts and TeamRoles mockups: who can write, schedule and review, with
 * their role and their review. An admin sees "Inviter un membre", which opens the InviteMember
 * dialog, changes the role of the members in their menus, at once, and ticks the review of the
 * editors; leaving their own role asks first, and the only admin keeps it. An admin alone reads
 * an empty state that invites the team. The other members read the team, as does a visitor of the
 * demo whatever their role, with the sentence that tells why nothing changes there. The team comes
 * from the query that the route loaded; a read that fails reaches the server error page.
 */
export function TeamSection() {
  const { data: team } = useSuspenseQuery(membersQueryOptions());
  const canManage = useCanManageTeam();
  const isDemo = useIsDemoSession();
  const { changeReview } = useMemberReview();
  const { changeRole, savingUserIds, lastAdminUserId } = useMemberRole();
  const session = useStore(sessionStore, (state) => state.session ?? state.expiredSession);
  const [dialogKey, setDialogKey] = useState(0);
  const [isInviting, setIsInviting] = useState(false);
  const [demotion, setDemotion] = useState<Demotion>();
  const isSoleAdmin = countAdmins(team.items) <= 1;
  const isAlone = canManage && team.items.length <= 1;

  // A new dialog replaces the closed one, so that the next invitation starts empty.
  function closeInvitation(): void {
    setIsInviting(false);
    setDialogKey((key) => key + 1);
  }

  /**
   * Sends the role chosen for a member, or asks first when the admin leaves their own role.
   *
   * @param params The member and the role.
   */
  function chooseRole({ member, role }: Demotion): void {
    const isSelf = member.user_id === session?.user.id;
    if (isDemotion({ isSelf, from: member.role, to: role })) {
      setDemotion({ member, role });
      return;
    }
    changeRole({ member, role, isSelf });
  }

  // The dialog closes at once: the menu of the row then waits for the API.
  function confirmDemotion(): void {
    if (demotion) {
      changeRole({ ...demotion, isSelf: true });
    }
    setDemotion(undefined);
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
      {isDemo && <DemoLockedNotice>{TEAM_TEXTS.demoLocked}</DemoLockedNotice>}
      <ul className={styles.list}>
        {team.items.map((member) => (
          <MemberRow
            key={member.user_id}
            member={member}
            isSelf={member.user_id === session?.user.id}
            canManage={canManage}
            isSoleAdmin={isSoleAdmin}
            isSavingRole={savingUserIds.has(member.user_id)}
            isLastAdmin={member.user_id === lastAdminUserId}
            onRoleChange={(role) => {
              chooseRole({ member, role });
            }}
            onReviewChange={(requiresReview) => {
              changeReview({ userId: member.user_id, requiresReview });
            }}
          />
        ))}
      </ul>
      {isAlone && (
        <AloneState
          onInvite={() => {
            setIsInviting(true);
          }}
        />
      )}
      {canManage && (
        <>
          <InviteMemberDialog
            key={dialogKey}
            open={isInviting}
            workspaceName={session?.workspace.name}
            onClose={closeInvitation}
          />
          <DemotionDialog
            role={demotion?.role}
            onCancel={() => {
              setDemotion(undefined);
            }}
            onConfirm={confirmDemotion}
          />
        </>
      )}
    </Card>
  );
}
