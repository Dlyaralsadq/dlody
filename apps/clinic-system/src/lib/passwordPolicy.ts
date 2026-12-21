/** Rule for new passwords (account creation and password change only, never sign-in). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 200;

export type PasswordChecks = {
  length: boolean;
  upper: boolean;
  digit: boolean;
  /** English letters, digits and symbols only: no Arabic or other scripts. */
  english: boolean;
};

export function passwordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= PASSWORD_MIN,
    upper: /[A-Z]/.test(password),
    digit: /[0-9]/.test(password),
    english: /^[\x21-\x7E]*$/.test(password),
  };
}

export function isStrongPassword(password: unknown): password is string {
  if (typeof password !== "string" || password.length > PASSWORD_MAX) return false;
  const c = passwordChecks(password);
  return c.length && c.upper && c.digit && c.english;
}

/** The message shown to the user when a new password is refused. */
export function weakPasswordMessage(ar: boolean): string {
  return ar
    ? "كلمة المرور غير مقبولة: يجب أن تكون 8 أحرف على الأقل، وبأحرف إنجليزية فقط، وتحتوي حرفاً كبيراً واحداً (A-Z) ورقماً واحداً (0-9)"
    : "Password not accepted: use at least 8 characters, English letters only, with one capital letter (A-Z) and one number (0-9)";
}

/** 0 = empty, 1 = weak (rejected), 2 = acceptable, 3 = strong. */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  if (!isStrongPassword(password)) return 1;
  let extra = 0;
  if (password.length >= 12) extra += 1;
  if (/[a-z]/.test(password)) extra += 0.5;
  if (/[^A-Za-z0-9]/.test(password)) extra += 1;
  return extra >= 1.5 ? 3 : 2;
}
