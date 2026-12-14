import { describe, expect, test } from "bun:test";
import { renderChallengeCodeEmail } from "./renderChallengeCodeEmail";

const input = {
  churchName: "Iglesia El Ancla",
  challengeName: "Desafío de Verano 2027 · Génesis",
  siteUrl: "https://desafio.example/",
  recipientEmail: "maria@example.org",
  code: "482913",
  expiresInMinutes: 10,
};

describe("renderChallengeCodeEmail", () => {
  test("shows the code in the subject, the html and the text", async () => {
    const email = await renderChallengeCodeEmail({ ...input, locale: "es" });
    expect(email.subject).toBe("482913 es tu código del Desafío");
    expect(email.html).toContain("482913");
    expect(email.text).toContain("482913");
  });

  test("an unknown language falls back to Spanish", async () => {
    const email = await renderChallengeCodeEmail({ ...input, locale: "fr" });
    expect(email.subject).toContain("código");
  });

  test("speaks Portuguese", async () => {
    const email = await renderChallengeCodeEmail({ ...input, locale: "pt" });
    expect(email.subject).toBe("482913 é o seu código do Desafio");
  });

  test("draws the challenge wordmark from its site, or as text without one", async () => {
    const withSite = await renderChallengeCodeEmail({ ...input, locale: "es" });
    expect(withSite.html).toContain(
      'src="https://desafio.example/images/email-wordmark.png"',
    );
    const withoutSite = await renderChallengeCodeEmail({
      ...input,
      siteUrl: "",
      locale: "es",
    });
    expect(withoutSite.html).not.toContain("email-wordmark.png");
    expect(withoutSite.html).toContain("desafío de verano");
  });
});
