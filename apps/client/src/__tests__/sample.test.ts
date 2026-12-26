import { addBook, addSampleBook, listBooks } from '@/lib/api/books';
import { listEntries } from '@/lib/api/entries';
import { createRecap } from '@/lib/api/recaps';

test('the sample has a recap at once, and leaves when there is a real book', async () => {
  const sample = await addSampleBook();
  await addSampleBook();
  expect(await listBooks()).toEqual([sample]);
  expect(await listEntries(sample.id)).toHaveLength(2);
  expect((await createRecap(sample.id)).text_shown).toContain('jamun');

  const own = await addBook({
    title: 'Godan',
    author: '',
    cover_url: null,
    catalogue_id: null,
  });
  expect(await listBooks()).toEqual([own]);
});
