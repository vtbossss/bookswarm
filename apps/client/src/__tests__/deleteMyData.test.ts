import { addBook, listBooks } from '@/lib/api/books';
import { listEntries } from '@/lib/api/entries';
import { createTranscript } from '@/lib/api/transcripts';
import { deleteMyData } from '@/lib/deleteMyData';
import { say } from '@/lib/outbox';
import { keepOnly } from '@/lib/recordings';
import { storage } from '@/lib/storage';

jest.mock('@/lib/recordings', () => ({
  keepRecording: jest.fn(async () => {}),
  removeRecording: jest.fn(async () => {}),
  keepOnly: jest.fn(async () => {}),
}));
jest.mock('@/lib/api/transcripts', () => ({ createTranscript: jest.fn() }));
jest.mock('@/lib/storage', () => ({
  storage: { get: jest.fn(async () => null), set: jest.fn(), remove: jest.fn() },
}));

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

test('nothing comes back, even from a recording that was on its way', async () => {
  const match = { title: 'Godan', author: '', cover_url: null, catalogue_id: null };
  const book = await addBook(match);
  let answer = (_: { text: string; language: string }) => {};
  jest.mocked(createTranscript).mockReturnValue(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  await say({ uri: 'blob:1', seconds: 4, book_id: book.id, chapter: '2' });

  await deleteMyData();
  answer({ text: 'He lied.', language: 'en-IN' });
  await settle();

  expect(await listBooks()).toEqual([]);
  expect(await listEntries(book.id)).toEqual([]);
  expect(keepOnly).toHaveBeenLastCalledWith([]);
  expect(storage.remove).toHaveBeenCalledWith('blurt.reader-token');
});
