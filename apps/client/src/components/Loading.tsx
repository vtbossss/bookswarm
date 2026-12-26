import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { space, useTheme } from '@/lib/theme';

import { Text } from './Text';

/** Most screens open at once. Words that come and go in a blink are worse than none */
const WAIT_MS = 400;

export function Loading({ children }: { children: string }) {
  const { theme } = useTheme();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {slow && (
        <Text role="status" color={theme.muted}>
          {children}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
});
