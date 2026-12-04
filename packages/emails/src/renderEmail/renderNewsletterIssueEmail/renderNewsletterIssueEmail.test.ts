import { describe, expect, test } from "bun:test";
import {
  type NewsletterIssueInput,
  renderNewsletterIssueEmail,
} from "./renderNewsletterIssueEmail";

const base: NewsletterIssueInput = {
  locale: "es",
  churchName: "Iglesia El Ancla",
  subject: "Novedades de diciembre",
  recipientName: "María",
  body: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Estas son las novedades." }],
    },
  ],
  posts: [
    {
      title: "Una esperanza que ancla",
      excerpt: "Una reflexión para empezar el año.",
      url: "https://elancla.example/blog/2026/12/01/esperanza",
      imageUrl: "https://media.example/portada.webp",
      kicker: "Reflexión",
    },
  ],
  unsubscribeUrl: "https://elancla.example/newsletter/baja?token=u1",
};

describe("renderNewsletterIssueEmail", () => {
  test("greets by name, shows the body, the post cards and the unsubscribe link", async () => {
    const email = await renderNewsletterIssueEmail(base);
    expect(email.subject).toBe("Novedades de diciembre");
    expect(email.text).toContain("Hola, María");
    expect(email.text).toContain("Estas son las novedades.");
    expect(email.text).toContain("Una esperanza que ancla");
    expect(email.text).toContain("Una reflexión para empezar el año.");
    expect(email.text).toContain(base.posts[0]?.url);
    expect(email.text).toContain(base.unsubscribeUrl);
    expect(email.html).toContain("https://media.example/portada.webp");
  });

  test("plain text snapshot", async () => {
    expect((await renderNewsletterIssueEmail(base)).text).toMatchSnapshot();
  });

  test("without a name the greeting is generic and without posts there is no list", async () => {
    const email = await renderNewsletterIssueEmail({
      ...base,
      recipientName: null,
      posts: [],
    });
    expect(email.text).toContain("Hola");
    expect(email.text).not.toContain("Hola, ");
    expect(email.text).not.toContain("PARA LEER");
  });

  test("a test send marks the subject in the language of the reader", async () => {
    expect(
      (await renderNewsletterIssueEmail({ ...base, isTest: true })).subject,
    ).toBe("[Prueba] Novedades de diciembre");
    expect(
      (
        await renderNewsletterIssueEmail({
          ...base,
          locale: "en",
          isTest: true,
        })
      ).subject,
    ).toBe("[Test] Novedades de diciembre");
  });

  test("renders in English and Portuguese", async () => {
    const english = await renderNewsletterIssueEmail({ ...base, locale: "en" });
    expect(english.text).toContain("Hello, María");
    expect(english.text).toContain("Unsubscribe");
    const portuguese = await renderNewsletterIssueEmail({
      ...base,
      locale: "pt",
    });
    expect(portuguese.text).toContain("Olá, María");
    expect(portuguese.text).toContain("Cancelar a inscrição");
  });
});
