import Svg, { Path } from 'react-native-svg';

/** Drawn on a 24 by 24 grid, from the wireframes. Add new ones here */
const paths = {
  home: 'M3.5 11L12 3.5l8.5 7.5M5.5 9.5V20.5h13V9.5',
  journal:
    'M5 4.5A2.5 2.5 0 0 1 7.5 2H19v17H7.5A2.5 2.5 0 0 0 5 21.5zM5 21.5A2.5 2.5 0 0 0 7.5 22H19v-3',
  mic: 'M12 2.5a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0v-6a3 3 0 0 1 3-3zM5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7',
  circle:
    'M4.8 9a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0M13.9 10a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M2.5 19.5c.4-3.6 2.6-5.5 5.5-5.5s5.1 1.9 5.5 5.5M15.5 15c3 0 5 1.5 5.5 4.5',
  you: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 21c.6-4.6 3.5-7 7.5-7s6.9 2.4 7.5 7',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  next: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z',
  find: 'M4.5 11a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M16 16l5 5',
  replay: 'M4.5 12a7.5 7.5 0 1 0 2.5-5.600M7 2.5v4.5h4.5',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14M16 5v14',
  share: 'M12 15V3.5M7.5 8L12 3.500L16.500 8M5 13v7.500h14V13',
  bin: 'M4 7h16M9.5 7V4h5v3M6.5 7l1 13h9l1-13',
} as const;

export type IconName = keyof typeof paths;

type Props = { name: IconName; color: string; size?: number; strokeWidth?: number };

/** Decoration only. The button around it carries the label for screen readers */
export function Icon({ name, color, size = 24, strokeWidth = 2.2 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
