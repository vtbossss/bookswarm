import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { CatchCrash } from '@/components/Crash';
import { getReaderToken } from '@/lib/api/reader';
import { openOutbox } from '@/lib/outbox';
import { loadPersisted } from '@/lib/persisted';
import { queryClient } from '@/lib/queries';
import {
  loadMainFont,
  loadSavedTheme,
  ThemeProvider,
  useTheme,
  type ThemeId,
} from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [savedTheme, setSavedTheme] = useState<ThemeId | null>(null);

  useEffect(() => {
    // Without the font the app still works, in the phone's own font
    const font = loadMainFont().catch(() => {});
    Promise.all([loadSavedTheme(), font, loadPersisted()]).then(([themeId]) => {
      setSavedTheme(themeId);
      SplashScreen.hideAsync();
      void openOutbox();
    });
    // Get it early, so the first recording does not wait. If it fails, the next call tries
    getReaderToken().catch(() => {});
  }, []);

  if (!savedTheme) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider initial={savedTheme}>
        <Screens />
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function Screens() {
  const { theme } = useTheme();
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <CatchCrash>
        <Stack
          screenOptions={{
            headerShown: false,
            title: 'Blurt',
            contentStyle: { backgroundColor: theme.background },
          }}
        />
      </CatchCrash>
    </>
  );
}
