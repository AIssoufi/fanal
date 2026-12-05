import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

import { E2E_DATABASE_URL, WEB_URL } from './servers';

/** Folder of the API, where its commands run. */
const API_DIR = resolve(import.meta.dirname, '../../api');

/** Path of the invitation page in the link of an invitation e-mail, up to its token. */
const INVITATION_LINK_PATTERN = /\/invitation\?jeton=[\w-]+/u;

/** Start of the lines of the logs that write an e-mail, before its address. */
const EMAIL_LOG_PREFIX = 'E-mail to ';

/**
 * Runs the jobs of the queue that are due, as Cloud Scheduler does online: the Simulator
 * publishes the posts to send, and the e-mails go to the logs, links included.
 *
 * Only one journey runs it at a time: another run would take the jobs, and the e-mails with them.
 *
 * @returns What the command printed, its logs included, where the e-mails are.
 * @throws {Error} When the command fails, with what it printed.
 */
export function dispatchDueJobs(): string {
  const run = spawnSync('uv', ['run', 'fanal', 'dispatch'], {
    cwd: API_DIR,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL, WEB_APP_URL: WEB_URL },
    encoding: 'utf8',
  });
  const output = `${run.stdout}${run.stderr}`;
  if (run.status !== 0) {
    throw new Error(`fanal dispatch failed (${String(run.status)}):\n${output}`);
  }
  return output;
}

/** Parameters of {@link findInvitationPath}. */
export interface FindInvitationPathParams {
  /** What {@link dispatchDueJobs} printed. */
  output: string;
  /** Address that the invitation went to. */
  email: string;
}

/**
 * Finds the link of the invitation e-mail sent to an address in the logs of the dispatch.
 *
 * @returns The path of the invitation page with its token, such as `/invitation?jeton=abc`.
 * @throws {Error} When no e-mail with a link of an invitation went to the address.
 *
 * @example
 * const path = findInvitationPath({ output: dispatchDueJobs(), email: 'theo@example.fr' });
 */
export function findInvitationPath({ output, email }: FindInvitationPathParams): string {
  const missing = new Error(`No invitation e-mail to ${email} in the dispatch:\n${output}`);
  const start = output.indexOf(`${EMAIL_LOG_PREFIX}${email}\n`);
  const isEmailMissing = start === -1;
  if (isEmailMissing) {
    throw missing;
  }
  // The e-mail ends where the next one starts, so that its link is never another one's.
  const next = output.indexOf(EMAIL_LOG_PREFIX, start + EMAIL_LOG_PREFIX.length);
  const isLastEmail = next === -1;
  const end = isLastEmail ? output.length : next;
  const link = INVITATION_LINK_PATTERN.exec(output.slice(start, end));
  if (link === null) {
    throw missing;
  }
  return link[0];
}
