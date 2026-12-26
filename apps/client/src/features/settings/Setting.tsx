import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { radius, space, useTheme } from '@/lib/theme';

type Props = {
  title: string;
  /** What is chosen now */
  value: string;
  /** The choices. They open in a sheet */
  children: ReactNode;
};

export function Setting({ title, value, children }: Props) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        role="button"
        aria-label={value ? `${title}, ${value}` : title}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: theme.card, borderColor: theme.line },
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.words}>
          <Text weight="semibold">{title}</Text>
          {value !== '' && <Text color={theme.muted}>{value}</Text>}
        </View>
        <Icon name="next" color={theme.muted} />
      </Pressable>
      <Sheet title={title} open={open} onClose={() => setOpen(false)}>
        {children}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderWidth: 2,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  words: { flex: 1 },
  pressed: { opacity: 0.7 },
});
