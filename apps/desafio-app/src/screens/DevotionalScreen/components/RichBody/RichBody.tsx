import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { apiBaseUrl } from '../../../../config';
import { challengeColors, font } from '../../../../theme';
import {
  type InlineSpan,
  parseRichBody,
  type RichBlock,
} from '../../../../utils/parseRichBody';
import { resolveMediaUrl } from '../../../../utils/resolveMediaUrl';

interface RichBodyProps {
  /** The devotional's `body`: a rich text document. */
  doc: unknown;
  watchVideoLabel: string;
  /** The reader's text size, 1 = the design's 17px. */
  scale?: number;
}

const BODY_GUTTER = 48;
const YOUTUBE_WATCH_URL = 'https://www.youtube.com/watch?v=';

const richBodyStyles = StyleSheet.create({
  container: { gap: 20 },
  paragraph: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 17,
    lineHeight: 29,
  },
  heading2: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 21,
    lineHeight: 27,
    marginTop: 12,
  },
  heading3: {
    ...font.extrabold,
    color: challengeColors.ink,
    fontSize: 18,
    lineHeight: 24,
  },
  bold: { ...font.bold },
  italic: { fontStyle: 'italic' },
  link: { color: challengeColors.bark, textDecorationLine: 'underline' },
  listItem: { flexDirection: 'row', gap: 8 },
  marker: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 17,
    lineHeight: 29,
    minWidth: 20,
  },
  listText: { flex: 1 },
  quote: {
    gap: 8,
    borderLeftWidth: 4,
    borderLeftColor: challengeColors.sky,
    paddingLeft: 16,
  },
  rule: { height: 1, backgroundColor: challengeColors.line },
  // A verse quoted in the body: the sky card of the design, bleeding to the screen's gutter.
  verse: {
    gap: 12,
    marginHorizontal: -8,
    borderRadius: 28,
    backgroundColor: challengeColors.skyTint,
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  verseText: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 20,
    lineHeight: 29,
  },
  cite: { ...font.extrabold, color: challengeColors.ink, fontSize: 14 },
  pullquote: {
    ...font.display,
    color: challengeColors.ember,
    fontSize: 26,
    lineHeight: 30,
  },
  figure: { gap: 6 },
  image: { borderRadius: 28 },
  caption: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 14,
    lineHeight: 20,
  },
  // "Para orar" and other notes: the sun card of the design.
  note: {
    gap: 8,
    marginHorizontal: -8,
    borderRadius: 28,
    backgroundColor: challengeColors.sunTint,
    padding: 22,
  },
  noteLabel: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  noteText: {
    ...font.regular,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 26,
  },
  card: {
    gap: 2,
    borderRadius: 20,
    backgroundColor: challengeColors.ink,
    padding: 16,
  },
  cardTitle: { ...font.bold, color: challengeColors.paper, fontSize: 16 },
  cardText: {
    ...font.regular,
    color: challengeColors.paper,
    fontSize: 14,
    opacity: 0.85,
  },
  cardSource: { ...font.bold, color: challengeColors.sky, fontSize: 12 },
  pressed: { opacity: 0.8 },
});

function Spans({
  spans,
  style,
}: {
  spans: InlineSpan[];
  style: object | object[];
}): React.JSX.Element {
  return (
    <Text style={style}>
      {spans.map((span, index) => (
        <Text
          // The spans of a paragraph never reorder: the position is their identity.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          key={index}
          onPress={
            span.href
              ? () => void Linking.openURL(span.href as string)
              : undefined
          }
          style={[
            span.bold && richBodyStyles.bold,
            span.italic && richBodyStyles.italic,
            span.href && richBodyStyles.link,
          ]}
        >
          {span.text}
        </Text>
      ))}
    </Text>
  );
}

const BODY_SIZE = 17;
const BODY_LINE = 29;

function Block({
  block,
  watchVideoLabel,
  scale,
}: {
  block: RichBlock;
  watchVideoLabel: string;
  scale: number;
}): React.JSX.Element | null {
  const { width } = useWindowDimensions();
  const paragraph = [
    richBodyStyles.paragraph,
    { fontSize: BODY_SIZE * scale, lineHeight: BODY_LINE * scale },
  ];
  switch (block.type) {
    case 'paragraph':
      return <Spans spans={block.spans} style={paragraph} />;
    case 'heading':
      return (
        <Spans
          spans={block.spans}
          style={
            block.level === 3
              ? richBodyStyles.heading3
              : richBodyStyles.heading2
          }
        />
      );
    case 'list':
      return (
        <View style={richBodyStyles.container}>
          {block.items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list
            <View key={index} style={richBodyStyles.listItem}>
              <Text style={richBodyStyles.marker}>
                {block.ordered ? `${index + 1}.` : '•'}
              </Text>
              <Spans
                spans={item}
                style={[...paragraph, richBodyStyles.listText]}
              />
            </View>
          ))}
        </View>
      );
    case 'quote':
      return (
        <View style={richBodyStyles.quote}>
          {block.paragraphs.map((spans, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list
            <Spans key={index} spans={spans} style={paragraph} />
          ))}
        </View>
      );
    case 'rule':
      return <View style={richBodyStyles.rule} />;
    case 'verse':
      return (
        <View style={richBodyStyles.verse}>
          <Spans spans={block.spans} style={richBodyStyles.verseText} />
          {block.reference ? (
            <Text style={richBodyStyles.cite}>{block.reference}</Text>
          ) : null}
        </View>
      );
    case 'pullquote':
      return (
        <View>
          <Spans spans={block.spans} style={richBodyStyles.pullquote} />
          {block.cite ? (
            <Text style={richBodyStyles.cite}>{block.cite}</Text>
          ) : null}
        </View>
      );
    case 'figure': {
      const imageWidth = width - BODY_GUTTER;
      return (
        <View style={richBodyStyles.figure}>
          <Image
            accessibilityLabel={block.alt}
            resizeMode="cover"
            source={{ uri: resolveMediaUrl(block.url, apiBaseUrl) }}
            style={[
              richBodyStyles.image,
              {
                width: imageWidth,
                height: (imageWidth * block.height) / block.width,
              },
            ]}
          />
          {block.caption ? (
            <Text style={richBodyStyles.caption}>{block.caption}</Text>
          ) : null}
        </View>
      );
    }
    case 'video':
      return (
        <Pressable
          accessibilityRole="link"
          onPress={() =>
            void Linking.openURL(`${YOUTUBE_WATCH_URL}${block.youtubeId}`)
          }
          style={({ pressed }) => [
            richBodyStyles.card,
            pressed && richBodyStyles.pressed,
          ]}
        >
          <Text style={richBodyStyles.cardTitle}>▶ {block.title}</Text>
          <Text style={richBodyStyles.cardSource}>{watchVideoLabel}</Text>
          {block.caption ? (
            <Text style={richBodyStyles.cardText}>{block.caption}</Text>
          ) : null}
        </Pressable>
      );
    case 'note':
      return (
        <View style={richBodyStyles.note}>
          {block.label ? (
            <Text style={richBodyStyles.noteLabel}>{block.label}</Text>
          ) : null}
          {block.paragraphs.map((spans, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static list
            <Spans key={index} spans={spans} style={richBodyStyles.noteText} />
          ))}
        </View>
      );
    case 'linkCards':
      return (
        <View style={richBodyStyles.container}>
          {block.items.map((item) => (
            <Pressable
              accessibilityRole="link"
              key={item.href}
              onPress={() => void Linking.openURL(item.href)}
              style={({ pressed }) => [
                richBodyStyles.card,
                pressed && richBodyStyles.pressed,
              ]}
            >
              <Text style={richBodyStyles.cardTitle}>{item.title}</Text>
              {item.description ? (
                <Text style={richBodyStyles.cardText}>{item.description}</Text>
              ) : null}
              {item.sourceLabel ? (
                <Text style={richBodyStyles.cardSource}>
                  {item.sourceLabel}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      );
    default:
      return null;
  }
}

/** The devotional's body drawn natively from its rich text document (no WebView). */
export function RichBody({
  doc,
  watchVideoLabel,
  scale = 1,
}: RichBodyProps): React.JSX.Element {
  const blocks = parseRichBody(doc);
  return (
    <View style={richBodyStyles.container}>
      {blocks.map((block, index) => (
        <Block
          block={block}
          // The document is static for the screen: the position identifies a block.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          key={index}
          scale={scale}
          watchVideoLabel={watchVideoLabel}
        />
      ))}
    </View>
  );
}
