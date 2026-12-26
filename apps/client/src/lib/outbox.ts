import { createEntry } from '@/lib/api/entries';
import { persisted, usePersisted } from '@/lib/persisted';
import { refreshJournal } from '@/lib/queries';
import { keepOnly, keepRecording, removeRecording } from '@/lib/recordings';

import { createOutbox, type Unsent } from './createOutbox';

export { canRetry, type Unsent } from './createOutbox';

const list = persisted<Unsent[]>('blurt.outbox', []);

export const useUnsent = (bookId: string | undefined) =>
  usePersisted(list).filter((item) => item.book_id === bookId);

export const {
  say,
  send,
  discard,
  open: openOutbox,
} = createOutbox({
  list,
  recordings: { keep: keepRecording, remove: removeRecording, keepOnly },
  save: async ({ id, book_id, chapter, created_at }) => {
    await createEntry({ clientId: id, bookId: book_id, chapter, createdAt: created_at });
  },
  refresh: refreshJournal,
});
