import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';
import { formatDays, formatUsd, perDayCents, perGbCents, type Plan } from '../domain/plans';

interface PlanCardProps {
  plan: Plan;
  lowestPerDay: boolean;
  /** From /pay/popular (live). */
  popular: boolean;
  onBuy: (plan: Plan) => void;
}

export function PlanCard({ plan, lowestPerDay, popular, onBuy }: PlanCardProps) {
  const { colors } = useAppTheme();
  const perDay = perDayCents(plan);
  const perGb = perGbCents(plan);
  const [value, unit] = plan.data.unlimited ? ['∞', 'Unlimited'] : splitData(plan.data.label);

  return (
    <Card style={[styles.card, plan.featured && { borderColor: colors.accent, borderWidth: 2 }]}>
      <View style={styles.top}>
        <View style={[styles.chip, { backgroundColor: colors.accent }]} accessibilityElementsHidden>
          <View style={[styles.contact, { borderColor: colors.accentStrong }]} />
        </View>
        <Badge label={formatDays(plan.days)} />
      </View>
      <View style={styles.hero}>
        <AppText variant="display">{value}</AppText>
        <AppText variant="subheading" color="textMuted">
          {unit}
        </AppText>
      </View>
      {plan.data.includesVoice ? (
        <AppText variant="caption" color="textMuted" numberOfLines={2}>
          {plan.data.label}
        </AppText>
      ) : null}
      <View style={styles.meta}>
        {perDay !== null ? (
          <AppText variant="small">
            {formatUsd(perDay)} <AppText variant="small" color="textMuted">per day</AppText>
          </AppText>
        ) : null}
        {perGb !== null ? (
          <AppText variant="caption" color="textMuted">
            {formatUsd(perGb)} / GB
          </AppText>
        ) : null}
        <View style={styles.badges}>
          {popular ? <Badge label="Most popular" tone="accent" /> : null}
          {lowestPerDay ? <Badge label="Lowest per day" tone="success" /> : null}
        </View>
      </View>
      <Button
        label={`${formatUsd(plan.listedPriceCents)} · Buy`}
        variant={plan.featured ? 'accent' : 'primary'}
        size="sm"
        accessibilityLabel={`Buy ${plan.data.label} for ${formatDays(plan.days)}, ${formatUsd(plan.listedPriceCents)}`}
        onPress={() => onBuy(plan)}
      />
    </Card>
  );
}

function splitData(label: string): [string, string] {
  const match = /^([\d.]+)\s*(GB|MB)/i.exec(label);
  return match ? [match[1], match[2].toUpperCase()] : [label, ''];
}

const styles = StyleSheet.create({
  card: { flexBasis: '47%', flexGrow: 1, gap: spacing.sm, padding: spacing.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chip: { width: 28, height: 22, borderRadius: radius.sm / 2, alignItems: 'center', justifyContent: 'center' },
  contact: { width: 14, height: 10, borderWidth: 1, borderRadius: 2 },
  hero: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs },
  meta: { gap: spacing.xxs, flexGrow: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
});
