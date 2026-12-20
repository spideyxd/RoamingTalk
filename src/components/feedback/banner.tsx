import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

export type BannerTone = 'info' | 'success' | 'warn' | 'danger';

interface BannerProps {
  tone?: BannerTone;
  title?: string;
  message?: string;
  children?: ReactNode;
  icon?: IconName;
}

export function Banner({ tone = 'info', title, message, children, icon }: BannerProps) {
  const { colors } = useAppTheme();
  const tones: Record<BannerTone, { bg: string; fg: string; icon: IconName }> = {
    info: { bg: colors.surfaceAlt, fg: colors.text, icon: 'info' },
    success: { bg: colors.successSoft, fg: colors.success, icon: 'check' },
    warn: { bg: colors.warnSoft, fg: colors.warn, icon: 'warning' },
    danger: { bg: colors.dangerSoft, fg: colors.danger, icon: 'cancel' },
  };
  const t = tones[tone];
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[styles.wrap, { backgroundColor: t.bg }]}>
      <Icon name={icon ?? t.icon} color={t.fg} size={20} />
      <View style={styles.texts}>
        {title ? (
          <AppText variant="smallStrong" style={{ color: t.fg }}>
            {title}
          </AppText>
        ) : null}
        {message ? <AppText variant="small">{message}</AppText> : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.md },
  texts: { flex: 1, gap: spacing.xs },
});
