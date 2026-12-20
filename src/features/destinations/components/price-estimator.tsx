import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SelectField } from '@/components/ui/select-field';
import { SliderField } from '@/components/ui/slider-field';
import { useHomeCalculatorConfig, usePlans } from '@/features/content/hooks/use-content';
import type { HomeCalculatorConfig } from '@/features/content/types/content';
import { estimatePlan, shortfallMessage } from '../domain/price-estimator';
import { formatDays, formatUsd, toPlan } from '../domain/plans';
import { spacing } from '@/theme/tokens';

/** The website's "Find your eSIM" card: country + days + data → the matching plan and its price. */
export function PriceEstimator() {
  const config = useHomeCalculatorConfig();
  if (!config.data) return null;
  return <PriceEstimatorCard config={config.data} />;
}

function PriceEstimatorCard({ config }: { config: HomeCalculatorConfig }) {
  const router = useRouter();
  const [slug, setSlug] = useState(config.countries[0].slug);
  const [days, setDays] = useState(config.days.value);
  const [gb, setGb] = useState(config.gb.value);

  const country = config.countries.find((c) => c.slug === slug) ?? config.countries[0];
  const planRows = usePlans(country.slug);
  const plans = useMemo(() => (planRows.data ?? []).map(toPlan), [planRows.data]);
  const estimate = useMemo(() => estimatePlan(plans, { gb, days }), [plans, gb, days]);
  const note = estimate ? shortfallMessage(estimate, country.name, { gb, days }) : null;

  const options = useMemo(
    () => config.countries.map((c) => ({ value: c.slug, label: `${c.flag} ${c.name}`.trim() })),
    [config.countries],
  );

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <AppText variant="caption" color="textMuted">
            YOUR NEXT TRIP
          </AppText>
          <AppText variant="heading" accessibilityRole="header">
            Find your eSIM
          </AppText>
        </View>
        <Badge label="Listed price" tone="accent" />
      </View>

      <SelectField
        label="Country"
        placeholder="Choose a country…"
        searchPlaceholder="Search a country"
        options={options}
        value={country.slug}
        onChange={setSlug}
      />
      <SliderField label="Days in the trip" value={days} onChange={setDays} min={config.days.min} max={config.days.max} />
      <SliderField
        label="Data"
        value={gb}
        onChange={setGb}
        min={config.gb.min}
        max={config.gb.max}
        format={(v) => `${v} GB`}
      />

      {estimate ? (
        <>
          <View style={styles.summary} accessibilityLiveRegion="polite">
            <View style={styles.flex}>
              <AppText variant="bodyStrong">
                {country.name} · {estimate.plan.data.unlimited ? 'Unlimited' : estimate.plan.data.label} ·{' '}
                {formatDays(estimate.plan.days)}
              </AppText>
              {country.network ? (
                <AppText variant="small" color="textMuted">
                  {country.network}
                </AppText>
              ) : null}
            </View>
            <View style={styles.price}>
              <AppText variant="price">{formatUsd(estimate.plan.listedPriceCents)}</AppText>
              <AppText variant="caption" color="textMuted">
                ≈ {formatUsd(estimate.perDayCents)} a day
              </AppText>
            </View>
          </View>
          {note ? (
            <AppText variant="small" color="warn" accessibilityRole="alert">
              {note}
            </AppText>
          ) : null}
          <Button
            label="Get this eSIM"
            variant="accent"
            accessibilityLabel={`Get ${estimate.plan.data.label} for ${formatDays(estimate.plan.days)} in ${country.name}, ${formatUsd(estimate.plan.listedPriceCents)}`}
            onPress={() =>
              router.push({
                pathname: '/checkout/[slug]/[packageId]',
                params: { slug: country.slug, packageId: estimate.plan.packageId },
              })
            }
          />
        </>
      ) : planRows.isPending ? null : (
        <AppText variant="small" color="textMuted">
          No plans are listed for {country.name} right now.
        </AppText>
      )}

      <Button
        label={`All plans for ${country.name}`}
        variant="ghost"
        size="sm"
        onPress={() => router.push({ pathname: '/destination/[slug]', params: { slug: country.slug } })}
      />
      <AppText variant="caption" color="textMuted">
        The live price is confirmed at checkout before you pay.
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  flex: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  price: { alignItems: 'flex-end' },
});
