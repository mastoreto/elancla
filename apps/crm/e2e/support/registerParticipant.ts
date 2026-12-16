import type { Page } from "@playwright/test";
import { latestMailTo } from "./mailpit";
import { expect } from "./test";

const EMAIL_CODE = /\b(\d{6})\b/;

/** Signs up the visitor who is on `Mi desafío` with the code emailed to them (the optional sign-up). */
export async function registerParticipant(
  page: Page,
  participant: { email: string; name: string },
): Promise<void> {
  await page.getByLabel("Correo").fill(participant.email);
  await page.getByLabel("Tu nombre (opcional)").fill(participant.name);
  await page.getByRole("button", { name: "Enviar código" }).click();
  await expect(
    page.getByText(`Te mandamos un código de 6 dígitos a ${participant.email}`),
  ).toBeVisible();
  const code = (await latestMailTo(participant.email)).match(EMAIL_CODE)?.[1];
  expect(code).toBeDefined();
  // Exact: the page also has the church code field ("Código de la iglesia").
  await page.getByLabel("Código", { exact: true }).fill(code as string);
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByTestId("my-challenge-registered")).toHaveText(
    `Registrado como ${participant.email}.`,
  );
}
