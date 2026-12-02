import type { Page } from "@playwright/test";
import { clientAddressHeaders, E2E_USERS, expect, login, test } from "./support";

const SUMMARY_PATH = "/el-ancla/resume";
const CUSTOM_ROLE_NAME = "E2E Reviewer";

const movements = (page: Page) => page.getByRole("heading", { name: "Movimientos recientes" });

async function setBlogCard(page: Page, roleId: string, checked: boolean): Promise<void> {
  await page.goto(`/el-ancla/settings/roles/${roleId}/edit`);
  await page.getByRole("checkbox", { name: /^Blog/ }).setChecked(checked);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByText("Rol actualizado")).toBeVisible();
}

test.describe("summary by role", () => {
  test("an account without a role sees no church money", async ({ page }) => {
    await login(page, E2E_USERS.noRole);
    await page.goto(SUMMARY_PATH);

    await expect(page.getByText("Tu rol todavía no tiene tarjetas")).toBeVisible();
    await expect(movements(page)).toHaveCount(0);
  });

  test("a leader sees their own requests and no church money", async ({ page }) => {
    await login(page, E2E_USERS.leader);
    await page.goto(SUMMARY_PATH);

    await expect(page.getByTestId("summary-my-requests-card")).toBeVisible();
    await expect(movements(page)).toHaveCount(0);
  });

  test("a treasurer sees the movements", async ({ page }) => {
    await login(page, E2E_USERS.treasurer);
    await page.goto(SUMMARY_PATH);

    await expect(movements(page)).toBeVisible();
  });

  test("a card ticked on a role shows up for whoever holds it", async ({ browser }) => {
    const admin = await (
      await browser.newContext({ extraHTTPHeaders: clientAddressHeaders() })
    ).newPage();
    const member = await (
      await browser.newContext({ extraHTTPHeaders: clientAddressHeaders() })
    ).newPage();
    await login(admin, E2E_USERS.admin);
    await login(member, E2E_USERS.reviewer);
    const roles = (await (await admin.request.get("/api/roles")).json()) as {
      id: string;
      name: string;
    }[];
    const roleId = roles.find((role) => role.name === CUSTOM_ROLE_NAME)?.id;
    if (!roleId) throw new Error("The e2e custom role is not seeded");

    await setBlogCard(admin, roleId, false);
    await member.goto(SUMMARY_PATH);
    await expect(member.getByTestId("summary-blog-card")).toHaveCount(0);

    await setBlogCard(admin, roleId, true);
    await member.reload();
    await expect(member.getByTestId("summary-blog-card")).toBeVisible();

    await setBlogCard(admin, roleId, false);
  });
});
