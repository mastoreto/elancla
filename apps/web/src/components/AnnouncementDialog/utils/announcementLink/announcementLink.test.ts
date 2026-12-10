import { describe, expect, it } from 'bun:test';
import { announcementLink } from './announcementLink';

describe('announcementLink', () => {
  it('has no link without a button', () => {
    expect(announcementLink(undefined, 'es')).toBeNull();
  });

  it('opens an https link in a new tab', () => {
    expect(
      announcementLink({ label: 'Ver', href: 'https://x.org' }, 'es')
    ).toMatchObject({
      target: '_blank',
      rel: 'noopener noreferrer',
    });
  });

  it('localizes an internal route', () => {
    const link = announcementLink({ label: 'Ver', href: '/navidad' }, 'en');
    expect(link).toEqual({ label: 'Ver', href: '/en/navidad' });
  });
});
