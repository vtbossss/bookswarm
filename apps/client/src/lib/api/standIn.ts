/**
 * STAND-IN for the parts of the backend that do not exist yet: books, entries and recaps.
 * It keeps them on this phone or browser, in the shapes from docs/api-contract.md, so the
 * app really works today. When an endpoint is on `main`, call it from books.ts, entries.ts
 * or recaps.ts instead, and delete its half here.
 */
import { persisted } from '@/lib/persisted';

import { SAMPLE_ID } from './sample';
import type { Book, BookMatch, Entry } from './types';

type SavedBook = BookMatch & { id: string; created_at: string };
type SavedEntry = Entry & { client_id: string };

export const saved = persisted<{ books: SavedBook[]; entries: SavedEntry[] }>(
  'blurt.stand-in',
  { books: [], entries: [] },
);

export function booksWithEntries(): Book[] {
  const { books: all, entries } = saved.get();
  const own = all.filter((book) => book.id !== SAMPLE_ID);
  const books = own.length > 0 ? own : all;
  return books
    .map(({ created_at, ...book }) => {
      const own = entries.filter((entry) => entry.book_id === book.id);
      const last = own.at(-1);
      return {
        sortBy: last?.created_at ?? created_at,
        book: {
          ...book,
          last_chapter: last?.chapter ?? null,
          last_read_at: last?.created_at ?? null,
          entry_count: own.length,
        },
      };
    })
    .sort((a, b) => b.sortBy.localeCompare(a.sortBy))
    .map(({ book }) => book);
}

/** The real one uses Sarvam 105B. This one only cuts the reader's words into sentences */
export function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?।]+[.!?।]*/g) ?? [])
    .map((part) => part.trim())
    .filter(Boolean);
}

/** A few books to find, until the backend searches Open Library */
const titles: [title: string, author: string][] = [
  ['The Hound of the Baskervilles', 'Arthur Conan Doyle'],
  ['A Study in Scarlet', 'Arthur Conan Doyle'],
  ['The Lost World', 'Arthur Conan Doyle'],
  ['The Sign of the Four', 'Arthur Conan Doyle'],
  ['Godan', 'Premchand'],
  ['Nirmala', 'Premchand'],
  ['Gitanjali', 'Rabindranath Tagore'],
  ['The Home and the World', 'Rabindranath Tagore'],
  ['Pather Panchali', 'Bibhutibhushan Bandyopadhyay'],
  ['Chemmeen', 'Thakazhi Sivasankara Pillai'],
  ['Ponniyin Selvan', 'Kalki Krishnamurthy'],
  ['Malgudi Days', 'R. K. Narayan'],
  ['Jane Eyre', 'Charlotte Brontë'],
  ['Pride and Prejudice', 'Jane Austen'],
  ['Dracula', 'Bram Stoker'],
  ['The Art of War', 'Sun Tzu'],
];

export const catalogue: BookMatch[] = titles.map(([title, author]) => ({
  title,
  author,
  cover_url: null,
  catalogue_id: `stand-in/${title}`,
}));
