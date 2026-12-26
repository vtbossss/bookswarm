import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { GlassButton } from '@/components/GlassButton';
import { Icon } from '@/components/Icon';
import { RoundButton } from '@/components/RoundButton';
import { Text } from '@/components/Text';
import { ApiError } from '@/lib/api/client';
import { createRecap } from '@/lib/api/recaps';
import type { Book, Recap } from '@/lib/api/types';
import { space, useTheme } from '@/lib/theme';
import { clock } from '@/lib/time';
import { useIsWide } from '@/lib/useIsWide';

import { splitForReading } from './splitForReading';
import { usePlayback } from './usePlayback';

type Props = { book: Book; onClose: () => void; onTalk: () => void };

/** "Previously in your book", from their own words. Put it on a SilkStage */
export function RecapPanel({ book, onClose, onTalk }: Props) {
  const wide = useIsWide();
  const [scope, setScope] = useState<Recap['scope']>('recent');
  const recap = useQuery({
    queryKey: ['recap', book.id, scope],
    queryFn: () => createRecap(book.id, scope),
    retry: false,
  });
  const other = scope === 'recent' ? 'whole_book' : 'recent';

  return (
    <View style={styles.panel}>
      <View style={styles.top}>
        <GlassButton icon="close" label="Close" iconOnly={!wide} onPress={onClose} />
        <GlassButton
          label={other === 'whole_book' ? 'The whole book so far' : 'Only last time'}
          onPress={() => setScope(other)}
        />
      </View>
      {recap.isPending && <Message>Getting your recap ready</Message>}
      {recap.isError &&
        (recap.error instanceof ApiError && recap.error.code === 'nothing_to_recap' ? (
          <Message action={{ label: 'Start talking', onPress: onTalk }}>
            There is nothing to recap yet. Say what stuck with you first.
          </Message>
        ) : (
          <Message action={{ label: 'Try again', onPress: () => void recap.refetch() }}>
            The recap did not work this time.
          </Message>
        ))}
      {recap.data && <Player key={recap.data.id} recap={recap.data} onTalk={onTalk} />}
    </View>
  );
}

type MessageProps = {
  children: string;
  action?: { label: string; onPress: () => void };
};

function Message({ children, action }: MessageProps): ReactNode {
  return (
    <View style={styles.message}>
      <Text role="status" size="heading" weight="medium" color="#FFFFFF">
        {children}
      </Text>
      {action && <GlassButton label={action.label} onPress={action.onPress} />}
    </View>
  );
}

function Player({ recap, onTalk }: { recap: Recap; onTalk: () => void }) {
  const { theme } = useTheme();
  const wide = useIsWide();
  const { position, playing, ended, toggle, replay } = usePlayback(recap.seconds);
  const progress = recap.seconds > 0 ? position / recap.seconds : 0;
  const started = position > 0;

  return (
    <View style={styles.player}>
      <ScrollView contentContainerStyle={styles.words}>
        <Text role="heading" weight="semibold" color="#FFFFFF">
          Previously in your book
        </Text>
        {splitForReading(recap.text_shown).map(({ text, startsAt }, index) => (
          <Text
            key={index}
            size={wide ? 'display' : 'title'}
            weight="medium"
            color="#FFFFFF"
            style={{ opacity: !started || ended || progress >= startsAt ? 1 : 0.6 }}
          >
            {text}
          </Text>
        ))}
        {recap.audio_url === null && (
          <Text size="small" color="#FFFFFF">
            No sound yet. The voice comes soon.
          </Text>
        )}
      </ScrollView>
      <View style={styles.progress}>
        <Text size="small" weight="semibold" color="#FFFFFF" style={styles.time}>
          {clock(position)}
        </Text>
        <View
          role="progressbar"
          aria-label="Recap"
          aria-valuemin={0}
          aria-valuemax={recap.seconds}
          aria-valuenow={Math.round(position)}
          style={styles.track}
        >
          <View style={[styles.done, { width: `${progress * 100}%` }]} />
        </View>
        <Text size="small" weight="semibold" color="#FFFFFF" style={styles.time}>
          {clock(recap.seconds)}
        </Text>
      </View>
      <View style={styles.controls}>
        <GlassButton icon="replay" label="Play again" iconOnly onPress={replay} />
        <RoundButton label={playing ? 'Pause' : 'Play'} size={80} onPress={toggle}>
          <Icon
            name={playing ? 'pause' : 'play'}
            size={34}
            strokeWidth={playing ? 4 : 2.6}
            color={theme.silk[3]}
          />
        </RoundButton>
        <GlassButton icon="mic" label="Talk now" iconOnly onPress={onTalk} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
  },
  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
  },
  player: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', gap: space.lg },
  words: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: space.md,
    paddingVertical: space.xl,
  },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  time: { fontVariant: ['tabular-nums'] },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  done: { height: 8, backgroundColor: '#FFFFFF' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
  },
});
