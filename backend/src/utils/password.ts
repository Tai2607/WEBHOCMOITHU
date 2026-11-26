import { argon2id, hash as argonHash, verify as argonVerify, type HashOptions } from 'argon2';

const ARGON_OPTS: HashOptions = { type: argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

export const PASSWORD_MAX = 128;
const WEAK_PREFIX = /^(1234|abcd|password|matkhau|qwerty)/i;
const REPEAT = /(.)\1{3,}/;

export interface PasswordCheck {
  len: boolean;
  case: boolean;
  num: boolean;
  sym: boolean;
  common: boolean;
  valid: boolean;
}

/** Mirrors frontend domain.js passwordScore().valid. */
export function checkPassword(pw: string): PasswordCheck {
  const s = String(pw ?? '');
  const len = s.length >= 8 && s.length <= PASSWORD_MAX;
  const hasCase = /[a-z]/.test(s) && /[A-Z]/.test(s);
  const num = /\d/.test(s);
  const sym = /[^A-Za-z0-9]/.test(s);
  const common = REPEAT.test(s) || WEAK_PREFIX.test(s);
  return { len, case: hasCase, num, sym, common, valid: len && hasCase && num && !common };
}

export const hashPassword = (pw: string): Promise<string> => argonHash(pw, ARGON_OPTS);

export async function verifyPassword(hash: string, pw: string): Promise<boolean> {
  try {
    return await argonVerify(hash, pw);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | null = null;
/** Verify against a throwaway hash so unknown users cost the same time as known ones. */
export async function burnVerify(pw: string): Promise<void> {
  dummy ??= hashPassword('not-a-real-password-for-timing-only');
  await verifyPassword(await dummy, pw);
}
