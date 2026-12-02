import { E2E_USERS, expect, login, test } from "./support";

test.describe("role preview", () => {
  test("an admin sees the CRM as another role and goes back", async ({ page }) => {
    await login(page, E2E_USERS.admin);
    const settingsLink = page.getByRole("link", { name: "Configuración" });
    const blogLink = page.getByRole("link", { name: "Blog", exact: true });

    await page.getByRole("button", { name: "Ver como" }).click();
    await page.getByRole("menuitemradio", { name: "Editor de contenido" }).click();

    await expect(
      page.getByRole("button", { name: "Viendo como Editor de contenido" }),
    ).toBeVisible();
    await expect(blogLink).toBeVisible();
    await expect(settingsLink).toHaveCount(0);

    await page.goto("/el-ancla/movements");
    await expect(page.getByText("Este rol no ve esta sección")).toBeVisible();

    await page.getByRole("button", { name: "Viendo como Editor de contenido" }).click();
    await page.getByRole("menuitemradio", { name: "Mi vista (administrador)" }).click();

    await expect(settingsLink).toBeVisible();
    await expect(page.getByText("Este rol no ve esta sección")).toHaveCount(0);
  });

  test("someone who is not an admin gets no switcher", async ({ page }) => {
    await login(page, E2E_USERS.treasurer);

    await expect(page.getByRole("button", { name: "Ver como" })).toHaveCount(0);
  });
});
