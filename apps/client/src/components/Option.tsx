import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/lib/theme';

import { Icon } from './Icon';
import { Text } from './Text';

type GroupProps = { label: string; children: ReactNode };

/** Holds options where exactly one is chosen */
export function OptionGroup({ label, children }: GroupProps) {
  return (
    <View role="radiogroup" aria-label={label} style={styles.group}>
      {children}
    </View>
  );
}

type Props = {
  label: string;
  /** A second, smaller line */
  detail?: string;
  chosen: boolean;
  onChoose: () => void;
  /** Shown before the label */
  children?: ReactNode;
};

export function Option({ label, detail, chosen, onChoose, children }: Props) {
  const { theme } = useTheme();
  return (
    <Pressable
      role="radio"
      aria-checked={chosen}
      aria-label={detail ? `${label}, ${detail}` : label}
      onPress={onChoose}
      style={[
        styles.option,
        { backgroundColor: theme.card, borderColor: chosen ? theme.accent : theme.line },
      ]}
    >
      {children}
      <View style={styles.words}>
        <Text weight="semibold">{label}</Text>
        {detail && (
          <Text size="small" color={theme.muted}>
            {detail}
          </Text>
        )}
      </View>
      {chosen && <Icon name="check" color={theme.accent} strokeWidth={3} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.md },
  option: {
    minHeight: 60,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderWidth: 2,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  words: { flex: 1 },
});
