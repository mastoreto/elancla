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
} from "./support";

const SERMONS_ROUTE = "/el-ancla/sermons";
const SERIES_ROUTE = `${SERMONS_ROUTE}/series`;
const PEOPLE_NEW_ROUTE = "/el-ancla/website/people/new";
const SETTINGS_URL = "/el-ancla/settings?tab=editorial";
const HTTP_OK = 200;
const PUBLIC_POLL_TIMEOUT_MS = 15_000;
const TEST_TIMEOUT_MS = 120_000;
const E2E_EDITOR_NAME = "E2E Editor";
const NEW_SERIES_OPTION = "Nueva serie…";
const PASSAGE_BOOK = "Hebreos";
const PASSAGE_BOOK_CODE = "Heb";
const PASSAGE_CHAPTER = 11;
const PREACHED_ON = "2026-03-15";
const PLANNED_COUNT = 6;

/** Every title, slug and name carries the run id, so reruns never collide with earlier data. */
const RUN_ID = Date.now().toString(36);
const PREACHER_NAME = `Predicador e2e ${RUN_ID}`;
const SERIES_TITLE = `Serie e2e ${RUN_ID}`;
const EDITED_SERIES_TITLE = `Serie e2e editada ${RUN_ID}`;
const SERMON_TITLE = `Sermon e2e ${RUN_ID}`;
const SERMON_SLUG = `sermon-e2e-${RUN_ID}`;

/** The sermon the editor creates; the next tests pick it up from here. */
const created = { editorUrl: "", slug: "" };

async function pickOption(page: Page, trigger: string, name: string): Promise<void> {
  await page.locator(trigger).click();
  await page.getByRole("option", { name, exact: true }).click();
}

async function createPreacher(page: Page): Promise<void> {
  await page.goto(PEOPLE_NEW_ROUTE);
  await page.locator("#person-name").fill(PREACHER_NAME);
  await page
    .getByTestId("person-preacher-section")
    .getByRole("switch", { name: "Predica sermones" })
    .click();
  await page.locator("#person-preacher-title-es").fill("Pastor");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(/\/website\/people$/);
}

async function setMandatoryReviewOfEditor(page: Page, required: boolean): Promise<void> {
  await page.goto(SETTINGS_URL);
  const sermonsCard = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Sermones", exact: true }) });
  await sermonsCard
    .getByRole("group", { name: "Personas con revisión obligatoria", exact: true })
    .getByLabel(E2E_EDITOR_NAME)
    .setChecked(required);
  await sermonsCard.getByRole("button", { name: "Guardar Sermones" }).click();
  await expect(page.getByText("Revisión editorial guardada")).toBeVisible();
}

async function openNewSermonDialog(page: Page) {
  await page.goto(SERMONS_ROUTE);
  await page.getByTestId("new-sermon-button").click();
  const dialog = page.getByTestId("new-sermon-dialog");
  await expect(dialog).toBeVisible();
  return dialog;
}

/** The public index lists the sermon once the approval reaches the API (it may cache a moment). */
async function waitForPublicSermon(page: Page, slug: string): Promise<void> {
  await expect
    .poll(
      async () => {
        const response = await getPublic(page.request, "/sermons?locale=es");
        if (response.status() !== HTTP_OK) return false;
        const index = (await response.json()) as { sermons: { slug: string }[] };
        return index.sermons.some((sermon) => sermon.slug === slug);
      },
      { timeout: PUBLIC_POLL_TIMEOUT_MS },
    )
    .toBe(true);
}

test.describe.configure({ mode: "serial", timeout: TEST_TIMEOUT_MS });

test("an invalid or unknown video is refused and the list does not change; the channel's uploads are suggested", async ({
  page,
}) => {
  await login(page, E2E_USERS.admin);
  await createPreacher(page);
  await setMandatoryReviewOfEditor(page, true);

  await page.goto(SERMONS_ROUTE);
  const rows = page.getByTestId("sermon-row");
  const rowsBefore = await rows.count();

  await page.getByTestId("new-sermon-button").click();
  const dialog = page.getByTestId("new-sermon-dialog");
  const input = dialog.getByTestId("sermon-video-input");

  // The recorded channel suggests its public uploads, not the private one.
  const suggestions = dialog.getByTestId("sermon-suggestion");
  await expect(suggestions.filter({ hasText: RECORDED_YOUTUBE.publicVideoTitle })).toBeVisible();
  await expect(suggestions.filter({ hasText: RECORDED_YOUTUBE.secondVideoTitle })).toBeVisible();
  await expect(suggestions.filter({ hasText: RECORDED_YOUTUBE.privateVideoTitle })).toHaveCount(0);

  // Clicking one fills the input and previews the video, but creates nothing.
  await suggestions.filter({ hasText: RECORDED_YOUTUBE.publicVideoTitle }).click();
  await expect(input).toHaveValue(RECORDED_YOUTUBE.publicVideoId);
  await expect(dialog.getByTestId("sermon-video-preview")).toContainText(
    RECORDED_YOUTUBE.publicVideoTitle,
  );

  // Text that is not a video, and an id the platform does not know.
  for (const invalid of ["esto no es un video", RECORDED_YOUTUBE.missingVideoId]) {
    await input.fill(invalid);
    await dialog.getByTestId("sermon-lookup").click();
    await expect(dialog.getByTestId("sermon-lookup-error")).toBeVisible();
    await expect(dialog.getByTestId("sermon-create")).toBeDisabled();
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(rows).toHaveCount(rowsBefore);
});

test("an editor under mandatory review creates a sermon from a video with a new series and sends it to review", async ({
  browser,
}) => {
  const context = await browser.newContext({ extraHTTPHeaders: clientAddressHeaders() });
  const page = await context.newPage();
  await login(page, E2E_USERS.editor);

  const dialog = await openNewSermonDialog(page);
  await dialog
    .getByTestId("sermon-suggestion")
    .filter({ hasText: RECORDED_YOUTUBE.publicVideoTitle })
    .click();
  await expect(dialog.getByTestId("sermon-video-input")).toHaveValue(
    RECORDED_YOUTUBE.publicVideoId,
  );
  await expect(dialog.getByTestId("sermon-video-preview")).toContainText(
    RECORDED_YOUTUBE.publicVideoTitle,
  );
  await expect(dialog.getByTestId("sermon-already-linked")).toHaveCount(0);

  await pickOption(page, "#new-sermon-series", NEW_SERIES_OPTION);
  await dialog.getByTestId("new-sermon-series-title").fill(SERIES_TITLE);
  await dialog.getByTestId("sermon-create").click();

  // The editor opens with what the platform says.
  await expect(page).toHaveURL(new RegExp(`${SERMONS_ROUTE}/[0-9a-f-]{36}$`));
  created.editorUrl = page.url();
  await expect(page.locator("#sermon-title-es")).toHaveValue(RECORDED_YOUTUBE.publicVideoTitle);

  await page.locator("#sermon-title-es").fill(SERMON_TITLE);
  // The slug comes from the platform's title: a run-unique one keeps reruns from colliding.
  created.slug = SERMON_SLUG;
  await page.locator("#sermon-slug-es").fill(SERMON_SLUG);
  await pickOption(page, "#sermon-preacher", PREACHER_NAME);
  await pickDate(page, page.getByTestId("sermon-preached-on"), PREACHED_ON);
  await page.getByTestId("sermon-passage-add").click();
  const passage = page.getByTestId("sermon-passage-row");
  await pickOption(page, "[id$='-book']", PASSAGE_BOOK);
  await passage.getByTestId("sermon-passage-chapter").fill(String(PASSAGE_CHAPTER));

  await page.getByTestId("sermon-save-draft").click();
  await expect(page.getByText("Borrador guardado")).toBeVisible();

  // Under mandatory review there is no "Publicar": only the way to review.
  await expect(page.getByRole("button", { name: "Publicar" })).toHaveCount(0);
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await expect(page.getByText("Enviado a revisión")).toBeVisible();
  await context.close();
});

test("the admin approves the sermon and it is published with its preacher and passage", async ({
  page,
}) => {
  await login(page, E2E_USERS.admin);

  // Nothing is public before the approval.
  const before = await getPublic(page.request, `/sermons/${created.slug}?locale=es`);
  expect(before.status()).toBe(404);

  await page.goto(created.editorUrl);
  await page.getByRole("button", { name: "Aprobar" }).click();
  await expect(page.getByText("Contenido aprobado y publicado")).toBeVisible();
  await waitForPublicSermon(page, created.slug);

  const detail = await getPublic(page.request, `/sermons/${created.slug}?locale=es`);
  expect(detail.status()).toBe(HTTP_OK);
  expect(await detail.json()).toMatchObject({
    title: SERMON_TITLE,
    videoId: RECORDED_YOUTUBE.publicVideoId,
    preachedOn: PREACHED_ON,
    preacher: { name: PREACHER_NAME },
    passages: [expect.objectContaining({ book: PASSAGE_BOOK_CODE, chapter: PASSAGE_CHAPTER })],
  });

  // The video is loaded now: it is no longer suggested, and pasting it again is refused.
  await page.goto(SERMONS_ROUTE);
  await expect(page.getByTestId("sermon-row").filter({ hasText: SERMON_TITLE })).toBeVisible();
  await page.getByTestId("new-sermon-button").click();
  const dialog = page.getByTestId("new-sermon-dialog");
  await expect(
    dialog.getByTestId("sermon-suggestion").filter({ hasText: RECORDED_YOUTUBE.secondVideoTitle }),
  ).toBeVisible();
  await expect(
    dialog.getByTestId("sermon-suggestion").filter({ hasText: RECORDED_YOUTUBE.publicVideoTitle }),
  ).toHaveCount(0);
  await dialog.getByTestId("sermon-video-input").fill(RECORDED_YOUTUBE.publicVideoId);
  await dialog.getByTestId("sermon-lookup").click();
  await expect(dialog.getByTestId("sermon-already-linked")).toBeVisible();
  await expect(dialog.getByTestId("sermon-create")).toBeDisabled();
  await page.keyboard.press("Escape");

  // Leave the review settings as found.
  await setMandatoryReviewOfEditor(page, false);
});

test("the series created along with the sermon is listed and can be edited", async ({ page }) => {
  await login(page, E2E_USERS.admin);
  await page.goto(SERIES_ROUTE);

  const row = page.getByTestId("series-row").filter({ hasText: SERIES_TITLE });
  await expect(row).toBeVisible();
  await row.getByTestId("series-row-link").click();

  await page.getByRole("tab", { name: "Español" }).click();
  await page.locator("#series-title-es").fill(EDITED_SERIES_TITLE);
  await page.getByTestId("series-planned-count").fill(String(PLANNED_COUNT));
  await page.getByTestId("series-save").click();

  await expect(page).toHaveURL(new RegExp(`${SERIES_ROUTE}$`));
  await expect(
    page.getByTestId("series-row").filter({ hasText: EDITED_SERIES_TITLE }),
  ).toBeVisible();
  await expect(page.getByTestId("series-row").filter({ hasText: SERIES_TITLE })).toHaveCount(0);
});
