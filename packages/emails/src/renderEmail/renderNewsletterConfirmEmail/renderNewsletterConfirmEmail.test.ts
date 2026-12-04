import { describe, expect, test } from "bun:test";
import { renderNewsletterConfirmEmail } from "./renderNewsletterConfirmEmail";

const base = {
  locale: "es",
  churchName: "Iglesia El Ancla",
  recipientEmail: "ana@example.test",
  confirmUrl: "https://elancla.example/newsletter/confirmar?token=abc",
  expiresInDays: 7,
};

describe("renderNewsletterConfirmEmail", () => {
  test("carries the confirm link and tells the person they can ignore it", async () => {
    const email = await renderNewsletterConfirmEmail(base);
    expect(email.subject).toBe("Confirma tu suscripción a Iglesia El Ancla");
    expect(email.html).toContain(base.confirmUrl);
    expect(email.text).toContain(base.confirmUrl);
    expect(email.text).toContain("puedes ignorar este correo");
    expect(email.text).toContain("7 días");
  });

  test("plain text snapshot", async () => {
    expect((await renderNewsletterConfirmEmail(base)).text).toMatchSnapshot();
  });

  test("speaks the language of the subscriber", async () => {
    const english = await renderNewsletterConfirmEmail({
      ...base,
      locale: "en",
    });
    expect(english.subject).toBe(
      "Confirm your subscription to Iglesia El Ancla",
    );
    expect(english.html).toContain('lang="en"');
    const portuguese = await renderNewsletterConfirmEmail({
      ...base,
      locale: "pt",
    });
    expect(portuguese.text).toContain("Confirmar minha inscrição");
  });

  test("a language the emails do not speak falls back to Spanish", async () => {
    const email = await renderNewsletterConfirmEmail({ ...base, locale: "fr" });
    expect(email.subject).toStartWith("Confirma tu suscripción");
  });
});
