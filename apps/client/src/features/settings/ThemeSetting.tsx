import { StyleSheet, View } from 'react-native';

import { Option, OptionGroup } from '@/components/Option';
import { radius, themeIds, themes, useTheme } from '@/lib/theme';

import { Setting } from './Setting';

export function ThemeSetting() {
  const { theme, themeId, setThemeId } = useTheme();
  return (
    <Setting title="Theme" value={theme.name}>
      <OptionGroup label="Theme">
        {themeIds.map((id) => (
          <Option
            key={id}
            label={themes[id].name}
            chosen={id === themeId}
            onChoose={() => setThemeId(id)}
          >
            <View style={styles.swatches}>
              {themes[id].silk.map((color) => (
                <View key={color} style={[styles.swatch, { backgroundColor: color }]} />
              ))}
            </View>
          </Option>
        ))}
      </OptionGroup>
    </Setting>
  );
}

const styles = StyleSheet.create({
  swatches: { flexDirection: 'row', borderRadius: radius.sm, overflow: 'hidden' },
  swatch: { width: 16, height: 32 },
});
