import { router, useNavigation } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BookCover } from '@/components/BookCover';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { GlassButton } from '@/components/GlassButton';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Loading } from '@/components/Loading';
import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';
import { Silk, SilkStage } from '@/components/Silk';
import { Text } from '@/components/Text';
import { TalkPanel } from '@/features/journal';
import { PlaceChip } from '@/features/reading-session';
import { RecapPanel } from '@/features/recap';
import type { Book } from '@/lib/api/types';
import { currentBookId } from '@/lib/currentBook';
import { chapterLabel } from '@/lib/place';
import { useAddSampleBook, useCurrentBook, useEntries } from '@/lib/queries';
import { askToTalk, closeRecap, openRecap, useStage } from '@/lib/stage';
import { radius, space, squareCorner, useTheme } from '@/lib/theme';
import { dayOf } from '@/lib/time';
import { useIsWide } from '@/lib/useIsWide';

export default function Home() {
  const wide = useIsWide();
  const { book, books } = useCurrentBook();

  if (books.isPending) return <Loading>Opening your books</Loading>;
  if (books.isError) {
    return (
      <Screen title="Blurt">
        <Notice action={{ label: 'Try again', onPress: () => void books.refetch() }}>
          Your books did not open. They are still safe.
        </Notice>
      </Screen>
    );
  }
  if (!book) return <FirstBook />;
  return wide ? <WideHome book={book} books={books.data} /> : <PhoneHome book={book} />;
}

/** Nobody can talk about a book before there is one, so ask for it first */
function FirstBook() {
  const wide = useIsWide();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const sample = useAddSampleBook();
  const find = () => router.push({ pathname: '/add-book', params: { q: title.trim() } });

  return (
    <View
      style={[
        styles.fill,
        { backgroundColor: theme.background },
        wide && { padding: space.xl },
      ]}
    >
      <SilkStage
        style={[
          styles.first,
          wide ? styles.rounded : { paddingTop: insets.top + space.xl },
        ]}
      >
        {!wide && (
          <Text size="title" weight="medium" color="#FFFFFF">
            Blurt
          </Text>
        )}
        <View style={styles.firstMiddle}>
          <Text
            role="heading"
            size={wide ? 'hero' : 'display'}
            weight="medium"
            color="#FFFFFF"
            style={styles.centred}
          >
            What are you reading?
          </Text>
          <Text color="#FFFFFF" style={styles.centred}>
            Read anywhere. Then tell Blurt what stuck with you.
          </Text>
          <View style={styles.search}>
            <Field
              aria-label="Title or author"
              placeholder="Title or author"
              autoCorrect={false}
              returnKeyType="search"
              value={title}
              onChangeText={setTitle}
              onSubmitEditing={find}
              style={[
                styles.fill,
                { backgroundColor: '#FFFFFF', color: '#2B1512', borderColor: '#FFFFFF' },
              ]}
            />
            <GlassButton icon="find" label="Find" iconOnly onPress={find} />
          </View>
          <GlassButton
            icon="play"
            label="Try it with a short story"
            disabled={sample.isPending}
            // Hearing a recap shows what Blurt is for faster than words can
            onPress={() => sample.mutate(undefined, { onSuccess: () => openRecap(wide) })}
          />
        </View>
      </SilkStage>
    </View>
  );
}

const ALSO_READING = 3;

function WideHome({ book, books }: { book: Book; books: Book[] }) {
  const { theme } = useTheme();
  const { mode } = useStage();
  const navigation = useNavigation();
  const { height } = useWindowDimensions();
  const others = books.filter(({ id }) => id !== book.id).slice(0, ALSO_READING);

  return (
    <View style={[styles.wide, { backgroundColor: theme.background }]}>
      <ScrollView style={styles.side} contentContainerStyle={styles.sideContent}>
        <View style={styles.book}>
          <BookCover
            title={book.title}
            url={book.cover_url}
            width={Math.round(Math.min(200, Math.max(110, height * 0.23)))}
          />
          <View>
            <Text role="heading" size="title" weight="medium" style={styles.bookTitle}>
              {book.title}
            </Text>
            {book.author !== '' && <Text color={theme.muted}>{book.author}</Text>}
          </View>
          <PlaceChip book={book} />
        </View>
        <View style={styles.also}>
          <Text size="small" weight="medium" color={theme.muted}>
            {others.length > 0 ? 'Also reading' : 'Reading something else too?'}
          </Text>
          <View style={styles.others}>
            {others.map((other) => (
              <Pressable
                key={other.id}
                role="button"
                aria-label={other.title}
                onPress={() => currentBookId.set(() => other.id)}
              >
                <BookCover title={other.title} url={other.cover_url} width={54} />
              </Pressable>
            ))}
            <IconButton
              icon="plus"
              label="Add a book"
              onPress={() => router.push('/add-book')}
            />
          </View>
        </View>
      </ScrollView>
      <SilkStage style={[styles.stage, styles.rounded]} aria-label="Voice" role="region">
        {mode === 'recap' ? (
          <RecapPanel key={book.id} book={book} onClose={closeRecap} onTalk={askToTalk} />
        ) : (
          <TalkPanel
            key={book.id}
            book={book}
            onSaid={() => {
              // They may have opened another tab to stop. Then leave them there
              if (navigation.isFocused())
                router.navigate({ pathname: '/journal', params: { at: '' } });
            }}
            top={
              book.entry_count > 0 && (
                <GlassButton
                  icon="play"
                  label="Last time, in 30 seconds"
                  onPress={() => openRecap(true)}
                />
              )
            }
          />
        )}
      </SilkStage>
    </View>
  );
}

function PhoneHome({ book }: { book: Book }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const entries = useEntries(book.id);
  const last = entries.data?.[0];

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.phone, { paddingTop: insets.top + space.xl }]}
    >
      <View style={styles.phoneBook}>
        <BookCover title={book.title} url={book.cover_url} width={76} />
        <View style={styles.phoneWords}>
          <Text role="heading" size="heading" weight="medium" numberOfLines={3}>
            {book.title}
          </Text>
          <PlaceChip book={book} />
        </View>
      </View>
      {last && (
        <>
          <Pressable
            role="button"
            aria-label="Last time, in 30 seconds"
            onPress={() => openRecap(false)}
            style={({ pressed }) => [styles.recap, pressed && styles.pressed]}
          >
            <Silk style={[StyleSheet.absoluteFill, styles.recapSilk]} />
            <View style={styles.play}>
              <Icon name="play" color={theme.silk[3]} strokeWidth={2.6} />
            </View>
            <Text weight="medium" size="heading" color="#FFFFFF" style={styles.fill}>
              Last time, in 30 seconds
            </Text>
          </Pressable>
          <Text role="heading" size="heading" weight="medium">
            What you said last
          </Text>
          <Pressable
            role="button"
            onPress={() => router.push('/session')}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Card>
              <Text size="heading" weight="medium" numberOfLines={4}>
                {`“${last.transcript_shown}”`}
              </Text>
              <Text size="small" color={theme.muted}>
                {[dayOf(last.created_at), chapterLabel(last.chapter)]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
            </Card>
          </Pressable>
        </>
      )}
      <View style={styles.ask}>
        <Text role="heading" size="title" weight="medium" style={styles.centred}>
          What stuck with you?
        </Text>
        <Text color={theme.muted} style={styles.centred}>
          Tap the mic and talk, in your language
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  centred: { textAlign: 'center' },
  pressed: { opacity: 0.7 },
  rounded: { borderRadius: radius.stage },

  first: { flex: 1, padding: space.xl },
  firstMiddle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
  },
  search: {
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },

  wide: { flex: 1, flexDirection: 'row', gap: space.xl, padding: space.xl },
  side: { flexGrow: 0, width: 264 },
  sideContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: space.xl,
    paddingTop: space.md,
  },
  stage: { flex: 1, minWidth: 0, padding: space.xl },
  book: { alignItems: 'flex-start', gap: space.lg },
  bookTitle: { lineHeight: 38 },
  also: { gap: space.sm },
  others: { flexDirection: 'row', alignItems: 'center', gap: space.md },

  phone: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingBottom: space.xxl * 2,
    gap: space.lg,
  },
  phoneBook: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  phoneWords: { flex: 1, minWidth: 0, gap: space.sm },
  recap: {
    minHeight: 84,
    padding: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  recapSilk: { borderRadius: radius.lg },
  play: {
    width: 52,
    height: 52,
    borderRadius: squareCorner(52),
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ask: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: space.xl },
});
