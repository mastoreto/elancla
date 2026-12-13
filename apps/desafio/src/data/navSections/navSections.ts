/** The five sections of the challenge, in the order the tab bar shows them (same as the app). */
export const NAV_SECTIONS = [
  { id: 'today', path: '/' },
  { id: 'readings', path: '/lecturas' },
  { id: 'bible', path: '/biblia' },
  { id: 'ranking', path: '/ranking' },
  { id: 'progress', path: '/progreso' },
] as const;

export type NavSection = (typeof NAV_SECTIONS)[number]['id'];
