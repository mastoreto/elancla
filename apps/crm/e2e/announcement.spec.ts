import type { Browser, BrowserContext, Page } from "@playwright/test";
import {
  clientAddressHeaders,
  E2E_USERS,
  expect,
  getPublic,
  login,
  pickDate,
  test,
  WEB_URL,
} from "./support";

const ANNOUNCEMENTS_ROUTE = "/el-ancla/announcements";
const SETTINGS_URL = "/el-ancla/settings?tab=editorial";
const ANNOUNCEMENTS_CARD_TITLE = "Avisos";
const E2E_EDITOR_NAME = "E2E Editor";
const BUTTON_LABEL = "Ver horarios";
const BUTTON_LINK = "/visitanos";
/** The seed already has "Culto de Navidad" current with priority 60: this one must go first. */
const HIGH_PRIORITY = "90";
const HIGHER_PRIORITY = "95";
const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const HTTP_OK = 200;
const PUBLIC_POLL_TIMEOUT_MS = 20_000;
const WEB_VISIBLE_TIMEOUT_MS = 20_000;
const TEST_TIMEOUT_MS = 120_000;
/** The web decides on page load; this is how long a modal that should not open is given to prove it. */
const NO_MODAL_SETTLE_MS = 1500;
/** The time zone of the seeded organization: the editor writes dates on its wall clock. */
const ORGANIZATION_TIME_ZONE = "America/Montevideo";
const DISMISSED_KEY = "ancla:announcements:dismissed";

/** Every title carries the run id, so reruns never collide with earlier announcements. */
const RUN_ID = Date.now().toString(36);
const TITLE = `Aviso e2e ${RUN_ID}`;
const BODY = `Texto del aviso ${RUN_ID}`;
const FUTURE_TITLE = `Aviso futuro e2e ${RUN_ID}`;

/** What the tests hand to each other: the editors of the announcements this run created. */
const created = { current: "", future: "", currentId: "" };

/** A `datetime-local` value: the wall clock of the organization's zone at `offsetMs` from now. */
function organizationLocal(offsetMs: number): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: ORGANIZATION_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(Date.now() + offsetMs))
    .replace(" ", "T");
}

interface AnnouncementDraft {
  title: string;
  startsAt: string;
  endsAt: string;
  priority: string;
}

/** Creates the announcement from the list (title only) and completes it in the editor. */
async function createAnnouncementDraft(page: Page, draft: AnnouncementDraft): Promise<string> {
  await page.goto(ANNOUNCEMENTS_ROUTE);
  await page.getByTestId("announcement-new").click();
  await page.getByTestId("announcement-new-title").fill(draft.title);
  await page.getByTestId("announcement-create").click();
  await expect(page).toHaveURL(new RegExp(`${ANNOUNCEMENTS_ROUTE}/[0-9a-f-]{36}$`));
  const editorUrl = page.url();

  // The editor opens with the title that was typed.
  await expect(page.locator("#announcement-title-es")).toHaveValue(draft.title);
  await page.locator("#announcement-body-es").fill(BODY);
  await page.locator("#announcement-button-label-es").fill(BUTTON_LABEL);
  await page.locator("#announcement-link-url").fill(BUTTON_LINK);
  await pickDate(page, page.locator("#announcement-starts-at"), draft.startsAt);
  await pickDate(page, page.locator("#announcement-ends-at"), draft.endsAt);
  await page.locator("#announcement-priority").fill(draft.priority);

  await expect(page.getByTestId("announcement-preview")).toContainText(draft.title);
  await page.getByTestId("announcement-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();
  return editorUrl;
}

async function setMandatoryReviewOfEditor(page: Page, required: boolean): Promise<void> {
  await page.goto(SETTINGS_URL);
  const card = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: ANNOUNCEMENTS_CARD_TITLE, exact: true }) });
  await card
    .getByRole("group", { name: "Personas con revisión obligatoria", exact: true })
    .getByLabel(E2E_EDITOR_NAME)
    .setChecked(required);
  await card.getByRole("button", { name: `Guardar ${ANNOUNCEMENTS_CARD_TITLE}` }).click();
  await expect(page.getByText("Revisión editorial guardada")).toBeVisible();
}

/** The titles the public API serves now, in the order it serves them. */
async function publicTitles(page: Page): Promise<string[]> {
  const response = await getPublic(page.request, "/announcements?locale=es");
  expect(response.status()).toBe(HTTP_OK);
  const { announcements } = (await response.json()) as { announcements: { title: string }[] };
  return announcements.map((announcement) => announcement.title);
}

async function pauseFromEditor(page: Page, editorUrl: string): Promise<void> {
  await page.goto(editorUrl);
  await page.getByRole("button", { name: "Pausar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Pausar" }).click();
  await expect(page.getByText("Contenido pausado")).toBeVisible();
}

async function waitForLoader(page: Page): Promise<void> {
  await page.waitForFunction(
    () =>
      !document.documentElement.classList.contains("site-loader-pending") &&
      !document.documentElement.classList.contains("site-loader-lock"),
  );
}

type StorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;

/** A visitor with nothing stored (a new context has no storage of the other tests), or one that came back. */
function newVisitor(browser: Browser, storageState?: StorageState): Promise<BrowserContext> {
  return browser.newContext({
    extraHTTPHeaders: clientAddressHeaders(),
    ...(storageState ? { storageState } : {}),
  });
}

test.describe.configure({ mode: "serial", timeout: TEST_TIMEOUT_MS });

// Whatever happens, leave the shared test database as found: nothing current, the review settings
// of the editor back to normal. Pausing a paused announcement is skipped, so it is safe to repeat.
test.afterAll(async ({ browser }) => {
  const context = await newVisitor(browser);
  const page = await context.newPage();
  await login(page, E2E_USERS.admin);
  for (const editorUrl of [created.current, created.future]) {
    if (!editorUrl) continue;
    await page.goto(editorUrl);
    const pause = page.getByRole("button", { name: "Pausar", exact: true });
    if (await pause.isVisible()) {
      await pause.click();
      await page.getByRole("dialog").getByRole("button", { name: "Pausar" }).click();
      await expect(page.getByText("Contenido pausado")).toBeVisible();
    }
  }
  await setMandatoryReviewOfEditor(page, false);
  await context.close();
});

test("an editor under mandatory review creates an announcement and sends it to review: the public API does not return it", async ({
  browser,
  page,
}) => {
  await login(page, E2E_USERS.admin);
  await setMandatoryReviewOfEditor(page, true);

  const editorContext = await newVisitor(browser);
  const editor = await editorContext.newPage();
  await login(editor, E2E_USERS.editor);
  created.current = await createAnnouncementDraft(editor, {
    title: TITLE,
    startsAt: organizationLocal(-HOUR_MS),
    endsAt: organizationLocal(2 * DAY_MS),
    priority: HIGH_PRIORITY,
  });
  created.currentId = created.current.split("/").pop() ?? "";

  // Under mandatory review there is no "Publicar": only the way to review.
  await expect(editor.getByRole("button", { name: "Publicar" })).toHaveCount(0);
  await editor.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(editor.getByText("Enviado a revisión")).toBeVisible();
  await editorContext.close();

  // In review is not live: the site does not know it yet.
  expect(await publicTitles(page)).not.toContain(TITLE);
});

test("the admin approves it: it is first in the public API, the modal opens on the web and once closed it does not come back", async ({
  browser,
  page,
}) => {
  await login(page, E2E_USERS.admin);
  await page.goto(created.current);
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByText("Contenido aprobado y publicado")).toBeVisible();

  await expect
    .poll(async () => (await publicTitles(page))[0], { timeout: PUBLIC_POLL_TIMEOUT_MS })
    .toBe(TITLE);

  // The list says it is current, with the period on the organization's clock.
  await page.goto(ANNOUNCEMENTS_ROUTE);
  const row = page.getByTestId("announcement-row").filter({ hasText: TITLE });
  await expect(row).toContainText("Vigente");
  await expect(row).toContainText(HIGH_PRIORITY);

  // A first-time visitor gets the modal with the text and the button.
  const visitorContext = await newVisitor(browser);
  const visitor = await visitorContext.newPage();
  await visitor.goto(WEB_URL);
  const dialog = visitor.locator(`dialog[data-announcement-id="${created.currentId}"]`);
  await expect(dialog).toBeVisible({ timeout: WEB_VISIBLE_TIMEOUT_MS });
  await expect(dialog.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(dialog).toContainText(BODY);
  await expect(dialog.getByRole("link", { name: BUTTON_LABEL })).toHaveAttribute(
    "href",
    new RegExp(`${BUTTON_LINK}$`),
  );

  // Closing remembers it in the browser: neither a reload nor a later visit shows it again.
  await dialog.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(dialog).toBeHidden();
  await visitor.reload();
  await waitForLoader(visitor);
  await visitor.waitForTimeout(NO_MODAL_SETTLE_MS);
  await expect(dialog).toBeHidden();

  const stored = await visitor.context().storageState();
  expect(JSON.stringify(stored)).toContain(DISMISSED_KEY);
  await visitorContext.close();

  // A new visit (no session flag) of the same browser: only the closed list keeps it away.
  const returningContext = await newVisitor(browser, stored);
  const returning = await returningContext.newPage();
  await returning.goto(WEB_URL);
  const closed = returning.locator(`dialog[data-announcement-id="${created.currentId}"]`);
  await expect(closed).toBeAttached();
  await waitForLoader(returning);
  await returning.waitForTimeout(NO_MODAL_SETTLE_MS);
  // The next pending announcement (the seeded one) may open, but never the one that was closed.
  await expect(closed).toBeHidden();
  await returningContext.close();
});

test("an announcement that starts in the future is published but not public, and the list says it is scheduled", async ({
  browser,
  page,
}) => {
  await login(page, E2E_USERS.admin);
  created.future = await createAnnouncementDraft(page, {
    title: FUTURE_TITLE,
    startsAt: organizationLocal(3 * DAY_MS),
    endsAt: organizationLocal(5 * DAY_MS),
    priority: HIGHER_PRIORITY,
  });
  // The admin needs no review: publishing goes straight through.
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByText("Contenido publicado")).toBeVisible();

  await page.goto(ANNOUNCEMENTS_ROUTE);
  await expect(
    page.getByTestId("announcement-row").filter({ hasText: FUTURE_TITLE }),
  ).toContainText("Programado");

  // Its priority is higher, but it has not started: the public API and the modal skip it.
  const titles = await publicTitles(page);
  expect(titles).not.toContain(FUTURE_TITLE);
  expect(titles[0]).toBe(TITLE);

  const visitorContext = await newVisitor(browser);
  const visitor = await visitorContext.newPage();
  await visitor.goto(WEB_URL);
  await expect(visitor.locator(`dialog[data-announcement-id="${created.currentId}"]`)).toBeVisible({
    timeout: WEB_VISIBLE_TIMEOUT_MS,
  });
  await expect(visitor.getByText(FUTURE_TITLE)).toHaveCount(0);
  await visitorContext.close();
});

test("pausing the announcements takes them off the public API", async ({ page }) => {
  await login(page, E2E_USERS.admin);
  await pauseFromEditor(page, created.current);
  await pauseFromEditor(page, created.future);

  await expect
    .poll(async () => (await publicTitles(page)).includes(TITLE), {
      timeout: PUBLIC_POLL_TIMEOUT_MS,
    })
    .toBe(false);

  await page.goto(ANNOUNCEMENTS_ROUTE);
  await expect(page.getByTestId("announcement-row").filter({ hasText: TITLE })).toContainText(
    "Pausado",
  );

  // Leave the review settings as found.
  await setMandatoryReviewOfEditor(page, false);
});
