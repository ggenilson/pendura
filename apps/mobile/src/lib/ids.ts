import { randomUUID } from 'expo-crypto';

/** Client-generated ids: rows created offline keep them when they sync (no duplicates, §4.5). */
export const newId = () => randomUUID();

/** A short human code for tutor invites: no 0/O/1/I so it reads well aloud. */
export function inviteCode(length = 6) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i += 1) code += alphabet[Math.floor(Math.random() * alphabet.length)];
  return code;
}
