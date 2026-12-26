import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { checkBackend, type BackendStatus } from '@/lib/api/health';
import { apiUrl } from '@/lib/api/client';
import { space, useTheme } from '@/lib/theme';

import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

const messages: Record<BackendStatus | 'checking', string> = {
  checking: 'Looking for the backend',
  ok: 'The backend is running',
  unwell: 'The backend is running, but it cannot reach its database',
  unreachable: 'The app cannot reach the backend',
};

/** Shows that the two halves can talk. For us, so it only shows while developing */
export function BackendCard() {
  const { theme } = useTheme();
  const [status, setStatus] = useState<BackendStatus | 'checking'>('checking');

  const check = useCallback(() => {
    checkBackend().then(setStatus);
  }, []);
  useEffect(check, [check]);

  const checkAgain = () => {
    setStatus('checking');
    check();
  };

  return (
    <Card>
      <Text weight="semibold" aria-live="polite">
        {messages[status]}
      </Text>
      <Text size="small" color={theme.muted}>
        {apiUrl}
      </Text>
      {(status === 'unreachable' || status === 'unwell') && (
        <View style={styles.action}>
          <Button kind="soft" label="Check again" onPress={checkAgain} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-start', paddingVertical: space.xs },
});
