import { formatPassageIn, getChallenge } from '@ancla/content';
import type { APIRoute } from 'astro';
import { defaultLocale, devotionalPath, getMessages } from 'src/i18n';

/** A plain index for language models: the edition and its published devotionals. */
export const GET: APIRoute = async ({ url, site }) => {
  const origin = (site ?? url).origin;
  const challenge = await getChallenge(defaultLocale);
  const messages = getMessages(defaultLocale);
  const lines = [`# ${messages.title}`, '', `> ${messages.description}`, ''];
  if (challenge.edition) {
    lines.push(`## ${challenge.edition.title} ${challenge.edition.year}`, '');
    for (const devotional of challenge.devotionals) {
      if (!devotional.slug) continue;
      const link = new URL(
        devotionalPath(devotional.slug, defaultLocale),
        origin
      ).toString();
      lines.push(
        `- [${devotional.title}](${link}): ${formatPassageIn(devotional.passage, defaultLocale)}`
      );
    }
  }
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
