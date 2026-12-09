/**
 * Where the copy of the code stands: `idle` before any copy and once its outcome is no longer
 * told, `copied` when the code reached the clipboard, `failed` when the browser refused it or has
 * no clipboard.
 */
export type CopyStatus = 'idle' | 'copied' | 'failed';
