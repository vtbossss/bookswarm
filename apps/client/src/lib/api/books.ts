import { randomUUID } from 'expo-crypto';

import { SAMPLE_ID, sampleBook, sampleEntries } from './sample';
import { booksWithEntries, catalogue, saved } from './standIn';
import type { Book, BookMatch } from './types';

/** STAND-IN for `GET /v1/books/search` */
export async function searchBooks(query: string): Promise<BookMatch[]> {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return catalogue.filter(({ title, author }) => {
    const text = `${title} ${author}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

/** STAND-IN for `GET /v1/books`. Last read first */
export async function listBooks(): Promise<Book[]> {
  return booksWithEntries();
}

/** STAND-IN for `POST /v1/books`. The same catalogue ID gives the same book */
export async function addBook(match: BookMatch): Promise<Book> {
  const existing = booksWithEntries().find(
    ({ catalogue_id }) => catalogue_id !== null && catalogue_id === match.catalogue_id,
  );
  if (existing) return existing;
  const id = randomUUID();
  await saved.set((all) => ({
    ...all,
    books: [...all.books, { ...match, id, created_at: new Date().toISOString() }],
  }));
  return booksWithEntries().find((book) => book.id === id)!;
}

/** Puts the sample book on an empty shelf, with its ready-made entries */
export async function addSampleBook(): Promise<Book> {
  await saved.set((all) => {
    if (all.books.some((book) => book.id === SAMPLE_ID)) return all;
    const now = Date.now();
    return {
      books: [...all.books, { ...sampleBook, created_at: new Date(now).toISOString() }],
      entries: [...sampleEntries(now), ...all.entries],
    };
  });
  return booksWithEntries().find((book) => book.id === SAMPLE_ID)!;
}
