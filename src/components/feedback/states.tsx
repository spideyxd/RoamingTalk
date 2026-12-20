import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View, type DimensionValue } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import { radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

interface StateProps {
  title: string;
  message?: string;
  icon?: IconName;
  actionLabel?: string;
  onAction?: () => void;
}

function StateView({ title, message, icon, actionLabel, onAction }: StateProps) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.state}>
      {icon ? <Icon name={icon} size={36} color={colors.textMuted} /> : null}
      <AppText variant="subheading" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="small" color="textMuted" align="center">
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? <Button label={actionLabel} variant="secondary" onPress={onAction} /> : null}
    </View>
  );
}

export function EmptyState(props: StateProps) {
  return <StateView icon="search" {...props} />;
}

export function ErrorState({ title = 'Something went wrong', ...rest }: Partial<StateProps> & { message: string }) {
  return <StateView icon="warning" title={title} actionLabel={rest.onAction ? 'Try again' : undefined} {...rest} />;
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.state} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.textMuted} />
    </View>
  );
}

/** Pulsing placeholder block for skeleton layouts. */
export function Skeleton({ width = '100%', height = 16 }: { width?: DimensionValue; height?: number }) {
  const { colors } = useAppTheme();
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height, opacity, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt }}
    />
  );
}

export function SkeletonList({ rows = 6 }: { rows?: number }) {
  return (
    <View style={styles.skeletonList} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <Skeleton width={32} height={32} />
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Skeleton width="60%" />
            <Skeleton width="35%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxl },
  skeletonList: { gap: spacing.lg, padding: spacing.lg },
  skeletonRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
});
