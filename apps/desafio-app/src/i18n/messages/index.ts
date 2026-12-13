import type { Locale } from '../utils/pickLocale';
import en from './en/app.json';
import es from './es/app.json';
import pt from './pt/app.json';

export type AppMessages = typeof es;

export const appMessages = { es, en, pt } satisfies Record<Locale, AppMessages>;
