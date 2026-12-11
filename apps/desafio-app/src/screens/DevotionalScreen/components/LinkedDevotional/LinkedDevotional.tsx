import type { PublicLinkedDevotionalDto } from '@ancla/contracts';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { challengeColors, radii } from '../../../../theme';
import { interpolate } from '../../../../utils/interpolate';

interface LinkedDevotionalProps {
  linked: PublicLinkedDevotionalDto;
  messages: {
    aboutArticle: string;
    articleQuiz: string;
    day: string;
  };
}

const linkedDevotionalStyles = StyleSheet.create({
  container: {
    gap: 4,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: challengeColors.sky,
    padding: 18,
  },
  pressed: { opacity: 0.8 },
  label: {
    color: challengeColors.bark,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: { color: challengeColors.ink, fontSize: 18, fontWeight: '700' },
});

/** The quiz paired with an article, or the article a quiz is about. */
export function LinkedDevotional({
  linked,
  messages,
}: LinkedDevotionalProps): React.JSX.Element {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/dia/${linked.slug}`)}
      style={({ pressed }) => [
        linkedDevotionalStyles.container,
        pressed && linkedDevotionalStyles.pressed,
      ]}
    >
      <Text style={linkedDevotionalStyles.label}>
        {linked.kind === 'article'
          ? messages.aboutArticle
          : messages.articleQuiz}
      </Text>
      <Text style={linkedDevotionalStyles.title}>
        {interpolate(messages.day, { day: linked.day })}: {linked.title} →
      </Text>
    </Pressable>
  );
}
