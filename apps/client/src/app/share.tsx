import { Redirect, useLocalSearchParams } from 'expo-router';

import { Loading } from '@/components/Loading';
import { Screen } from '@/components/Screen';
import { CardMaker } from '@/features/sharing';
import { useCurrentBook, useEntries } from '@/lib/queries';

export default function ShareScreen() {
  const { entry: id } = useLocalSearchParams<{ entry?: string }>();
  const { book, books } = useCurrentBook();
  const entries = useEntries(book?.id);
  const entry = entries.data?.find((item) => item.id === id);

  if (books.isPending || (book && entries.isPending))
    return <Loading>Opening your words</Loading>;
  if (!book || !entry) return <Redirect href="/journal" />;
  return (
    <Screen title="Share a line" back>
      <CardMaker key={entry.id} book={book} entry={entry} />
    </Screen>
  );
}
