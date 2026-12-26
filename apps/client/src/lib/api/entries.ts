import { randomUUID } from 'expo-crypto';

import { ApiError } from './client';
import { saved, sentencesOf } from './standIn';
import { createTranscript } from './transcripts';
import type { Entry } from './types';

export type NewEntry = {
  bookId: string;
  chapter: string;
  /** Names the recording too. Sending the same one twice saves one entry */
  clientId: string;
  /** When they said it, which can be long before it is sent */
  createdAt: string;
};

/**
 * STAND-IN for `POST /v1/books/{id}/entries`. The words are real: they come from
 * `POST /v1/transcripts`. The takeaways are only the reader's own sentences, and the entry
 * is saved on this phone or browser.
 */
export async function createEntry(entry: NewEntry): Promise<Entry> {
  const { bookId, chapter, clientId, createdAt } = entry;
  const find = () => saved.get().entries.find((item) => item.client_id === clientId);
  const before = find();
  if (before) return before;

  const { text, language } = await createTranscript(clientId);
  // They may have deleted all their data while this was on its way
  if (!saved.get().books.some((book) => book.id === bookId)) {
    throw new ApiError('not_found', 'This book does not exist.', false);
  }
  const sentTwice = find();
  if (sentTwice) return sentTwice;

  const created = {
    id: randomUUID(),
    client_id: clientId,
    book_id: bookId,
    chapter,
    language,
    mood: 'neutral' as const,
    transcript: text,
    transcript_shown: text,
    takeaways: sentencesOf(text),
    recap_available: true,
    created_at: createdAt,
  };
  await saved.set((all) => ({
    ...all,
    entries: [...all.entries, created].sort((a, b) =>
      a.created_at.localeCompare(b.created_at),
    ),
  }));
  return created;
}

/** STAND-IN for `GET /v1/books/{id}/entries`. Newest first */
export async function listEntries(bookId: string): Promise<Entry[]> {
  return saved
    .get()
    .entries.filter((entry) => entry.book_id === bookId)
    .reverse();
}

export type EntryChange = Partial<Pick<Entry, 'takeaways' | 'chapter'>>;

/** STAND-IN for `PATCH /v1/entries/{id}` */
export async function updateEntry(id: string, change: EntryChange): Promise<Entry> {
  await saved.set((all) => ({
    ...all,
    entries: all.entries.map((entry) =>
      entry.id === id ? { ...entry, ...change } : entry,
    ),
  }));
  const entry = saved.get().entries.find((item) => item.id === id);
  if (!entry) throw new ApiError('not_found', 'This entry does not exist.', false);
  return entry;
}

/** STAND-IN for `DELETE /v1/entries/{id}` */
export async function deleteEntry(id: string): Promise<void> {
  await saved.set((all) => ({
    ...all,
    entries: all.entries.filter((entry) => entry.id !== id),
  }));
}
