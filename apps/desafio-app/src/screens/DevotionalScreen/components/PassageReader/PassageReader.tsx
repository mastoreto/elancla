import {
  minReadingSeconds,
  passageVerseCount,
  type SermonPassage,
  toUsfm,
} from '@ancla/contracts';
import { useEffect, useMemo, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { YouVersionConfig } from '../../../../config';
import type { AppMessages } from '../../../../i18n';
import { challengeColors, radii } from '../../../../theme';
import { usePassageContent, usePassageReading } from './hooks';
import type { PassageReadingState } from './types';
import { isScrolledToEnd } from './utils/isScrolledToEnd';

export type { PassageReadingState } from './types';

interface PassageReaderProps {
  passage: SermonPassage;
  config: YouVersionConfig;
  messages: AppMessages;
  /** Reports how far the participant got, so "mark as read" can follow. */
  onStateChange: (state: PassageReadingState) => void;
}

const TEXT_MAX_HEIGHT = 360;
const SCROLL_THROTTLE_MS = 100;

const passageReaderStyles = StyleSheet.create({
  container: {
    gap: 12,
    borderRadius: radii.card,
    backgroundColor: challengeColors.sun,
    padding: 20,
  },
  title: { color: challengeColors.ink, fontSize: 22, fontWeight: '800' },
  loading: { color: challengeColors.bark, fontSize: 15, fontWeight: '700' },
  scroll: { maxHeight: TEXT_MAX_HEIGHT },
  chunk: { color: challengeColors.ink, fontSize: 17, lineHeight: 28 },
  chunkGap: { height: 12 },
  copyright: { color: challengeColors.bark, fontSize: 12, lineHeight: 18 },
});

/**
 * The passage text, shown from YouVersion's REST API with the version's copyright (display only,
 * nothing stored). The SDK for Expo is not used: see D-66.
 */
export function PassageReader({
  passage,
  config,
  messages,
  onStateChange,
}: PassageReaderProps): React.JSX.Element | null {
  const references = useMemo(() => toUsfm(passage), [passage]);
  const minSeconds = useMemo(
    () => minReadingSeconds(passageVerseCount(passage)),
    [passage]
  );
  const content = usePassageContent(config, references);
  const ready = content.status === 'ready';
  const [viewportHeight, setViewportHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [reachedEnd, setReachedEnd] = useState(false);
  const done = usePassageReading(ready, reachedEnd, minSeconds);

  const state: PassageReadingState =
    content.status === 'error'
      ? 'unavailable'
      : !ready
        ? 'loading'
        : done
          ? 'done'
          : 'reading';
  useEffect(() => onStateChange(state), [state, onStateChange]);

  // Text that fits without scrolling is already at its end.
  useEffect(() => {
    if (isScrolledToEnd({ offset: 0, viewportHeight, contentHeight })) {
      setReachedEnd(true);
    }
  }, [viewportHeight, contentHeight]);

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>): void {
    const { contentOffset, layoutMeasurement, contentSize } = event.nativeEvent;
    if (
      isScrolledToEnd({
        offset: contentOffset.y,
        viewportHeight: layoutMeasurement.height,
        contentHeight: contentSize.height,
      })
    ) {
      setReachedEnd(true);
    }
  }

  if (content.status === 'error') return null;
  return (
    <View style={passageReaderStyles.container}>
      <Text accessibilityRole="header" style={passageReaderStyles.title}>
        {messages.passage.title}
      </Text>
      {content.status === 'loading' ? (
        <Text style={passageReaderStyles.loading}>
          {messages.passage.loading}
        </Text>
      ) : (
        <>
          <ScrollView
            nestedScrollEnabled
            onContentSizeChange={(_, height) => setContentHeight(height)}
            onLayout={(event: LayoutChangeEvent) =>
              setViewportHeight(event.nativeEvent.layout.height)
            }
            onScroll={onScroll}
            scrollEventThrottle={SCROLL_THROTTLE_MS}
            style={passageReaderStyles.scroll}
          >
            {content.texts.map((text, index) => (
              <View key={references[index]}>
                {index > 0 ? (
                  <View style={passageReaderStyles.chunkGap} />
                ) : null}
                <Text selectable style={passageReaderStyles.chunk}>
                  {text}
                </Text>
              </View>
            ))}
          </ScrollView>
          <Text style={passageReaderStyles.copyright}>{content.copyright}</Text>
        </>
      )}
    </View>
  );
}
