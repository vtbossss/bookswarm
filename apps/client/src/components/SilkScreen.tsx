import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space } from '@/lib/theme';

import { SilkStage } from './Silk';

/** A whole screen of silk, for talking and listening on a phone */
export function SilkScreen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <SilkStage
      role="main"
      style={[
        styles.screen,
        {
          paddingTop: insets.top + space.lg,
          paddingBottom: insets.bottom + space.xl,
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
        },
      ]}
    >
      {children}
    </SilkStage>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
