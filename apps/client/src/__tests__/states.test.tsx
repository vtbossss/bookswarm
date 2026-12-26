import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { CatchCrash } from '@/components/Crash';
import { Loading } from '@/components/Loading';
import { Text } from '@/components/Text';
import { ThemeProvider } from '@/lib/theme';

// The router does not run in tests, and these screens do not use it
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: {} }));

test('a broken screen says that the words are safe, and another try can bring it back', async () => {
  const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
  let broken = true;
  function Fragile() {
    if (broken) throw new Error('broken');
    return <Text>Works again</Text>;
  }
  await render(
    <ThemeProvider initial="fever">
      <CatchCrash>
        <Fragile />
      </CatchCrash>
    </ThemeProvider>,
  );
  expect(screen.getByText(/still safe/)).toBeTruthy();

  broken = false;
  await fireEvent.press(screen.getByText('Try again'));
  expect(screen.getByText('Works again')).toBeTruthy();
  quiet.mockRestore();
});

test('loading words come only when it is slow', async () => {
  jest.useFakeTimers();
  await render(
    <ThemeProvider initial="fever">
      <Loading>Opening your journal</Loading>
    </ThemeProvider>,
  );
  expect(screen.queryByText('Opening your journal')).toBeNull();
  await act(async () => jest.advanceTimersByTime(500));
  expect(screen.getByText('Opening your journal')).toBeTruthy();
  jest.useRealTimers();
});
