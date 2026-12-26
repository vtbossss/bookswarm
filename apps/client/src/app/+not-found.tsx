import { router } from 'expo-router';

import { Notice } from '@/components/Notice';
import { Screen } from '@/components/Screen';

/** For an old or a wrong link */
export default function NotFound() {
  return (
    <Screen title="Nothing here" back>
      <Notice action={{ label: 'Go home', onPress: () => router.replace('/') }}>
        This link does not lead to a page in Blurt.
      </Notice>
    </Screen>
  );
}
