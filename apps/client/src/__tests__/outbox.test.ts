import { ApiError } from '@/lib/api/client';
import { addBook, listBooks } from '@/lib/api/books';
import { listEntries } from '@/lib/api/entries';
import { createRecap } from '@/lib/api/recaps';
import { createTranscript } from '@/lib/api/transcripts';
import { openOutbox, say, send } from '@/lib/outbox';
import { removeRecording } from '@/lib/recordings';

jest.mock('@/lib/recordings', () => ({
  keepRecording: jest.fn(async () => {}),
  removeRecording: jest.fn(async () => {}),
  keepOnly: jest.fn(async () => {}),
}));
jest.mock('@/lib/api/transcripts', () => ({ createTranscript: jest.fn() }));

const transcribe = jest.mocked(createTranscript);
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const newBook = (title: string) =>
  addBook({ title, author: '', cover_url: null, catalogue_id: null });

beforeEach(() => jest.clearAllMocks());

test('what someone says ends up in the journal, and the recording is deleted', async () => {
  const book = await newBook('Godan');
  transcribe.mockResolvedValue({ text: 'He lied. I am sure.', language: 'en-IN' });
  await say({ uri: 'blob:1', seconds: 4, book_id: book.id, chapter: '2' });
  await settle();

  const [entry] = await listEntries(book.id);
  expect(entry).toMatchObject({ chapter: '2', takeaways: ['He lied.', 'I am sure.'] });
  expect(removeRecording).toHaveBeenCalledTimes(1);
  expect((await listBooks())[0]).toMatchObject({ id: book.id, last_chapter: '2' });
  expect((await createRecap(book.id)).text_shown).toBe('He lied. I am sure.');
});

test('a failed recording is kept, and can be sent again without saving it twice', async () => {
  const book = await newBook('Nirmala');
  transcribe.mockRejectedValueOnce(new ApiError('offline', '', true));
  await say({ uri: 'blob:2', seconds: 4, book_id: book.id, chapter: '1' });
  await settle();
  expect(await listEntries(book.id)).toHaveLength(0);
  expect(removeRecording).not.toHaveBeenCalled();

  transcribe.mockResolvedValue({ text: 'Again.', language: 'en-IN' });
  const id = transcribe.mock.calls[0]![0];
  await Promise.all([send(id), send(id)]);
  expect(await listEntries(book.id)).toHaveLength(1);
  // Once for the failure and once for both taps, because each one can cost credits
  expect(transcribe).toHaveBeenCalledTimes(2);
});

test('after a daily limit, the recording waits and is sent when the app opens again', async () => {
  const book = await newBook('Gaban');
  transcribe.mockRejectedValueOnce(new ApiError('daily_limit', '', false));
  await say({ uri: 'blob:3', seconds: 4, book_id: book.id, chapter: '1' });
  await settle();
  expect(removeRecording).not.toHaveBeenCalled();

  transcribe.mockResolvedValue({ text: 'Next day.', language: 'en-IN' });
  await openOutbox();
  await settle();
  expect(await listEntries(book.id)).toHaveLength(1);
});
