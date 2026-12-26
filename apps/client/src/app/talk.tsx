import { Redirect, router } from 'expo-router';

import { Loading } from '@/components/Loading';
import { SilkScreen } from '@/components/SilkScreen';
import { TalkPanel } from '@/features/journal';
import { goBack } from '@/lib/goBack';
import { useCurrentBook } from '@/lib/queries';

export default function Talk() {
  const { book, books } = useCurrentBook();
  if (books.isPending) return <Loading>Opening your books</Loading>;
  // There is nothing to talk about yet
  if (!book) return <Redirect href="/add-book" />;
  return (
    <SilkScreen>
      <TalkPanel
        book={book}
        onCancel={goBack}
        onSaid={() => router.replace('/session')}
      />
    </SilkScreen>
  );
}
