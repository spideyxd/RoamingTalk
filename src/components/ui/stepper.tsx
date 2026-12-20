import { Pressable, StyleSheet, View } from 'react-native';

import { minTouchTarget, radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';
import { AppText } from './app-text';

interface StepperProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
}

export function Stepper({ label, value, onChange, min = 0, max = 100, step = 1, format = String }: StepperProps) {
  const { colors } = useAppTheme();
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const buttonStyle = [styles.button, { borderColor: colors.border, backgroundColor: colors.surface }];

  return (
    <View
      style={styles.row}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(clamp(value + (e.nativeEvent.actionName === 'increment' ? step : -step)))}>
      <AppText style={styles.label}>{label}</AppText>
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no"
        disabled={value <= min}
        onPress={() => onChange(clamp(value - step))}
        style={[buttonStyle, value <= min && styles.disabled]}>
        <AppText variant="heading">−</AppText>
      </Pressable>
      <AppText variant="bodyStrong" style={styles.value}>
        {format(value)}
      </AppText>
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no"
        disabled={value >= max}
        onPress={() => onChange(clamp(value + step))}
        style={[buttonStyle, value >= max && styles.disabled]}>
        <AppText variant="heading">+</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { flex: 1 },
  button: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  value: { minWidth: 72, textAlign: 'center' },
});
