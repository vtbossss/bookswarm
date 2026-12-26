import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goBack } from '@/lib/goBack';
import { space, useTheme } from '@/lib/theme';
import { useIsWide } from '@/lib/useIsWide';

import { IconButton } from './IconButton';
import { Text } from './Text';

type Props = {
  title: string;
  /** Shows a back button. For screens that are not in the menu */
  back?: boolean;
  children: ReactNode;
};

export function Screen({ title, back = false, children }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useIsWide();
  const edge = wide ? space.xxl : space.xl;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{
        paddingTop: insets.top + edge,
        paddingBottom: (back ? insets.bottom : 0) + space.xxl,
        paddingLeft: insets.left + edge,
        paddingRight: insets.right + edge,
      }}
    >
      {/* A screen in the menu is already inside the main part of the page */}
      <View role={back ? 'main' : undefined} style={styles.column}>
        {back && <IconButton icon="back" label="Back" onPress={goBack} />}
        <Text role="heading" size={wide ? 'display' : 'title'} weight="medium">
          {title}
        </Text>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 760, gap: space.lg, alignItems: 'stretch' },
});
