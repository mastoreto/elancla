import {
  type BibleVersion,
  DEFAULT_BIBLE_VERSION,
  isBibleVersion,
} from '@ancla/content/bibleBooks';
import { usePreference } from '../usePreference';

/** The chosen Bible version (NBLA until the person picks another), kept on the phone. */
export function useBibleVersion(): {
  version: BibleVersion;
  setVersion: (version: BibleVersion) => void;
} {
  const [version, setVersion] = usePreference(
    'bible-version',
    DEFAULT_BIBLE_VERSION,
    isBibleVersion
  );
  return { version, setVersion };
}
