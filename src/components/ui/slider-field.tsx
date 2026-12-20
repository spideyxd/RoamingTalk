import { Host, Slider } from '@expo/ui';
import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';
import { AppText } from './app-text';

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Shown next to the label, e.g. "7" or "5 GB". */
  format?: (value: number) => string;
}

/** Labelled native slider (SwiftUI on iOS, Jetpack Compose on Android) with whole-number steps. */
export function SliderField({ label, value, onChange, min, max, step = 1, format = String }: SliderFieldProps) {
  const { colors, isDark } = useAppTheme();
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <AppText variant="smallStrong" style={styles.label}>
          {label}
        </AppText>
        <AppText variant="bodyStrong" accessibilityLiveRegion="polite">
          {format(value)}
        </AppText>
      </View>
      <Host
        matchContents={{ vertical: true }}
        seedColor={colors.accent}
        colorScheme={isDark ? 'dark' : 'light'}
        style={styles.host}>
        <Slider
          value={value}
          min={min}
          max={max}
          step={step}
          onValueChange={(next) => {
            const rounded = Math.min(max, Math.max(min, Math.round(next / step) * step));
            if (rounded !== value) onChange(rounded);
          }}
        />
      </Host>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  header: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  label: { flex: 1 },
  host: { width: '100%' },
});
