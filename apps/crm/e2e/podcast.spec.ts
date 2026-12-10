import type { Page } from "@playwright/test";
import {
  clientAddressHeaders,
  E2E_USERS,
  expect,
  getPublic,
  login,
  pickDate,
  RECORDED_YOUTUBE,
  test,
  WEB_URL,
} from "./support";

const PODCASTS_ROUTE = "/el-ancla/podcasts";
const PEOPLE_NEW_ROUTE = "/el-ancla/website/people/new";
const SETTINGS_URL = "/el-ancla/settings?tab=editorial";
const HTTP_OK = 200;
const HTTP_NOT_FOUND = 404;
const PUBLIC_POLL_TIMEOUT_MS = 20_000;
const TEST_TIMEOUT_MS = 120_000;
const E2E_EDITOR_NAME = "E2E Editor";
const PODCASTS_CARD_TITLE = "Podcasts";
const PUBLISHED_ON = "2026-04-12";
const SEASON = 1;
const EPISODE_NUMBER = 3;
const YOUTUBE_WATCH_URL = `https://www.youtube.com/watch?v=${RECORDED_YOUTUBE.olderVideoId}`;

/** Every name, slug and title carries the run id, so reruns never collide with earlier data. */
const RUN_ID = Date.now().toString(36);
const HOST_NAME = `Conductor e2e ${RUN_ID}`;
const SHOW_NAME = `Programa e2e ${RUN_ID}`;
const SHOW_SLUG = `programa-e2e-${RUN_ID}`;
const EPISODE_TITLE = `Episodio e2e ${RUN_ID}`;
const SPOTIFY_URL = `https://open.spotify.com/episode/e2e${RUN_ID}`;

/** The episode the editor creates; the next test picks it up from here. */
const created = { editorUrl: "" };

async function pickOption(page: Page, trigger: string, name: string): Promise<void> {
  await page.locator(trigger).click();
  await page.getByRole("option", { name, exact: true }).click();
}

async function createHost(page: Page): Promise<void> {
  await page.goto(PEOPLE_NEW_ROUTE);
  await page.locator("#person-name").fill(HOST_NAME);
  await page
    .getByTestId("person-podcast-host-section")
    .getByRole("switch", { name: "Conduce podcasts" })
    .click();
  await page.locator("#person-podcast-host-title-es").fill("Conductor");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(/\/website\/people$/);
}

async function createShow(page: Page): Promise<void> {
  await page.goto(PODCASTS_ROUTE);
  await page.getByTestId("show-new").click();
  await page.getByTestId("show-name").fill(SHOW_NAME);
  // The slug follows the name until it is edited by hand.
  await page.getByTestId("show-slug").fill(SHOW_SLUG);
  await page.getByTestId("show-host-option").filter({ hasText: HOST_NAME }).click();
  await page.getByTestId("show-save").click();
  await expect(page).toHaveURL(new RegExp(`${PODCASTS_ROUTE}$`));
  await expect(page.getByTestId("show-row").filter({ hasText: SHOW_NAME })).toBeVisible();
}

async function setMandatoryReviewOfEditor(page: Page, required: boolean): Promise<void> {
  await page.goto(SETTINGS_URL);
  const card = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: PODCASTS_CARD_TITLE, exact: true }) });
  await card
    .getByRole("group", { name: "Personas con revisión obligatoria", exact: true })
    .getByLabel(E2E_EDITOR_NAME)
    .setChecked(required);
  await card.getByRole("button", { name: `Guardar ${PODCASTS_CARD_TITLE}` }).click();
  await expect(page.getByText("Revisión editorial guardada")).toBeVisible();
}

/** The API caches for a moment: poll until the show lists its episode. */
async function waitForPublicShow(page: Page): Promise<void> {
  await expect
    .poll(
      async () => {
        const response = await getPublic(page.request, `/podcasts/${SHOW_SLUG}?locale=es`);
        if (response.status() !== HTTP_OK) return false;
        return JSON.stringify(await response.json()).includes(EPISODE_TITLE);
      },
      { timeout: PUBLIC_POLL_TIMEOUT_MS },
    )
    .toBe(true);
}

test.describe.configure({ mode: "serial", timeout: TEST_TIMEOUT_MS });

test("an invalid or unknown video is refused and the episode list does not change", async ({
  page,
}) => {
  await login(page, E2E_USERS.admin);
  await createHost(page);
  await createShow(page);
  await setMandatoryReviewOfEditor(page, true);

  await page.goto(PODCASTS_ROUTE);
  const rows = page.getByTestId("episode-row");
  const rowsBefore = await rows.count();

  await page.getByTestId("new-episode-button").click();
  const dialog = page.getByTestId("new-episode-dialog");
  await expect(dialog).toBeVisible();
  const input = dialog.getByTestId("episode-video-input");

  // Text that is not a video, and an id the platform does not know.
  for (const invalid of ["esto no es un video", RECORDED_YOUTUBE.missingVideoId]) {
    await input.fill(invalid);
    await dialog.getByTestId("episode-lookup").click();
    await expect(dialog.getByTestId("episode-lookup-error")).toBeVisible();
    await expect(dialog.getByTestId("episode-create")).toBeDisabled();
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(rows).toHaveCount(rowsBefore);
});

test("an editor under mandatory review creates an episode from a video, adds Spotify and sends it to review", async ({
  browser,
}) => {
  const context = await browser.newContext({ extraHTTPHeaders: clientAddressHeaders() });
  const page = await context.newPage();
  await login(page, E2E_USERS.editor);

  await page.goto(PODCASTS_ROUTE);
  await page.getByTestId("new-episode-button").click();
  const dialog = page.getByTestId("new-episode-dialog");
  await expect(dialog).toBeVisible();
  await pickOption(page, "#new-episode-show", SHOW_NAME);
  await dialog.getByTestId("episode-video-input").fill(RECORDED_YOUTUBE.olderVideoId);
  await dialog.getByTestId("episode-lookup").click();
  await expect(dialog.getByTestId("episode-video-preview")).toContainText(
    RECORDED_YOUTUBE.olderVideoTitle,
  );
  await dialog.getByTestId("episode-create").click();

  // The editor opens with what the platform says.
  await expect(page).toHaveURL(new RegExp(`${PODCASTS_ROUTE}/episodes/[0-9a-f-]{36}$`));
  created.editorUrl = page.url();
  await expect(page.locator("#episode-title-es")).toHaveValue(RECORDED_YOUTUBE.olderVideoTitle);

  await page.locator("#episode-title-es").fill(EPISODE_TITLE);
  await page.getByTestId("episode-season").fill(String(SEASON));
  await page.getByTestId("episode-number").fill(String(EPISODE_NUMBER));
  await pickDate(page, page.getByTestId("episode-published-on"), PUBLISHED_ON);
  await page.getByTestId("episode-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  await page.getByTestId("episode-link-spotify").fill(SPOTIFY_URL);
  await page.getByTestId("episode-links-save").click();
  await expect(page.getByText("Enlaces guardados")).toBeVisible();

  // Under mandatory review there is no "Publicar": only the way to review.
  await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.getByText("Enviado a revisión")).toBeVisible();
  await context.close();
});

test("the admin approves the episode and the show page lists it with its YouTube and Spotify links", async ({
  page,
}) => {
  await login(page, E2E_USERS.admin);

  // Nothing is public before the approval.
  const before = await getPublic(page.request, `/podcasts/${SHOW_SLUG}?locale=es`);
  expect(before.status()).toBe(HTTP_NOT_FOUND);

  await page.goto(created.editorUrl);
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByText("Contenido aprobado y publicado")).toBeVisible();
  await waitForPublicShow(page);

  const detail = await getPublic(page.request, `/podcasts/${SHOW_SLUG}?locale=es`);
  expect(detail.status()).toBe(HTTP_OK);
  const apiBody = JSON.stringify(await detail.json());
  expect(apiBody).toContain(HOST_NAME);
  expect(apiBody).toContain(RECORDED_YOUTUBE.olderVideoId);
  expect(apiBody).toContain(SPOTIFY_URL);

  // The web page shows the episode with both platform buttons.
  await expect
    .poll(async () => (await page.request.get(`${WEB_URL}/podcasts/${SHOW_SLUG}`)).status(), {
      timeout: PUBLIC_POLL_TIMEOUT_MS,
    })
    .toBe(HTTP_OK);
  await page.goto(`${WEB_URL}/podcasts/${SHOW_SLUG}`);
  await expect(page.getByRole("heading", { name: EPISODE_TITLE })).toBeVisible();
  await expect(page.locator(`a[href="${SPOTIFY_URL}"]`)).toHaveCount(1);
  await expect(page.locator(`a[href="${YOUTUBE_WATCH_URL}"]`).first()).toBeVisible();

  // Leave the review settings as found.
  await page.goto(SETTINGS_URL);
  await setMandatoryReviewOfEditor(page, false);
});
