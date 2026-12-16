/** `maria@example.com` -> `m***@example.com`: administrators never see a member's full email. */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  return `${email[0]}***${email.slice(at)}`;
}

/** What an administrator sees to tell people apart: the chosen name, else the masked email. */
export function memberLabel(person: {
  displayName: string | null;
  email: string | null;
}): string {
  if (person.displayName) return person.displayName;
  return person.email ? maskEmail(person.email) : "—";
}
