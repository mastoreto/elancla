import { describe, expect, test } from "bun:test";
import { matchRouteRule } from "@/lib/authz/matchRouteRule";
import { churchToDashboardRouteMap } from "@/lib/church";
import { navigationSections } from "./app-sidebar";

const CHURCH_PREFIX = "/el-ancla/";

describe("sidebar navigation", () => {
  test("every linked section has a route rule, so the proxy can authorize it", () => {
    const urls = navigationSections.flatMap((section) =>
      section.items.flatMap((item) =>
        item.type === "link" ? [item.url] : item.items.flatMap((sub) => (sub.url ? [sub.url] : [])),
      ),
    );
    expect(urls.length).toBeGreaterThan(10);
    for (const url of urls) {
      // A Configuración section carries its tab in the query (`settings?tab=users`).
      const [church] = url.replace(CHURCH_PREFIX, "").split(/[/?]/);
      const internal = churchToDashboardRouteMap[church as keyof typeof churchToDashboardRouteMap];
      expect({ url, rule: matchRouteRule(`/${internal}`) !== undefined }).toEqual({
        url,
        rule: true,
      });
    }
  });

  test("the summer challenge is a group whose Resumen only matches its own page", () => {
    const group = navigationSections
      .flatMap((section) => section.items)
      .find((item) => item.type === "group" && item.id === "challenge");
    if (group?.type !== "group") throw new Error("The challenge group is missing");
    expect(group.items.map((item) => item.title)).toEqual([
      "Resumen",
      "Ediciones",
      "Contenido del día",
      "Respuestas abiertas",
      "Participantes",
      "Iglesias",
      "Ajustes",
    ]);
    expect(group.items.filter((item) => item.exact).map((item) => item.title)).toEqual(["Resumen"]);
  });

  test("Configuración is a group with one link per section, each to its own address", () => {
    const group = navigationSections
      .flatMap((section) => section.items)
      .find((item) => item.type === "group" && item.id === "settings");
    if (group?.type !== "group") throw new Error("The settings group is missing");
    const urls = group.items.map((item) => item.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls).toContain("/el-ancla/settings?tab=users");
    expect(urls).toContain("/el-ancla/settings?tab=account");
    expect(urls).toContain("/el-ancla/settings/audit");
    // The treasury sections are one "Tesorería" item that opens on Cuentas and shows the rest as tabs.
    const treasury = group.items.find((item) => item.title === "Tesorería");
    expect(treasury?.url).toBe("/el-ancla/settings?tab=accounts");
    expect(treasury?.alsoActiveOn).toContain("/el-ancla/settings?tab=legal");
    expect(urls).not.toContain("/el-ancla/settings?tab=funds");
  });
});
