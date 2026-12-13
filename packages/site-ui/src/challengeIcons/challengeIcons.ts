/*
 * The challenge's icons (D-61), drawn on a 24×24 grid with a round 2px stroke: the exact paths of
 * the app's design, shared by the site and the Android app so both draw the same thing. Circles
 * are written as two arcs so every icon is a single path.
 */

const circle = (cx: number, cy: number, r: number): string =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

export const CHALLENGE_ICONS = {
  // Tab bar
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  readings:
    'M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20M8 7h8M8 11h6',
  bible:
    'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h12M12 6.5v7M9.5 9h5',
  trophy:
    'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  chart: 'M5 20V11M12 20V4M19 20v-6M3 20h18',
  // Achievements and stats
  flame:
    'M12 22c4 0 7-3 7-7 0-5-4-7-5-12-2 3-6 5-6 10-1-1-2-2-2-4-1 2-1 4-1 6 0 4 3 7 7 7z',
  book: 'M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20',
  quiz: `${circle(12, 12, 9)}M9.5 9a2.5 2.5 0 1 1 3 2.4c-.6.2-.9.7-.9 1.3V14M12 17.5v.1`,
  calendarCheck: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8.5 15l2.5 2.5L16 13',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z',
  coin: circle(12, 12, 9),
  coinMark: 'M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4',
  // Actions and navigation
  settings:
    'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  info: `${circle(12, 12, 9)}M12 11v6M12 7.5v.1`,
  search: `${circle(11, 11, 7)}M20 20l-3.5-3.5`,
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M18 15l-6-6-6 6',
  check: 'M5 12l5 5L20 7',
  close: 'M6 6l12 12M18 6 6 18',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4',
  user: `${circle(12, 8, 4)}M4 21a8 8 0 0 1 16 0`,
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  sun: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v6h14v-6',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 8v4l3 2',
} as const;

export type ChallengeIconName = keyof typeof CHALLENGE_ICONS;

/** The burst of the quiz result: rays, a disc and a check, on a 112×112 grid. */
export const QUIZ_RESULT_BADGE = {
  size: 112,
  rays: 'M56 6v12M56 94v12M6 56h12M94 56h12M20.6 20.6l8.5 8.5M82.9 82.9l8.5 8.5M20.6 91.4l8.5-8.5M82.9 29.1l8.5-8.5',
  check: 'M43 57l9 9 18-20',
} as const;
