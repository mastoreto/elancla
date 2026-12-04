/** The form an email is stored and compared in: no surrounding spaces, all lowercase. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
