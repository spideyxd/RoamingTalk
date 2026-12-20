import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { maxContentWidth, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

interface ScreenProps extends ScrollViewProps {
  children: ReactNode;
  /** Large title for tab screens, which have no native header. Adds the top safe-area inset. */
  largeTitle?: string;
  largeSubtitle?: string;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Pinned below the scroll view (e.g. a pay button). */
  footer?: ReactNode;
}

export function Screen({
  children,
  largeTitle,
  largeSubtitle,
  refreshing,
  onRefresh,
  footer,
  contentContainerStyle,
  ...rest
}: ScreenProps) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScrollView
        contentInsetAdjustmentBehavior={largeTitle ? 'never' : 'automatic'}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={onRefresh ? <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} /> : undefined}
        contentContainerStyle={[styles.content, largeTitle ? { paddingTop: insets.top + spacing.lg } : null, contentContainerStyle]}
        {...rest}>
        <View style={styles.inner}>
          {largeTitle ? (
            <View style={styles.titleBlock}>
              <AppText variant="display" accessibilityRole="header">
                {largeTitle}
              </AppText>
              {largeSubtitle ? (
                <AppText variant="body" color="textMuted">
                  {largeSubtitle}
                </AppText>
              ) : null}
            </View>
          ) : null}
          {children}
        </View>
      </ScrollView>
      {footer}
    </View>
  );
}

export function ScreenFooter({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.footer,
        { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: insets.bottom + spacing.md },
      ]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxxl * 2 },
  inner: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: spacing.xl },
  titleBlock: { gap: spacing.xs },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
