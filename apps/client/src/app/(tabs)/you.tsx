import { router } from 'expo-router';

import { BackendCard } from '@/components/BackendCard';
import { Screen } from '@/components/Screen';
import { ThemeSetting, VoiceSettings, YourData } from '@/features/settings';

export default function You() {
  return (
    <Screen title="You">
      <VoiceSettings />
      <ThemeSetting />
      <YourData onDeleted={() => router.navigate('/')} />
      {__DEV__ && <BackendCard />}
    </Screen>
  );
}
