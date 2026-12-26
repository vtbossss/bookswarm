import { lookIds, looksIn } from '@/features/sharing/looks';
import { themeIds, themes, type Theme } from '@/lib/theme';

/** How bright a colour is to the eye, from 0 to 1. From the WCAG rules */
function brightness(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: string, other: string): number {
  const [light, dark] = [brightness(one), brightness(other)].sort((a, b) => b - a) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

const READABLE = 4.5;

/** Every colour of words, with every surface that they stand on in the app */
const pairs: [words: keyof Theme, on: (keyof Theme)[]][] = [
  ['ink', ['background', 'card', 'tint']],
  ['muted', ['background', 'card', 'tint']],
  ['accent', ['background', 'card', 'tint']],
  ['onAccent', ['accent']],
];

const cases = themeIds.flatMap((id) =>
  pairs.flatMap(([words, surfaces]) =>
    surfaces.map((surface) => [themes[id].name, words, surface, id] as const),
  ),
);

test.each(cases)('%s: %s is readable on %s', (_name, words, surface, id) => {
  const theme = themes[id];
  expect(contrast(theme[words] as string, theme[surface] as string)).toBeGreaterThan(
    READABLE,
  );
});

test.each(themeIds)('%s: white is readable on the middle and end of the silk', (id) => {
  const { silk } = themes[id];
  expect(contrast('#FFFFFF', silk[3])).toBeGreaterThan(READABLE);
  expect(contrast('#FFFFFF', silk[4])).toBeGreaterThan(READABLE);
});

test.each(themeIds)('%s: shared cards are readable', (id) => {
  const looks = looksIn(themes[id]);
  for (const look of lookIds.map((lookId) => looks[lookId])) {
    // The words stand on the lower half of the card
    for (const background of look.background.slice(1)) {
      expect(contrast(look.words, background)).toBeGreaterThan(READABLE);
      expect(contrast(look.thought, background)).toBeGreaterThan(READABLE);
    }
  }
});
