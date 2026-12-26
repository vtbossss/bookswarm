import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Notice } from '@/components/Notice';
import { Sheet } from '@/components/Sheet';
import { Text } from '@/components/Text';
import { deleteMyData } from '@/lib/deleteMyData';
import { space, useTheme } from '@/lib/theme';

export function YourData({ onDeleted }: { onDeleted: () => void }) {
  const { theme } = useTheme();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = () => {
    setFailed(false);
    deleteMyData().then(
      () => {
        setAsking(false);
        onDeleted();
      },
      () => setFailed(true),
    );
  };

  return (
    <Card>
      <Text weight="semibold">Your voice and your data</Text>
      <Text color={theme.muted}>
        Blurt sends your recording to Sarvam AI, which turns it into words. When the words
        are saved, Blurt deletes the recording. Your books and your journal stay on this
        device.
      </Text>
      <View style={styles.start}>
        <Button kind="soft" label="Delete my data" onPress={() => setAsking(true)} />
      </View>
      <Sheet title="Delete everything?" open={asking} onClose={() => setAsking(false)}>
        <Text>
          This deletes every book, entry and recording from this device. Nobody can bring
          them back.
        </Text>
        {failed && <Notice>That did not work. Please try again.</Notice>}
        <Button label="Delete everything" onPress={remove} />
        <Button kind="plain" label="Keep my data" onPress={() => setAsking(false)} />
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  start: { alignItems: 'flex-start', paddingTop: space.sm },
});
