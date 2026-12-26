import type { Mood } from '@/lib/api/types';
import type { Theme } from '@/lib/theme';

export type LookId = 'tense' | 'romantic' | 'classic';

export type Look = {
  name: string;
  /** A gradient from top to bottom. The same colour twice makes it flat */
  background: readonly [string, string, string];
  words: string;
  thought: string;
  /** The line under the words */
  line: string;
};

/** How a card can look. Tense and Romantic follow the theme, and Classic is always paper */
export const looksIn = ({ silk }: Theme): Record<LookId, Look> => ({
  tense: {
    name: 'Tense',
    background: [silk[1], silk[3], silk[4]],
    words: '#FFFFFF',
    thought: '#FFFFFF',
    line: 'rgba(255, 255, 255, 0.4)',
  },
  romantic: {
    name: 'Romantic',
    background: [silk[0], silk[0], silk[0]],
    words: silk[4],
    thought: silk[4],
    line: silk[1],
  },
  classic: {
    name: 'Classic',
    background: ['#FAF3E3', '#FAF3E3', '#FAF3E3'],
    words: '#2B1D12',
    thought: '#6B4A2E',
    line: '#D9C7A4',
  },
});

export const lookIds: LookId[] = ['tense', 'romantic', 'classic'];

/** Which look fits what they said. They can always change it */
export function lookFor(mood: Mood): LookId {
  if (mood === 'tense' || mood === 'sad' || mood === 'curious') return 'tense';
  if (mood === 'romantic' || mood === 'happy' || mood === 'funny') return 'romantic';
  return 'classic';
}
