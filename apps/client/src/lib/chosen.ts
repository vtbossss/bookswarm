import { Platform } from 'react-native';

/**
 * Tells a screen reader which button in a row is the chosen one. A phone calls it
 * "selected". A browser allows only "pressed" on a button
 */
export function chosenButton(chosen: boolean) {
  return Platform.OS === 'web' ? { 'aria-pressed': chosen } : { 'aria-selected': chosen };
}
