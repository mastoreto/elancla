import { describe, expect, it } from 'bun:test';
import type { PublicAnnouncement } from '@ancla/content';
import { pickEventShortcut } from './pickEventShortcut';

const button = { label: 'Ver', href: '/navidad' };
const announcement = (
  overrides: Partial<PublicAnnouncement>
): PublicAnnouncement => ({
  id: '00000000-0000-4000-8000-000000000001',
  title: 'Aviso',
  body: '',
  endsAt: '2026-12-31T00:00:00.000Z',
  ...overrides,
});

describe('pickEventShortcut', () => {
  it('takes the first event announcement with a button', () => {
    const shortcut = pickEventShortcut([
      announcement({ button }),
      announcement({ theme: 'christmas' }),
      announcement({ theme: 'challenge', button }),
      announcement({ theme: 'christmas', button }),
    ]);
    expect(shortcut).toEqual({ theme: 'challenge', button });
  });

  it('has no shortcut without event announcements', () => {
    expect(
      pickEventShortcut([announcement({ theme: 'classic', button })])
    ).toBeNull();
    expect(pickEventShortcut([])).toBeNull();
  });
});
