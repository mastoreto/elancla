import type { NewsletterIssueStatus } from "@ancla/contracts";

function people(count: number): string {
  return `${count} ${count === 1 ? "suscriptor" : "suscriptores"}`;
}

/** One line about who gets (or got) the issue, by status. */
export function describeIssueRecipients(
  status: NewsletterIssueStatus,
  recipients: { delivered: number; pending: number },
): string {
  const { delivered, pending } = recipients;
  if (status === "DRAFT") return `Lo recibirán ${people(pending)} confirmados.`;
  if (status === "SENT") return `Entregado a ${people(delivered)}.`;
  return `Entregado a ${people(delivered)}; faltan ${pending}.`;
}
