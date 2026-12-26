import { Card } from './Card';
import { Text } from './Text';
import { useTheme } from '@/lib/theme';

/** Holds the place of a screen until its phase is built. Delete it after phase 10 */
export function ComingSoon({ phase, children }: { phase: number; children: string }) {
  const { theme } = useTheme();
  return (
    <Card>
      <Text>{children}</Text>
      <Text size="small" color={theme.muted}>
        {`Coming in phase ${phase}`}
      </Text>
    </Card>
  );
}
