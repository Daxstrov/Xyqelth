/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/validations/index.ts
   Input validation shared by client forms and server actions.
   Mirrors the original application's rules exactly.
   ========================================================================== */

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface ValidationResult {
  ok: boolean;
  error?: string;
}

export function validateFullName(name: string): ValidationResult {
  if (!name || name.trim().length < 2) {
    return { ok: false, error: 'Enter your full name (at least 2 characters).' };
  }
  if (name.trim().length > 80) {
    return { ok: false, error: 'Full name must be 80 characters or fewer.' };
  }
  return { ok: true };
}

export function validateUsername(username: string): ValidationResult {
  if (!USERNAME_PATTERN.test(username)) {
    return {
      ok: false,
      error: 'Username must be 3–20 characters: lowercase letters, numbers or underscore.',
    };
  }
  return { ok: true };
}

export function validateEmail(email: string): ValidationResult {
  if (!EMAIL_PATTERN.test(email)) {
    return { ok: false, error: 'Enter a valid email address.' };
  }
  return { ok: true };
}

export function validatePassword(password: string): ValidationResult {
  if (password.length < 8) {
    return { ok: false, error: 'Password must be at least 8 characters.' };
  }
  if (password.length > 72) {
    return { ok: false, error: 'Password must be 72 characters or fewer.' };
  }
  return { ok: true };
}

export function validatePasswordConfirmation(password: string, confirm: string): ValidationResult {
  if (!confirm || password !== confirm) {
    return { ok: false, error: 'Passwords do not match.' };
  }
  return { ok: true };
}

export function validateManifesto(manifesto: string): ValidationResult {
  if (!manifesto || manifesto.trim().length < 20) {
    return { ok: false, error: 'Write a manifesto of at least 20 characters.' };
  }
  if (manifesto.trim().length > 2000) {
    return { ok: false, error: 'Manifesto must be 2000 characters or fewer.' };
  }
  return { ok: true };
}

export interface RegistrationInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export function validateRegistration(input: RegistrationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = validateFullName(input.fullName);
  if (!name.ok) errors.fullName = name.error!;
  const username = validateUsername(input.username);
  if (!username.ok) errors.username = username.error!;
  const email = validateEmail(input.email);
  if (!email.ok) errors.email = email.error!;
  const password = validatePassword(input.password);
  if (!password.ok) errors.password = password.error!;
  const confirm = validatePasswordConfirmation(input.password, input.confirmPassword);
  if (!confirm.ok) errors.confirmPassword = confirm.error!;
  return errors;
}
