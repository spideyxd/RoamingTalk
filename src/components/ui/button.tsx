import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { minTouchTarget, palette, radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';
import { AppText } from './app-text';
import { Icon, type IconName } from './icon';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: IconName;
  subtitle?: string;
  fullWidth?: boolean;
  size?: 'md' | 'sm';
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  icon,
  subtitle,
  fullWidth = false,
  size = 'md',
  ...rest
}: ButtonProps) {
  const { colors } = useAppTheme();
  const tones: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    accent: { bg: colors.accent, fg: palette.ink, border: colors.accent },
    secondary: { bg: colors.surface, fg: colors.text, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.link, border: 'transparent' },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
  };
  const tone = tones[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' && styles.small,
        { backgroundColor: tone.bg, borderColor: tone.border, opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1 },
        fullWidth && styles.fullWidth,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={tone.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} color={tone.fg} size={18} /> : null}
          <View style={styles.labels}>
            <AppText variant={size === 'sm' ? 'smallStrong' : 'bodyStrong'} style={{ color: tone.fg }}>
              {label}
            </AppText>
            {subtitle ? (
              <AppText variant="caption" style={{ color: tone.fg, opacity: 0.8 }}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouchTarget + 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: minTouchTarget - 8, paddingHorizontal: spacing.md, borderRadius: radius.sm },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  labels: { alignItems: 'center' },
});
