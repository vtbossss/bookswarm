import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BookCover } from '@/components/BookCover';
import { Text } from '@/components/Text';
import type { Book } from '@/lib/api/types';
import { chosenButton } from '@/lib/chosen';
import { currentBookId } from '@/lib/currentBook';
import { radius, space, useTheme } from '@/lib/theme';

const COVER = 76;

/** Every book in a row. The chosen one has a ring */
export function BookShelf({ books, current }: { books: Book[]; current: Book }) {
  const { theme } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.shelf}
      contentContainerStyle={styles.content}
    >
      {books.map((book) => {
        const chosen = book.id === current.id;
        return (
          <Pressable
            key={book.id}
            role="button"
            {...chosenButton(chosen)}
            aria-label={book.title}
            onPress={() => currentBookId.set(() => book.id)}
            style={({ pressed }) => [styles.book, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.ring,
                { borderColor: chosen ? theme.accent : 'transparent' },
              ]}
            >
              <BookCover title={book.title} url={book.cover_url} width={COVER} />
            </View>
            <Text
              size="small"
              weight={chosen ? 'semibold' : 'regular'}
              numberOfLines={2}
              style={styles.title}
            >
              {book.title}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  shelf: { flexGrow: 0 },
  content: { gap: space.md },
  book: { width: COVER + 12, gap: space.sm },
  ring: { padding: 3, borderWidth: 3, borderRadius: radius.sm, alignSelf: 'flex-start' },
  title: { lineHeight: 20 },
  pressed: { opacity: 0.7 },
});
