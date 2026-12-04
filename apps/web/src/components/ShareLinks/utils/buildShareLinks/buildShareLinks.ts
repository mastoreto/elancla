export interface ShareLinkUrls {
  facebook: string;
  whatsapp: string;
}

const FACEBOOK_SHARER = 'https://www.facebook.com/sharer/sharer.php';
const WHATSAPP_SEND = 'https://wa.me/';

/** Web share links that need no SDK: Facebook takes the page, WhatsApp a message with the link. */
export function buildShareLinks(input: {
  url: string;
  title: string;
}): ShareLinkUrls {
  const facebook = new URL(FACEBOOK_SHARER);
  facebook.searchParams.set('u', input.url);
  const whatsapp = new URL(WHATSAPP_SEND);
  whatsapp.searchParams.set('text', `${input.title} ${input.url}`);
  return { facebook: facebook.toString(), whatsapp: whatsapp.toString() };
}
