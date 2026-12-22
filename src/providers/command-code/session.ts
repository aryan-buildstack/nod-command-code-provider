import { createHash } from 'node:crypto';

export function commandCodeSessionId(sessionId: string) {
  if (!sessionId) throw new Error('A Command Code request needs a session id.');
  const bytes = createHash('sha256')
    .update(`command-code/session/v1:${sessionId}`)
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x80;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
