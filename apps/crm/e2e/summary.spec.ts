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

test("each person arranges their summary, with locked cards staying put", async ({ page }) => {
  const order = () =>
    page
      .locator('[data-testid^="summary-item-"]:visible')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-testid")));
  const [requests, budgets, actions] = ["my.requests", "my.budgetMovements", "quickActions"].map(
    (id) => `summary-item-${id}`,
  );
  const save = async () => {
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByRole("button", { name: "Organizar" })).toBeVisible();
    await page.reload();
  };
  const reset = async () => {
    await page.getByRole("button", { name: "Organizar" }).click();
    await page.getByRole("button", { name: "Restablecer" }).click();
    await save();
  };

  await login(page, E2E_USERS.leader);
  await page.goto(SUMMARY_PATH);
  await reset();
  const initial = await order();
  expect(initial.slice(-1)).toEqual([actions]);

  // Buttons: the locked first card keeps its place.
  await page.getByRole("button", { name: "Organizar" }).click();
  await page.getByRole("button", { name: "Fijar Mis solicitudes" }).click();
  await page.getByRole("button", { name: "Mover Acciones rápidas antes" }).click();
  await save();
  const moved = await order();
  expect(moved[0]).toBe(requests);
  expect(moved.indexOf(actions as string)).toBeLessThan(moved.indexOf(budgets as string));

  // Dragging the handle onto another card trades their places back.
  await page.getByRole("button", { name: "Organizar" }).click();
  const handle = await page
    .getByRole("button", { name: "Arrastrar Acciones rápidas" })
    .boundingBox();
  const target = await page.getByTestId(budgets as string).boundingBox();
  if (!(handle && target)) throw new Error("The cards are not on screen");
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect.poll(order).toEqual(initial);
  // dnd-kit swallows clicks for a few milliseconds after a drop.
  await page.waitForTimeout(100);
  await save();
  expect(await order()).toEqual(initial);

  await reset();
});

test("the admin sets a role's default order and each person can hide cards", async ({ page }) => {
  await login(page, E2E_USERS.admin);
  const roles = (await (await page.request.get("/api/roles")).json()) as {
    id: string;
    key: string | null;
    summaryWidgets: string[];
    summaryOrder: string[];
  }[];
  const role = roles.find((candidate) => candidate.key === "admin");
  if (!role) throw new Error("The admin role is not seeded");
  const first = page.locator('[data-testid^="summary-item-"]').first();
  const quickActions = page.getByTestId("summary-item-quickActions");
  const organize = page.getByRole("button", { name: "Organizar" });
  const save = async () => {
    await page.getByRole("button", { name: "Guardar" }).click();
    await expect(organize).toBeVisible();
    await page.reload();
  };
  const reset = async () => {
    await organize.click();
    await page.getByRole("button", { name: "Restablecer" }).click();
    await save();
  };

  // Even the admin role, whose grid is fixed, lets its summary be arranged.
  await page.goto(`/el-ancla/settings/roles/${role.id}/edit`);
  const up = page.getByRole("button", { name: "Subir Acciones rápidas" });
  while (await up.isEnabled()) await up.click();
  await page.getByRole("button", { name: "Guardar resumen" }).click();
  await expect(page.getByText("Resumen del rol actualizado")).toBeVisible();

  await page.goto(SUMMARY_PATH);
  await reset();
  await expect(first).toHaveAttribute("data-testid", "summary-item-quickActions");

  await organize.click();
  await page.getByRole("button", { name: "Ocultar Acciones rápidas" }).click();
  await save();
  await expect(quickActions).toHaveCount(0);
  await reset();
  await expect(quickActions).toBeVisible();

  const restored = await page.evaluate(
    async ({ id, summaryWidgets, summaryOrder }) =>
      (
        await fetch(`/api/roles/${id}/summary`, {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ summaryWidgets, summaryOrder }),
        })
      ).status,
    role,
  );
  expect(restored).toBe(200);
});
