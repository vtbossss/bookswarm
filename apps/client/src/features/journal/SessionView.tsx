import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, type ScrollViewInstance } from 'react-native';

import { Notice } from '@/components/Notice';
import { isSampleEntry, SAMPLE_ID } from '@/lib/api/sample';
import type { Book, Entry } from '@/lib/api/types';
import { space } from '@/lib/theme';

import { EditEntrySheet } from './EditEntrySheet';
import { EntryView } from './EntryView';
import type { Session } from './journalItems';
import { UnsentView } from './UnsentView';

type Props = { book: Book; session: Session; onTalk: () => void };

/** One reading session as a chat: what they said, and what Blurt kept */
export function SessionView({ book, session, onTalk }: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  // Go to the newest words when they arrive, but stay put when someone opens a long text
  const shown = useRef('');
  const last = session.at(-1);
  const newest = `${last?.kind} ${last?.id}`;
  const triedTheSample =
    book.id === SAMPLE_ID &&
    session.some((item) => item.kind === 'entry' && !isSampleEntry(item.id));
  const [editing, setEditing] = useState<Entry | null>(null);

  return (
    <>
      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        onContentSizeChange={() => {
          if (shown.current === newest) return;
          shown.current = newest;
          scroll.current?.scrollToEnd({ animated: false });
        }}
      >
        {session.map((item, index) =>
          item.kind === 'entry' ? (
            <EntryView
              key={item.id}
              book={book}
              entry={item}
              latest={index === session.length - 1}
              onEdit={() => setEditing(item)}
            />
          ) : (
            <UnsentView key={item.id} item={item} onTalk={onTalk} />
          ),
        )}
        {triedTheSample && (
          <Notice
            action={{ label: 'Add my book', onPress: () => router.push('/add-book') }}
          >
            That is all there is to it. Next time you open the book, Blurt reminds you of
            what you said. Now add the one you are reading.
          </Notice>
        )}
      </ScrollView>
      {editing && (
        <EditEntrySheet
          key={editing.id}
          entry={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: space.xl, gap: space.md },
});
