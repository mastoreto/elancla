import { describe, expect, test } from 'bun:test';
import { resolveSectionLink } from './resolveSectionLink';

const SITE = 'https://elancla.uy';

describe('resolveSectionLink', () => {
  test('a section of the page the visitor is on glides there', () => {
    expect(resolveSectionLink('/#domingo', `${SITE}/`)).toEqual({
      kind: 'same-page',
      id: 'domingo',
    });
    expect(resolveSectionLink('/en#juntos', `${SITE}/en/`)).toEqual({
      kind: 'same-page',
      id: 'juntos',
    });
  });

  test('a home section from another page goes home first, in the same language', () => {
    expect(resolveSectionLink('/#doctrinas', `${SITE}/blog`)).toEqual({
      kind: 'home',
      id: 'doctrinas',
      path: '/',
    });
    expect(resolveSectionLink('/pt#domingo', `${SITE}/pt/sermones`)).toEqual({
      kind: 'home',
      id: 'domingo',
      path: '/pt',
    });
  });

  test('links without a section, to other sites or to sections of other pages are left alone', () => {
    expect(resolveSectionLink('/blog', `${SITE}/`)).toBeNull();
    expect(resolveSectionLink('/#', `${SITE}/blog`)).toBeNull();
    expect(resolveSectionLink('https://example.com/#x', `${SITE}/`)).toBeNull();
    expect(resolveSectionLink('/sermones#vivo', `${SITE}/blog`)).toBeNull();
  });
});
