import { Redirect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { TalkButton } from '@/components/TalkButton';
import { Text } from '@/components/Text';
import { SessionView, useSessions } from '@/features/journal';
import { PlaceChip } from '@/features/reading-session';
import { goBack } from '@/lib/goBack';
import { startTalking } from '@/lib/stage';
import { space, useTheme } from '@/lib/theme';
import { useIsWide } from '@/lib/useIsWide';

/** One session on a phone. On a wide screen, the journal shows it beside the list */
export default function SessionScreen() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  const { book, open, title, loading } = useSessions(at);

  if (wide) return <Redirect href={{ pathname: '/journal', params: { at: at ?? '' } }} />;
  if (loading) return <Loading>Opening your journal</Loading>;
  if (!book || !open) return <Redirect href="/journal" />;
  return (
    <View role="main" style={[styles.screen, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.header,
          { borderColor: theme.line, paddingTop: insets.top + space.lg },
        ]}
      >
        <View style={styles.row}>
          <IconButton icon="back" label="Back" onPress={goBack} />
          <View style={styles.words}>
            <Text role="heading" size="heading" weight="medium" numberOfLines={1}>
              {title}
            </Text>
            <Text size="small" color={theme.muted} numberOfLines={1}>
              {book.title}
            </Text>
          </View>
        </View>
        <PlaceChip book={book} />
      </View>
      <SessionView book={book} session={open} onTalk={() => startTalking(false)} />
      <View
        style={[
          styles.footer,
          {
            borderColor: theme.line,
            backgroundColor: theme.card,
            paddingBottom: insets.bottom + space.md,
          },
        ]}
      >
        <TalkButton kind="row" onPress={() => startTalking(false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    borderBottomWidth: 2,
    gap: space.md,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  words: { flex: 1, minWidth: 0 },
  footer: { paddingTop: space.md, paddingHorizontal: space.xl, borderTopWidth: 2 },
});
