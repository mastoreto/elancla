import { describe, expect, test } from 'bun:test';
import { buildShareLinks } from './buildShareLinks';

describe('buildShareLinks', () => {
  const url = 'https://elancla.uy/blog/2026/12/04/la-fe?x=1&y=2';

  test('Facebook gets the page url as one encoded parameter', () => {
    const facebook = new URL(buildShareLinks({ url, title: 'La fe' }).facebook);
    expect(facebook.origin + facebook.pathname).toBe(
      'https://www.facebook.com/sharer/sharer.php'
    );
    expect(facebook.searchParams.get('u')).toBe(url);
  });

  test('WhatsApp gets the title followed by the url, encoded', () => {
    const whatsapp = new URL(
      buildShareLinks({ url, title: 'Fe & esperanza' }).whatsapp
    );
    expect(whatsapp.host).toBe('wa.me');
    expect(whatsapp.searchParams.get('text')).toBe(`Fe & esperanza ${url}`);
  });
});
