import { useTheme } from '@/lib/theme';

import { Card } from './Card';
import { Text } from './Text';

/** Holds the place of a screen until it is built. Delete it after phase 10 */
export function ComingSoon({ children }: { children: string }) {
  const { theme } = useTheme();
  return (
    <Card>
      <Text>{children}</Text>
      <Text size="small" color={theme.muted}>
        Coming soon
      </Text>
    </Card>
  );
}
