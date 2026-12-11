import type { Locale } from '../utils/pickLocale';
import en from './en/teaser.json';
import es from './es/teaser.json';
import pt from './pt/teaser.json';

export type TeaserMessages = typeof es;

export const teaserMessages = { es, en, pt } satisfies Record<
  Locale,
  TeaserMessages
>;
