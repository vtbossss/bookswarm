import { useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';

import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Notice } from '@/components/Notice';
import { Text } from '@/components/Text';
import type { Book, Entry } from '@/lib/api/types';
import { radius, space, tapTarget, useTheme } from '@/lib/theme';
import { useIsWide } from '@/lib/useIsWide';

import { lookFor, lookIds, looksIn } from './looks';
import { CARD_WIDTH, cardFrame, cardHeight, ShareCard, type Shape } from './ShareCard';
import { PICTURE_WIDTH, sharePicture } from './sharePicture';

/** A line or two. More would copy the book, and nobody reads a long card */
const LONGEST_LINE = 140;
const LONGEST_THOUGHT = 160;

export function CardMaker({ book, entry }: { book: Book; entry: Entry }) {
  const { theme } = useTheme();
  const wide = useIsWide();
  const card = useRef<HostInstance>(null);
  const [line, setLine] = useState('');
  const [thought, setThought] = useState(
    (entry.takeaways[0] ?? entry.transcript_shown).slice(0, LONGEST_THOUGHT),
  );
  const [lookId, setLookId] = useState(() => lookFor(entry.mood));
  const [shape, setShape] = useState<Shape>('tall');
  const [state, setState] = useState<'ready' | 'working' | 'downloaded' | 'failed'>(
    'ready',
  );
  const looks = looksIn(theme);
  const empty = !line.trim() && !thought.trim();

  const share = async () => {
    if (!card.current) return;
    setState('working');
    try {
      const height = Math.round((cardHeight(shape) * PICTURE_WIDTH) / CARD_WIDTH);
      const result = await sharePicture(card.current, height);
      setState(result === 'downloaded' ? 'downloaded' : 'ready');
    } catch {
      setState('failed');
    }
  };

  return (
    <View style={[styles.maker, wide && styles.side]}>
      <View style={cardFrame}>
        <ShareCard
          ref={card}
          book={book}
          line={line.trim()}
          thought={thought.trim()}
          look={looks[lookId]}
          shape={shape}
        />
      </View>
      <View style={[styles.choices, wide && styles.fill]}>
        <Label>A line from the book, if you want</Label>
        <Field
          aria-label="A line from the book, if you want"
          placeholder="Any line that stayed with you?"
          multiline
          maxLength={LONGEST_LINE}
          value={line}
          onChangeText={setLine}
        />
        <Label>Your thought</Label>
        <Field
          aria-label="Your thought"
          multiline
          maxLength={LONGEST_THOUGHT}
          value={thought}
          onChangeText={setThought}
        />
        <Label>Look</Label>
        <View role="radiogroup" aria-label="Look" style={styles.row}>
          {lookIds.map((id) => (
            <Choice
              key={id}
              label={looks[id].name}
              chosen={id === lookId}
              onChoose={() => setLookId(id)}
            />
          ))}
        </View>
        <Label>Shape</Label>
        <View role="radiogroup" aria-label="Shape" style={styles.row}>
          <Choice
            label="Tall, for stories"
            chosen={shape === 'tall'}
            onChoose={() => setShape('tall')}
          />
          <Choice
            label="Square, for posts"
            chosen={shape === 'square'}
            onChoose={() => setShape('square')}
          />
        </View>
        {state === 'failed' && (
          <Notice>The picture did not work this time. Please try again.</Notice>
        )}
        <Button
          icon="share"
          label={state === 'working' ? 'Making your picture' : 'Share'}
          disabled={empty || state === 'working'}
          onPress={() => void share()}
        />
        {state === 'downloaded' && (
          <Text role="status" color={theme.muted}>
            The picture is in your downloads.
          </Text>
        )}
      </View>
    </View>
  );
}

function Label({ children }: { children: string }): ReactNode {
  const { theme } = useTheme();
  return (
    <Text size="small" weight="semibold" color={theme.muted}>
      {children}
    </Text>
  );
}

type ChoiceProps = { label: string; chosen: boolean; onChoose: () => void };

function Choice({ label, chosen, onChoose }: ChoiceProps) {
  const { theme } = useTheme();
  return (
    <Pressable
      role="radio"
      aria-checked={chosen}
      onPress={onChoose}
      style={[
        styles.choice,
        {
          borderColor: chosen ? theme.accent : theme.line,
          backgroundColor: chosen ? theme.tint : theme.card,
        },
      ]}
    >
      <Text weight="semibold" color={chosen ? theme.accent : theme.ink}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  maker: { gap: space.xl, alignItems: 'center' },
  side: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xxl },
  fill: { flex: 1 },
  choices: { alignSelf: 'stretch', gap: space.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  choice: {
    minHeight: tapTarget,
    paddingHorizontal: space.lg,
    borderWidth: 2,
    borderRadius: radius.md,
    justifyContent: 'center',
  },
});
