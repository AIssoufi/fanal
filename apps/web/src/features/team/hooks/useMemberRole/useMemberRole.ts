import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { ApiError } from '../../../../api/ApiError';
import { MEMBERS_QUERY_KEY } from '../../../../api/constants';
import { getProblemCode } from '../../../../api/problems';
import { renewSession } from '../../../../api/session/renewal';
import { updateMember } from '../../../../api/team';
import type { MemberListResponse, MemberResponse, Role } from '../../../../api/types';
import { useDemoLockToast } from '../../../../hooks/useDemoLockToast/useDemoLockToast';
import { useToast } from '../../../../hooks/useToast/useToast';
import { LAST_ADMIN_PROBLEM } from '../../constants/problems';
import { TEAM_TEXTS } from '../../constants/texts';
import { replaceMember, setMemberRole } from '../../utils/members';
import {
  formatOwnRoleChanged,
  formatRoleChanged,
  formatRoleFailed,
  getMemberName,
} from '../../utils/roleChange';

/** Role to give a member. */
export interface ChangeRoleParams {
  /** Member as the team shows them before the change, whose role comes back on a failure. */
  member: MemberResponse;
  /** New role of the member. */
  role: Role;
  /**
   * Whether the member is the signed-in user: no e-mail tells them, so their toast says « Vous êtes
   * maintenant rédacteur. », and their session is renewed so that the page follows their new role.
   *
   * @default false
   */
  isSelf?: boolean;
}

/** What {@link useMemberRole} gives to the team section. */
export interface MemberRole {
  /** Sends the new role of a member at once, without a confirmation. */
  changeRole: (params: ChangeRoleParams) => void;
  /** Ids of the members whose change is on its way, whose menu waits. */
  savingUserIds: ReadonlySet<string>;
  /** Id of the admin that the API kept (409 `last-admin`), whose row tells why. */
  lastAdminUserId: string | undefined;
}

/**
 * Tells whether the API refused a change because the workspace would lose its last admin.
 *
 * @param error What `updateMember` threw.
 * @returns Whether it is a 409 `last-admin`.
 */
function isLastAdminRefusal(error: unknown): boolean {
  return error instanceof ApiError && getProblemCode(error) === LAST_ADMIN_PROBLEM;
}

/**
 * Changes the role of a member, from the menus of the TeamRoles mockup. The menu keeps the choice
 * and waits while the API answers; the member then takes the answer, with the review of their new
 * role, and a toast tells that an e-mail informs them. When the change fails, the menu goes back:
 * a 409 `last-admin` shows its reason under the row, a refusal of the demo its sentence in an error
 * toast, then the team is read again, and any other failure an error toast that offers to try
 * again. When the user changes their own role, their session is renewed, so that the page
 * follows it, and a toast tells them their new role.
 *
 * @returns How to change a role, and the state of the changes.
 */
export function useMemberRole(): MemberRole {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const showDemoLock = useDemoLockToast();
  const [savingUserIds, setSavingUserIds] = useState<ReadonlySet<string>>(() => new Set());
  const [lastAdminUserId, setLastAdminUserId] = useState<string>();

  /**
   * Puts a role in the team of the cache.
   *
   * @param params The member and the role.
   */
  function putRole({ member, role }: Pick<ChangeRoleParams, 'member' | 'role'>): void {
    queryClient.setQueryData<MemberListResponse>(MEMBERS_QUERY_KEY, (team) =>
      setMemberRole({ team, userId: member.user_id, role }),
    );
  }

  const { mutate } = useMutation({
    mutationFn: ({ member, role }: ChangeRoleParams) =>
      updateMember({ userId: member.user_id, changes: { role } }),
    onMutate: async (params) => {
      setLastAdminUserId(undefined);
      setSavingUserIds((ids) => new Set(ids).add(params.member.user_id));
      await queryClient.cancelQueries({ queryKey: MEMBERS_QUERY_KEY });
      putRole(params);
    },
    onSuccess: async (member, { isSelf = false }) => {
      queryClient.setQueryData<MemberListResponse>(MEMBERS_QUERY_KEY, (team) =>
        replaceMember({ team, member }),
      );
      if (isSelf) {
        // A renewal that fails leaves the old role: the API refuses it at the next request, and
        // the session follows then.
        await renewSession().catch(() => null);
        const ownMessage = formatOwnRoleChanged(member.role);
        if (ownMessage !== undefined) {
          showToast({ message: ownMessage });
        }
        return;
      }
      showToast({ message: formatRoleChanged({ name: getMemberName(member), role: member.role }) });
    },
    onError: (error, params) => {
      putRole({ member: params.member, role: params.member.role });
      if (isLastAdminRefusal(error)) {
        setLastAdminUserId(params.member.user_id);
        return;
      }
      if (showDemoLock(error)) {
        void queryClient.invalidateQueries({ queryKey: MEMBERS_QUERY_KEY });
        return;
      }
      showToast({
        tone: 'error',
        message: formatRoleFailed(getMemberName(params.member)),
        actionLabel: TEAM_TEXTS.retry,
        onAction: () => {
          mutate(params);
        },
      });
    },
    onSettled: (_member, _error, { member }) => {
      setSavingUserIds((ids) => {
        const next = new Set(ids);
        next.delete(member.user_id);
        return next;
      });
    },
  });

  return { changeRole: mutate, savingUserIds, lastAdminUserId };
}
