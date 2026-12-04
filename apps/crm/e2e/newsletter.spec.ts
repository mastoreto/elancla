import type { Page } from "@playwright/test";
import {
  clearMailTo,
  E2E_USERS,
  expect,
  findLink,
  latestMailHeaders,
  latestMailTo,
  login,
  test,
  WEB_URL,
} from "./support";

const WEBSITE_ROUTE = "/el-ancla/website";
const PAGES_ROUTE = "/el-ancla/website/pages";
const NEWSLETTER_ROUTE = "/el-ancla/newsletter";
const PRIVACY_SLUG = "privacidad";
const HTTP_OK = 200;
const WEB_POLL_TIMEOUT_MS = 20_000;
const TEST_TIMEOUT_MS = 180_000;

/** The email carries the run id, so reruns never collide with the subscribers an earlier run left. */
const RUN_ID = Date.now().toString(36);
const SUBSCRIBER_EMAIL = `lector-${RUN_ID}@example.test`;
const SUBJECT = `Carta e2e ${RUN_ID}`;
const BODY = `Cuerpo de la carta ${RUN_ID}`;

/**
 * Publishes the privacy page the newsletter needs; a church that already has it live is left alone.
 * Resolves to the editor URL of the page it published, or `null` when it was already live.
 */
async function ensurePrivacyPageLive(page: Page): Promise<string | null> {
  const status = (await page.request.get(`${WEB_URL}/${PRIVACY_SLUG}`)).status();
  if (status === HTTP_OK) return null;

  await page.goto(PAGES_ROUTE);
  await page.getByTestId("new-page-button").click();
  await expect(page).toHaveURL(new RegExp(`${PAGES_ROUTE}/[0-9a-f-]{36}$`));
  await page.getByTestId("page-title").fill("Política de privacidad");
  await page.getByTestId("page-slug").fill(PRIVACY_SLUG);
  await page.getByTestId("page-body").locator(".ProseMirror").fill("Cómo cuidamos tus datos.");
  await page.getByTestId("page-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Contenido publicado")).toBeVisible();
  return page.url();
}

/**
 * Leaves the shared test database as the API suites expect it: the section off and no live privacy
 * page (they assert that turning the newsletter on without it is refused).
 */
async function restoreNewsletterOff(page: Page, publishedPrivacyUrl: string | null): Promise<void> {
  await setNewsletterSection(page, "Fuera de servicio");
  if (!publishedPrivacyUrl) return;
  await page.goto(publishedPrivacyUrl);
  await page.getByRole("button", { name: "Pausar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pausar" }).click();
  await expect(page.getByText("Contenido pausado")).toBeVisible();
}

/** Sets the public address of the site (the links of the emails use it) with the real field. */
async function setPublicSiteUrl(page: Page): Promise<void> {
  await page.goto(WEBSITE_ROUTE);
  const card = page.locator("section", {
    has: page.getByRole("heading", { name: "Datos generales" }),
  });
  await card.getByLabel("Dirección pública").fill(WEB_URL);
  await card.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Datos generales actualizados")).toBeVisible();
}

/** Picks the status of the newsletter section; the API refuses "Activa" while the privacy page is not live. */
async function setNewsletterSection(
  page: Page,
  label: "Activa" | "Fuera de servicio",
): Promise<void> {
  await page.goto(WEBSITE_ROUTE);
  const card = page.locator("section", {
    has: page.getByRole("heading", { name: "Secciones del sitio" }),
  });
  const select = card.getByRole("combobox", { name: "Newsletter" });
  if (!(await select.innerText()).includes(label)) {
    await select.click();
    await page.getByRole("option", { name: label }).click();
    await card.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Secciones actualizadas")).toBeVisible();
  }
}

/** The card of the blog is the public sign-up form; it only shows while the section is active. */
async function subscribeFromTheWeb(page: Page): Promise<void> {
  // The web caches the settings for a moment: reload until the card shows.
  await expect(async () => {
    await page.goto(`${WEB_URL}/blog`);
    await expect(page.locator("[data-newsletter-form]").first()).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: WEB_POLL_TIMEOUT_MS });

  const form = page.locator("[data-newsletter-form]").first();
  await form.locator('input[name="email"]').fill(SUBSCRIBER_EMAIL);
  await form.locator('input[name="consent"]').check();
  await form.getByRole("button", { name: "Suscribirme" }).click();
  await expect(form.getByText("te enviamos un enlace para confirmar")).toBeVisible();
}

async function confirmFromTheEmail(page: Page): Promise<void> {
  const link = findLink(await latestMailTo(SUBSCRIBER_EMAIL), "newsletter/confirmar");
  await page.goto(link);
  await page.getByRole("button", { name: "Confirmar suscripción" }).click();
  await expect(page.getByText("ya estás suscripto")).toBeVisible();
}

async function createAndSendIssue(page: Page): Promise<void> {
  await page.goto(NEWSLETTER_ROUTE);
  await page.getByTestId("newsletter-new").click();
  await page.getByTestId("issue-subject").fill(SUBJECT);
  await page.getByTestId("issue-body").locator(".ProseMirror").fill(BODY);
  await page.getByTestId("issue-save").click();
  await expect(page).toHaveURL(new RegExp(`${NEWSLETTER_ROUTE}/[0-9a-f-]{36}$`));
  await expect(page.getByTestId("issue-status")).toContainText("Borrador");

  // The preview shows the email the subscriber would get, inside a sandboxed frame.
  await page.getByTestId("issue-preview").click();
  await expect(
    page.frameLocator('[data-testid="issue-preview-frame"]').getByText(BODY),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await clearMailTo(SUBSCRIBER_EMAIL);
  await page.getByTestId("issue-send").click();
  await page.getByTestId("issue-send-confirm").click();
  await expect(page.getByTestId("issue-status")).toContainText("Enviado");
}

async function expectSubscriberStatus(page: Page, status: string): Promise<void> {
  await page.goto(NEWSLETTER_ROUTE);
  await page.getByRole("tab", { name: /Suscriptores/ }).click();
  await page.getByTestId("subscriber-search").fill(SUBSCRIBER_EMAIL);
  await expect(
    page.getByTestId("subscriber-row").filter({ hasText: SUBSCRIBER_EMAIL }),
  ).toContainText(status);
}

async function runFlow(page: Page): Promise<void> {
  await setPublicSiteUrl(page);
  await setNewsletterSection(page, "Activa");

  await subscribeFromTheWeb(page);
  await expectSubscriberStatus(page, "Pendiente");
  await confirmFromTheEmail(page);
  await expectSubscriberStatus(page, "Confirmado");

  await createAndSendIssue(page);

  // The email arrives with the one-click unsubscribe headers and the text of the issue.
  const issueText = await latestMailTo(SUBSCRIBER_EMAIL);
  expect(issueText).toContain(BODY);
  const headers = await latestMailHeaders(SUBSCRIBER_EMAIL);
  expect(headers["List-Unsubscribe"]?.[0]).toContain("/api/newsletter/unsubscribe?token=");
  expect(headers["List-Unsubscribe-Post"]?.[0]).toBe("List-Unsubscribe=One-Click");

  // The link of the footer asks first and only acts on the button.
  await page.goto(findLink(issueText, "newsletter/baja"));
  await page.getByRole("button", { name: "Darme de baja" }).click();
  await expect(page.getByText("Te diste de baja")).toBeVisible();

  await expectSubscriberStatus(page, "Dado de baja");
}

test("a subscriber signs up on the web, confirms, gets the issue and unsubscribes", async ({
  page,
}) => {
  test.setTimeout(TEST_TIMEOUT_MS);
  await login(page, E2E_USERS.admin);

  const publishedPrivacyUrl = await ensurePrivacyPageLive(page);
  try {
    await runFlow(page);
  } finally {
    await restoreNewsletterOff(page, publishedPrivacyUrl);
  }
});
