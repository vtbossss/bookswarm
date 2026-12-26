import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { SessionList, sessionKey, SessionView, useSessions } from '@/features/journal';
import { BookShelf, PlaceChip } from '@/features/reading-session';
import { openRecap, startTalking } from '@/lib/stage';
import { radius, space, useTheme } from '@/lib/theme';
import { useIsWide } from '@/lib/useIsWide';

const addBook = () => router.push('/add-book');

export default function Journal() {
  const { at } = useLocalSearchParams<{ at?: string }>();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  const { book, books, sessions, open, title, loading, failed, retry } = useSessions(at);

  if (loading) return <Loading>Opening your journal</Loading>;
  if (failed) {
    return (
      <Screen title="Journal">
        <Notice action={{ label: 'Try again', onPress: retry }}>
          Your journal did not open. It is still safe.
        </Notice>
      </Screen>
    );
  }
  if (!book) {
    return (
      <Screen title="Journal">
        <Notice action={{ label: 'Add a book', onPress: addBook }}>
          Your books live here. Add the one you are reading now.
        </Notice>
      </Screen>
    );
  }

  const empty = (
    <Notice action={{ label: 'Talk', onPress: () => startTalking(wide) }}>
      Nothing here yet. Read a little, then say what stuck with you.
    </Notice>
  );
  const list = (
    <>
      <View style={styles.header}>
        <Text role="heading" size={wide ? 'display' : 'title'} weight="medium">
          Journal
        </Text>
        <IconButton icon="plus" label="Add a book" onPress={addBook} />
      </View>
      <BookShelf books={books} current={book} />
      {sessions.length > 0 && (
        <Text role="heading" size="heading" weight="medium">
          Reading sessions
        </Text>
      )}
      <SessionList
        sessions={sessions}
        selected={open && sessionKey(open)}
        onOpen={(key) =>
          wide
            ? router.setParams({ at: key })
            : router.push({ pathname: '/session', params: { at: key } })
        }
      />
    </>
  );

  if (!wide) {
    return (
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[
          styles.phone,
          { paddingTop: insets.top + space.xl, paddingBottom: space.xxl * 2 },
        ]}
      >
        {list}
        {sessions.length === 0 && empty}
      </ScrollView>
    );
  }
  return (
    <View style={[styles.wide, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.side} contentContainerStyle={styles.sideContent}>
        {list}
      </ScrollView>
      <View
        style={[styles.open, { backgroundColor: theme.card, borderColor: theme.line }]}
      >
        {open ? (
          <>
            <View style={styles.openHeader}>
              <View style={styles.openTitle}>
                <Text role="heading" size="title" weight="medium">
                  {title}
                </Text>
                <Text color={theme.muted} numberOfLines={1}>
                  {book.title}
                </Text>
              </View>
              <PlaceChip book={book} />
              <Button
                kind="soft"
                icon="play"
                label="Last time, in 30 seconds"
                onPress={() => openRecap(true)}
              />
            </View>
            <SessionView
              key={sessionKey(open)}
              book={book}
              session={open}
              onTalk={() => startTalking(true)}
            />
          </>
        ) : (
          <View style={styles.empty}>{empty}</View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  phone: { paddingHorizontal: space.xl, gap: space.lg },
  wide: { flex: 1, flexDirection: 'row', gap: space.xl, padding: space.xl },
  side: { flexGrow: 0, width: 344 },
  sideContent: { gap: space.lg, paddingTop: space.md },
  open: { flex: 1, minWidth: 0, borderWidth: 2, borderRadius: radius.stage },
  openHeader: {
    paddingTop: space.xl,
    paddingHorizontal: space.xl,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.md,
  },
  openTitle: { flexGrow: 1, flexShrink: 1, minWidth: 200 },
  empty: { padding: space.xl },
});
