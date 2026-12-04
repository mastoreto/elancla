import { describe, expect, test } from "bun:test";
import { getApiEnv } from "../../env";
import { createSmtpMailer } from "./createSmtpMailer";

const MAILPIT_API = "http://localhost:8025/api/v1";

async function newestHeadersTo(
  email: string,
): Promise<Record<string, string[]>> {
  const query = encodeURIComponent(`to:${email}`);
  const found = (await (
    await fetch(`${MAILPIT_API}/search?query=${query}`)
  ).json()) as { messages: { ID: string }[] };
  const [newest] = found.messages;
  if (!newest) throw new Error("The message did not reach Mailpit");
  return (await (
    await fetch(`${MAILPIT_API}/message/${newest.ID}/headers`)
  ).json()) as Record<string, string[]>;
}

describe("createSmtpMailer", () => {
  test("sends the extra headers it is given", async () => {
    const { SMTP_URL, MAIL_FROM } = getApiEnv();
    const to = `headers-${crypto.randomUUID()}@example.test`;
    const unsubscribe =
      "<https://example.test/api/newsletter/unsubscribe?token=x>";
    await createSmtpMailer({ smtpUrl: SMTP_URL, from: MAIL_FROM }).send({
      to,
      subject: "Headers",
      html: "<p>Hi</p>",
      text: "Hi",
      headers: {
        "List-Unsubscribe": unsubscribe,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    });
    const headers = await newestHeadersTo(to);
    expect(headers["List-Unsubscribe"]).toEqual([unsubscribe]);
    expect(headers["List-Unsubscribe-Post"]).toEqual([
      "List-Unsubscribe=One-Click",
    ]);
  });
});
