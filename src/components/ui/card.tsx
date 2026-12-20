import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { cardShadow, radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

interface CardProps extends ViewProps {
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  tone?: 'surface' | 'accent' | 'muted';
}

export function Card({ onPress, padded = true, tone = 'surface', style, children, accessibilityLabel, ...rest }: CardProps) {
  const { colors, isDark } = useAppTheme();
  const background = tone === 'accent' ? colors.accentSoft : tone === 'muted' ? colors.surfaceAlt : colors.surface;
  const base = [
    styles.card,
    padded && styles.padded,
    { backgroundColor: background, borderColor: colors.border },
    cardShadow(isDark),
    style,
  ];

  if (!onPress) {
    return (
      <View style={base} {...rest}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}
      {...rest}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  padded: { padding: spacing.lg },
});
