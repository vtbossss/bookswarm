import { TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/lib/theme';
import { useIsWide } from '@/lib/useIsWide';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const tabs = {
  home: { href: '/', icon: 'home', label: 'Home' },
  journal: { href: '/journal', icon: 'journal', label: 'Journal' },
  circle: { href: '/circle', icon: 'circle', label: 'Circle' },
  you: { href: '/you', icon: 'you', label: 'You' },
} as const;

/** Call this inside a TabList, as a function: expo-router looks for the tabs in it */
export function menuTab(name: keyof typeof tabs) {
  const { href, icon, label } = tabs[name];
  return (
    <TabTrigger key={name} name={name} href={href} asChild>
      <MenuTab icon={icon} label={label} />
    </TabTrigger>
  );
}

type MenuTabProps = Omit<TabTriggerSlotProps, 'ref'> & { icon: IconName; label: string };

function MenuTab({ icon, label, isFocused, ...rest }: MenuTabProps) {
  const { theme } = useTheme();
  const wide = useIsWide();
  const color = isFocused ? theme.accent : theme.muted;
  return (
    <Pressable
      {...rest}
      role="link"
      aria-label={label}
      aria-current={isFocused ? 'page' : undefined}
      // A browser has "current" for this, a phone does not
      aria-selected={Platform.OS === 'web' ? undefined : isFocused}
      style={[
        wide ? styles.wideTab : styles.phoneTab,
        isFocused && { backgroundColor: theme.tint },
      ]}
    >
      <Icon name={icon} color={color} size={wide ? 22 : 23} />
      {wide ? (
        <Text weight="semibold" color={color}>
          {label}
        </Text>
      ) : (
        // A larger phone text size must not push the bar apart
        <Text
          weight="semibold"
          color={color}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
          style={styles.phoneLabel}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Wordmark() {
  const { theme } = useTheme();
  return (
    <View style={styles.wordmark}>
      <Text size="title" weight="medium" color={theme.accent}>
        Blurt
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  phoneTab: {
    flex: 1,
    minWidth: 0,
    height: 58,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneLabel: { fontSize: 13, lineHeight: 18 },
  wideTab: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  wordmark: { paddingHorizontal: space.lg, paddingBottom: space.xl },
});
