import { E2E_USERS, expect, login, test } from "./support";

const BLOG_ROUTE = "/el-ancla/blog";
const TAXONOMY_ROUTE = `${BLOG_ROUTE}/taxonomy`;

test("a subpage shows where it hangs from and goes back to its section", async ({ page }) => {
  await login(page, E2E_USERS.admin);

  await page.goto(BLOG_ROUTE);
  await expect(page.getByTestId("route-breadcrumbs")).toHaveCount(0);
  await expect(page.getByTestId("route-back")).toHaveCount(0);

  await page.goto(TAXONOMY_ROUTE);
  const trail = page.getByTestId("route-breadcrumbs");
  await expect(trail).toContainText("Blog");
  await expect(trail).toContainText("Categorías y series");

  await page.getByTestId("route-back").click();
  await expect(page).toHaveURL(new RegExp(`${BLOG_ROUTE}$`));

  await page.goto(TAXONOMY_ROUTE);
  await trail.getByRole("link", { name: "Blog" }).click();
  await expect(page).toHaveURL(new RegExp(`${BLOG_ROUTE}$`));
});
