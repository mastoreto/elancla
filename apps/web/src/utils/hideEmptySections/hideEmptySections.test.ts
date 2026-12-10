import { describe, expect, it } from 'bun:test';
import type { SiteConfig } from '@ancla/content';
import { hideEmptySections } from './hideEmptySections';

const site = (podcasts: SiteConfig['sections']['podcasts']) =>
  ({ sections: { podcasts, sermons: 'active' } }) as unknown as SiteConfig;

describe('hideEmptySections', () => {
  it('takes podcasts out of service when no show is public', async () => {
    const result = await hideEmptySections(site('active'), async () => 0);
    expect(result.sections.podcasts).toBe('outOfService');
    expect(result.sections.sermons).toBe('active');
  });

  it('keeps podcasts when there is a public show', async () => {
    const result = await hideEmptySections(site('active'), async () => 2);
    expect(result.sections.podcasts).toBe('active');
  });

  it('treats a failing lookup as no shows', async () => {
    const result = await hideEmptySections(site('active'), () =>
      Promise.reject(new Error('down'))
    );
    expect(result.sections.podcasts).toBe('outOfService');
  });

  it('leaves a section the admin already set alone', async () => {
    let asked = false;
    const result = await hideEmptySections(site('maintenance'), async () => {
      asked = true;
      return 0;
    });
    expect(result.sections.podcasts).toBe('maintenance');
    expect(asked).toBe(false);
  });
});
