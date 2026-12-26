import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { GlassButton } from '@/components/GlassButton';
import { Icon } from '@/components/Icon';
import { RoundButton } from '@/components/RoundButton';
import { Text } from '@/components/Text';
import type { Book } from '@/lib/api/types';
import { say } from '@/lib/outbox';
import { chapterLabel, chapterOf } from '@/lib/place';
import { startTaken, useStage } from '@/lib/stage';
import { radius, space, useTheme } from '@/lib/theme';
import { clock } from '@/lib/time';
import { useIsWide } from '@/lib/useIsWide';

import { LEVELS_SHOWN, useRecorder, type Recorded } from './useRecorder';
import { useSpaceKey } from './useSpaceKey';

/** A tap by mistake is not worth sending */
const SHORTEST_SECONDS = 1;

type Props = {
  book: Book;
  /** The recording is safe and on its way */
  onSaid: () => void;
  /** They stopped before saying anything */
  onCancel?: () => void;
  /** Shown at the top while nothing is being recorded */
  top?: ReactNode;
};

/** The words and buttons for talking. Put it on a SilkStage */
export function TalkPanel({ book, onSaid, onCancel, top }: Props) {
  const { theme } = useTheme();
  const wide = useIsWide();
  const [tooShort, setTooShort] = useState(false);

  const onRecorded = useCallback(
    async ({ uri, seconds }: Recorded) => {
      await say({ uri, seconds, book_id: book.id, chapter: chapterOf(book) });
      onSaid();
    },
    [book, onSaid],
  );
  const recorder = useRecorder(onRecorded);
  const { phase, start, stop, cancel } = recorder;

  const begin = useCallback(() => {
    setTooShort(false);
    void start();
  }, [start]);

  const finish = useCallback(() => {
    if (recorder.seconds < SHORTEST_SECONDS) {
      cancel();
      setTooShort(true);
    } else {
      void stop();
    }
  }, [recorder.seconds, cancel, stop]);

  const { start: asked } = useStage();
  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => {
      startTaken();
      begin();
    }, 0);
    return () => clearTimeout(timer);
  }, [asked, begin]);

  // Opening another tab while talking keeps what was said. Either way the microphone goes
  // off, also when it was only about to start
  const leave = useRef(cancel);
  useEffect(() => {
    leave.current = phase === 'recording' ? finish : cancel;
  });
  useFocusEffect(useCallback(() => () => leave.current(), []));

  const focused = useIsFocused();
  useSpaceKey(
    !focused ? null : phase === 'recording' ? finish : phase === 'idle' ? begin : null,
  );

  const tap = wide ? 'Click' : 'Tap';
  const stopTalking = () => {
    cancel();
    onCancel?.();
  };

  if (phase === 'recording' || phase === 'saving') {
    const place = [wide ? book.title : null, chapterLabel(chapterOf(book))]
      .filter(Boolean)
      .join(', ');
    return (
      <View style={styles.panel}>
        <View style={styles.top}>
          <GlassButton
            icon="close"
            label="Cancel"
            iconOnly={!wide}
            onPress={stopTalking}
          />
          {place !== '' && (
            <View style={styles.place}>
              <Text weight="semibold" color="#FFFFFF" numberOfLines={1}>
                {place}
              </Text>
            </View>
          )}
        </View>
        <View style={styles.middle}>
          {/* The hint helps people start, then leaves them alone */}
          <Text
            size="title"
            weight="medium"
            color="#FFFFFF"
            style={[styles.centred, { opacity: recorder.seconds < 4 ? 1 : 0.55 }]}
          >
            What stuck with you?
          </Text>
          <Levels levels={recorder.levels} />
          <Text
            size="display"
            weight="medium"
            color="#FFFFFF"
            role="timer"
            style={styles.time}
          >
            {clock(recorder.seconds)}
          </Text>
          <RoundButton
            label="Stop and save"
            size={104}
            disabled={phase === 'saving'}
            onPress={finish}
          >
            <View style={[styles.stop, { backgroundColor: theme.silk[3] }]} />
          </RoundButton>
          <Text weight="medium" color="#FFFFFF" aria-live="polite" style={styles.centred}>
            {recorder.secondsLeft !== null
              ? `${recorder.secondsLeft} seconds left`
              : `${tap} when you are done`}
          </Text>
        </View>
      </View>
    );
  }

  const message = {
    idle: tooShort
      ? 'That was very short. Say a little more.'
      : wide && Platform.OS === 'web'
        ? 'Click to talk, or press Space'
        : `${tap} and talk, in your language`,
    asking: 'Please allow the microphone. Blurt listens only while you talk.',
    refused:
      Platform.OS === 'web'
        ? 'Blurt cannot hear you. Allow the microphone in the address bar, then try again.'
        : 'Blurt cannot hear you. Allow the microphone in Settings, then try again.',
    broken: 'The microphone did not start. Check that it is connected, then try again.',
  }[phase];

  return (
    <View style={styles.panel}>
      <View style={styles.top}>
        {onCancel && (
          <GlassButton
            icon="close"
            label="Close"
            iconOnly={!wide}
            onPress={stopTalking}
          />
        )}
        {top}
      </View>
      <View style={styles.middle}>
        <Text
          role="heading"
          size={wide ? 'hero' : 'display'}
          weight="medium"
          color="#FFFFFF"
          style={styles.centred}
        >
          What stuck with you?
        </Text>
        <RoundButton
          label="Start talking"
          size={wide ? 148 : 132}
          disabled={phase === 'asking'}
          onPress={begin}
        >
          <Icon name="mic" size={60} strokeWidth={1.9} color={theme.silk[3]} />
        </RoundButton>
        <Text weight="medium" color="#FFFFFF" aria-live="polite" style={styles.message}>
          {message}
        </Text>
        {phase === 'refused' && Platform.OS !== 'web' && (
          <GlassButton label="Open Settings" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </View>
  );
}

/** Moves with the voice, so people can see that Blurt hears them */
function Levels({ levels }: { levels: number[] }) {
  const quiet = Array<number>(Math.max(0, LEVELS_SHOWN - levels.length)).fill(0);
  return (
    <View style={styles.levels} aria-hidden>
      {[...quiet, ...levels].map((level, index) => (
        <View key={index} style={[styles.level, { height: 6 + level * 82 }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1 },
  top: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
  },
  place: {
    flexShrink: 1,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
    // Dark enough for white words on the light part of the silk
    backgroundColor: 'rgba(0, 0, 0, 0.34)',
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xl,
    paddingVertical: space.xl,
  },
  centred: { textAlign: 'center' },
  message: { textAlign: 'center', maxWidth: 380 },
  time: { fontVariant: ['tabular-nums'] },
  stop: { width: 36, height: 36, borderRadius: radius.sm },
  levels: { height: 88, flexDirection: 'row', alignItems: 'center', gap: 4 },
  level: { width: 4, borderRadius: 4, backgroundColor: '#FFFFFF' },
});
