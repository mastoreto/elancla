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
import { challengeColors, radii } from '../../../../theme';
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
}

const BODY_GUTTER = 40;
const YOUTUBE_WATCH_URL = 'https://www.youtube.com/watch?v=';

const richBodyStyles = StyleSheet.create({
  container: { gap: 16 },
  paragraph: { color: challengeColors.ink, fontSize: 17, lineHeight: 28 },
  heading2: {
    color: challengeColors.ink,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
    marginTop: 8,
  },
  heading3: {
    color: challengeColors.ink,
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 26,
  },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  link: { color: challengeColors.bark, textDecorationLine: 'underline' },
  listItem: { flexDirection: 'row', gap: 8 },
  marker: {
    color: challengeColors.ink,
    fontSize: 17,
    lineHeight: 28,
    minWidth: 20,
  },
  listText: { flex: 1 },
  quote: {
    gap: 8,
    borderLeftWidth: 4,
    borderLeftColor: challengeColors.sky,
    paddingLeft: 16,
  },
  rule: { height: 1, backgroundColor: challengeColors.bark, opacity: 0.4 },
  verse: {
    gap: 6,
    borderRadius: radii.card,
    backgroundColor: challengeColors.sun,
    padding: 20,
  },
  verseText: {
    color: challengeColors.ink,
    fontSize: 18,
    fontStyle: 'italic',
    lineHeight: 28,
  },
  cite: { color: challengeColors.ink, fontSize: 14, fontWeight: '700' },
  pullquote: {
    color: challengeColors.ember,
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 30,
  },
  figure: { gap: 6 },
  image: { borderRadius: radii.card },
  caption: { color: challengeColors.bark, fontSize: 14, lineHeight: 20 },
  note: {
    gap: 6,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: challengeColors.sky,
    padding: 16,
  },
  noteLabel: {
    color: challengeColors.ink,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  card: {
    gap: 2,
    borderRadius: radii.card,
    backgroundColor: challengeColors.ink,
    padding: 16,
  },
  cardTitle: { color: challengeColors.paper, fontSize: 16, fontWeight: '700' },
  cardText: { color: challengeColors.paper, fontSize: 14, opacity: 0.85 },
  cardSource: { color: challengeColors.sky, fontSize: 12, fontWeight: '700' },
  pressed: { opacity: 0.8 },
});

function Spans({
  spans,
  style,
}: {
  spans: InlineSpan[];
  style: object;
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

function Block({
  block,
  watchVideoLabel,
}: {
  block: RichBlock;
  watchVideoLabel: string;
}): React.JSX.Element | null {
  const { width } = useWindowDimensions();
  switch (block.type) {
    case 'paragraph':
      return <Spans spans={block.spans} style={richBodyStyles.paragraph} />;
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
                style={[richBodyStyles.paragraph, richBodyStyles.listText]}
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
            <Spans key={index} spans={spans} style={richBodyStyles.paragraph} />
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
            <Spans key={index} spans={spans} style={richBodyStyles.paragraph} />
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
}: RichBodyProps): React.JSX.Element {
  const blocks = parseRichBody(doc);
  return (
    <View style={richBodyStyles.container}>
      {blocks.map((block, index) => (
        // The document is static for the screen: the position identifies a block.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above
        <Block block={block} key={index} watchVideoLabel={watchVideoLabel} />
      ))}
    </View>
  );
}
