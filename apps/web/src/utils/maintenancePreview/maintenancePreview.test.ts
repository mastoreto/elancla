import { describe, expect, test } from 'bun:test';
import type { SiteConfig } from '@ancla/content';
import { asPreviewSite, needsPreview } from './maintenancePreview';

const site = (
  status: SiteConfig['status'],
  sections: Partial<SiteConfig['sections']> = {}
): SiteConfig =>
  ({
    status,
    sections: { blog: 'active', sermons: 'active', ...sections },
  }) as unknown as SiteConfig;

describe('needsPreview', () => {
  test('the whole site or one section in maintenance', () => {
    expect(needsPreview(site('maintenance'), null)).toBe(true);
    expect(needsPreview(site('online', { blog: 'maintenance' }), 'blog')).toBe(
      true
    );
    expect(
      needsPreview(site('online', { blog: 'maintenance' }), 'sermons')
    ).toBe(false);
    expect(needsPreview(site('online', { blog: 'outOfService' }), 'blog')).toBe(
      false
    );
    expect(needsPreview(site('closed'), null)).toBe(false);
  });
});

describe('asPreviewSite', () => {
  test('opens maintenance, keeps out of service and closed', () => {
    const preview = asPreviewSite(
      site('maintenance', { blog: 'maintenance', sermons: 'outOfService' })
    );
    expect(preview.status).toBe('online');
    expect(preview.sections.blog).toBe('active');
    expect(preview.sections.sermons).toBe('outOfService');
    expect(asPreviewSite(site('closed')).status).toBe('closed');
  });
});
