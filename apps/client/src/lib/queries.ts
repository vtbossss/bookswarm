import {
  QueryClient,
  useMutation,
  useQuery,
  type UseQueryResult,
} from '@tanstack/react-query';

import { addBook, addSampleBook, listBooks } from '@/lib/api/books';
import {
  deleteEntry,
  listEntries,
  updateEntry,
  type EntryChange,
} from '@/lib/api/entries';
import { changeSettings, getSettings, type Settings } from '@/lib/api/settings';
import type { Book, BookMatch, Entry } from '@/lib/api/types';
import { currentBookId } from '@/lib/currentBook';
import { usePersisted } from '@/lib/persisted';

export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

/** Call after anything in a journal changes. Books hold counts, and recaps use entries */
export const refreshJournal = () =>
  Promise.all(
    ['books', 'entries', 'recap'].map((key) =>
      queryClient.invalidateQueries({ queryKey: [key] }),
    ),
  );

export const useBooks = () => useQuery({ queryKey: ['books'], queryFn: listBooks });

/** The book they chose last. If they never chose, the one they read last */
export function useCurrentBook(): {
  book: Book | undefined;
  books: UseQueryResult<Book[]>;
} {
  const books = useBooks();
  const chosen = usePersisted(currentBookId);
  const book = books.data?.find(({ id }) => id === chosen) ?? books.data?.[0];
  return { book, books };
}

export const useEntries = (bookId: string | undefined) =>
  useQuery<Entry[]>({
    queryKey: ['entries', bookId],
    queryFn: () => listEntries(bookId!),
    enabled: bookId !== undefined,
  });

export const useAddBook = () =>
  useMutation({
    mutationFn: (match: BookMatch) => addBook(match),
    onSuccess: async (book) => {
      await refreshJournal();
      currentBookId.set(() => book.id);
    },
  });

export const useAddSampleBook = () =>
  useMutation({ mutationFn: addSampleBook, onSuccess: refreshJournal });

export const useUpdateEntry = () =>
  useMutation({
    mutationFn: ({ id, change }: { id: string; change: EntryChange }) =>
      updateEntry(id, change),
    onSuccess: refreshJournal,
  });

export const useDeleteEntry = () =>
  useMutation({ mutationFn: deleteEntry, onSuccess: refreshJournal });

export const useSettings = () =>
  useQuery({ queryKey: ['settings'], queryFn: getSettings });

/** Shows the choice at once, and takes it back if it was not saved */
export const useChangeSettings = () =>
  useMutation({
    mutationFn: changeSettings,
    onMutate: async (change: Partial<Settings>) => {
      await queryClient.cancelQueries({ queryKey: ['settings'] });
      const before = queryClient.getQueryData<Settings>(['settings']);
      if (before) queryClient.setQueryData(['settings'], { ...before, ...change });
      return { before };
    },
    onError: (_error, _change, result) =>
      queryClient.setQueryData(['settings'], result?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['settings'] }),
  });
