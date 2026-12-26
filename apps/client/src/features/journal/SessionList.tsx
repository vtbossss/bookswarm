import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { chosenButton } from '@/lib/chosen';
import { radius, space, useTheme } from '@/lib/theme';
import { dayOf } from '@/lib/time';
import { useIsWide } from '@/lib/useIsWide';

import { chaptersOf, countOf, sessionKey, type Session } from './journalItems';

type Props = {
  sessions: Session[];
  /** The one that is open beside the list, on a wide screen */
  selected?: string;
  onOpen: (key: string) => void;
};

export function SessionList({ sessions, selected, onOpen }: Props) {
  const { theme } = useTheme();
  const wide = useIsWide();
  return (
    <View style={wide ? styles.wideList : styles.list}>
      {sessions.map((session) => {
        const key = sessionKey(session);
        const newest = session.findLast((item) => item.kind === 'entry');
        const quote = newest?.kind === 'entry' ? newest.transcript_shown : null;
        const day = dayOf(key);
        return (
          <Pressable
            key={key}
            role="button"
            {...(wide && chosenButton(key === selected))}
            onPress={() => onOpen(key)}
            style={({ pressed }) => [
              styles.session,
              wide
                ? { backgroundColor: key === selected ? theme.tint : undefined }
                : {
                    backgroundColor: theme.card,
                    borderWidth: 2,
                    borderColor: theme.line,
                  },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.words}>
              <Text weight="semibold">{chaptersOf(session) || day}</Text>
              {quote !== null && <Text numberOfLines={2}>{`“${quote}”`}</Text>}
              <Text size="small" color={theme.muted}>
                {`${day}, ${countOf(session)}`}
              </Text>
            </View>
            {!wide && <Icon name="next" color={theme.muted} size={20} />}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  wideList: { gap: space.xs },
  session: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  words: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.7 },
});
