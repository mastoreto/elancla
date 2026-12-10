import type { Page } from "@playwright/test";
import { E2E_USERS, expect, login, test } from "./support";

const PEOPLE_ROUTE = "/el-ancla/website/people";
const BLOG_ROUTE = "/el-ancla/blog";
const TEST_TIMEOUT_MS = 90_000;

/** Every name carries the run id, so reruns never collide with earlier people. */
const RUN_ID = Date.now().toString(36);
const TEACHER_NAME = `Maestra e2e ${RUN_ID}`;
const QUICK_AUTHOR_NAME = `Autor sin cargo e2e ${RUN_ID}`;

function roleSwitch(page: Page, section: string, name: string) {
  return page.getByTestId(`${section}-section`).getByRole("switch", { name });
}

async function openPerson(page: Page, name: string): Promise<void> {
  await page.goto(PEOPLE_ROUTE);
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.locator("#person-name")).toHaveValue(name);
}

/** Editing stays on the person's page and confirms with a toast. */
async function saveEdit(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText("Persona actualizada")).toBeVisible();
}

async function openNewPostDetails(page: Page): Promise<void> {
  await page.goto(BLOG_ROUTE);
  await page.getByTestId("new-post-button").click();
  await expect(page).toHaveURL(new RegExp(`${BLOG_ROUTE}/[0-9a-f-]{36}$`));
  await page.getByRole("tab", { name: "Detalles" }).click();
}

test.describe.configure({ mode: "serial", timeout: TEST_TIMEOUT_MS });

test("a team member is made a blog author without a title and can be picked in a post", async ({
  page,
}) => {
  await login(page, E2E_USERS.admin);

  await page.goto(`${PEOPLE_ROUTE}/new`);
  await page.locator("#person-name").fill(TEACHER_NAME);
  await roleSwitch(page, "person-team", "Forma parte del equipo").click();
  await page.locator("#person-team-title-es").fill("Maestra");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${PEOPLE_ROUTE}$`));

  // Editing the existing person: the blog author role is switched on with no title.
  await openPerson(page, TEACHER_NAME);
  const blogAuthor = roleSwitch(page, "person-blog-author", "Firma artículos del blog");
  await expect(blogAuthor).not.toBeChecked();
  await blogAuthor.click();
  await saveEdit(page);

  await openPerson(page, TEACHER_NAME);
  await expect(roleSwitch(page, "person-blog-author", "Firma artículos del blog")).toBeChecked();
  await expect(roleSwitch(page, "person-team", "Forma parte del equipo")).toBeChecked();
  const visible = roleSwitch(page, "person-blog-author", "Mostrar en el sitio web");
  await expect(visible).toBeEnabled();

  // Turning the visibility off sticks.
  await visible.click();
  await saveEdit(page);
  await openPerson(page, TEACHER_NAME);
  await expect(roleSwitch(page, "person-blog-author", "Mostrar en el sitio web")).not.toBeChecked();

  await openNewPostDetails(page);
  await page.locator("#post-author").click();
  await page.getByRole("option", { name: TEACHER_NAME }).click();
  await expect(page.locator("#post-author")).toContainText(TEACHER_NAME);
});

test("a new author from the post needs only a name", async ({ page }) => {
  await login(page, E2E_USERS.admin);
  await openNewPostDetails(page);

  await page.getByRole("button", { name: "Nuevo autor" }).click();
  await page.locator("#new-author-name").fill(QUICK_AUTHOR_NAME);
  const create = page.getByRole("button", { name: "Crear autor" });
  await expect(create).toBeEnabled();
  await create.click();
  await expect(page.getByText("Autor creado")).toBeVisible();
  await expect(page.locator("#post-author")).toContainText(QUICK_AUTHOR_NAME);
});
