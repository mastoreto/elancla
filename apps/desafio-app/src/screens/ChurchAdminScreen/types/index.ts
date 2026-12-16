import type { AdminContextDto } from '@ancla/contracts';
import type { AppMessages, Locale } from '../../../i18n';

/** What every panel of the admin screen receives. */
export interface PanelProps {
  messages: AppMessages;
  locale: Locale;
  admin: AdminContextDto;
  /** The church chosen in the selector; `undefined` = every church of the administrator. */
  churchId: string | undefined;
  /** Says something short under the tabs (a confirmation or an error). */
  notify: (text: string, isError?: boolean) => void;
}
