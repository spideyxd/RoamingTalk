import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { EmptyState, LoadingState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ListDivider, ListRow } from '@/components/ui/list-row';
import { SectionHeader } from '@/components/ui/section-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { usePopularPackages } from '@/features/checkout/hooks/use-checkout';
import { ContentArticle } from '@/features/content/components/content-article';
import {
  useCatalogEntry,
  useDestinationFacts,
  useLastSync,
  usePage,
  usePageList,
  usePlans,
} from '@/features/content/hooks/use-content';
import { formatCheckedDate } from '@/features/content/utils/dates';
import { hrefForSitePath } from '@/features/content/utils/site-links';
import { PlanCard } from '@/features/destinations/components/plan-card';
import { destinationName } from '@/features/destinations/domain/destination';
import {
  DAY_RANGE_OPTIONS,
  groupPlans,
  lowestPerDayId,
  toPlan,
  type DayRange,
  type Plan,
} from '@/features/destinations/domain/plans';
import { spacing } from '@/theme/tokens';

/** A page body this short is only the plan listing, not a written guide. */
const MIN_GUIDE_LENGTH = 200;

export default function DestinationScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const path = `/destinations/${slug}/`;
  const page = usePage(path);
  const entry = useCatalogEntry(path);
  const planRows = usePlans(slug);
  const facts = useDestinationFacts(slug);
  const lastSync = useLastSync();
  const spokes = usePageList('destinations', path);
  const [range, setRange] = useState<DayRange>('all');

  const plans = useMemo(() => (planRows.data ?? []).map(toPlan), [planRows.data]);
  const groups = useMemo(() => groupPlans(plans, range), [plans, range]);
  const cheapestPerDay = useMemo(() => lowestPerDayId(plans), [plans]);
  const popular = usePopularPackages(plans[0]?.cc);
  const popularIds = useMemo(() => new Set(popular.data ?? []), [popular.data]);

  const name = destinationName(entry.data ?? null, page.data ?? null, slug);
  const hasGuide = (page.data?.body.length ?? 0) > MIN_GUIDE_LENGTH;
  const subPages = (spokes.data ?? []).filter((p) => p.path !== path);
  const dataOnly = plans.length > 0 && plans.every((p) => !p.data.includesVoice);

  const onBuy = (plan: Plan) =>
    router.push({ pathname: '/checkout/[slug]/[packageId]', params: { slug, packageId: plan.packageId } });

  if (page.isPending || planRows.isPending) return <LoadingState />;
  if (!page.data && plans.length === 0) {
    return (
      <Screen>
        <Stack.Screen options={{ title: name }} />
        <EmptyState title="Destination not found" message="It may have been renamed. Search the catalogue instead." actionLabel="All destinations" onAction={() => router.replace('/destinations')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />

      <View style={styles.header}>
        <AppText style={styles.flag} accessibilityElementsHidden>
          {entry.data?.flag || '🌐'}
        </AppText>
        <View style={styles.headerText}>
          <AppText variant="title" accessibilityRole="header">
            {name} eSIM
          </AppText>
          {facts.data?.network ? (
            <AppText variant="small" color="textMuted">
              {facts.data.network}
            </AppText>
          ) : null}
          <View style={styles.badges}>
            {entry.data?.badge === 'rules' ? <Badge label="Confirmed rule" tone="warn" /> : null}
            {hasGuide ? <Badge label="Guide published" tone="success" /> : <Badge label="No guide yet" />}
          </View>
        </View>
      </View>

      {facts.data?.coverage ? (
        <Banner
          tone="info"
          icon="globe"
          title={`Works in ${facts.data.coverage.count} countries on one profile`}
          message={facts.data.coverage.missing.length ? `Not covered: ${facts.data.coverage.missing.join(', ')}.` : undefined}
        />
      ) : null}
      {facts.data?.notCovered.map((note) => (
        <Banner key={note} tone="warn" title="Not covered" message={note} />
      ))}

      {plans.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Get the eSIM"
            subtitle={`Prices as listed ${lastSync.data ? `on ${formatCheckedDate(lastSync.data)}` : 'at the last update'}. The live price is confirmed before you pay.`}
          />
          <SegmentedControl options={DAY_RANGE_OPTIONS} value={range} onChange={setRange} accessibilityLabel="Trip length" />
          {groups.length === 0 ? (
            <AppText color="textMuted">No plans in this range. Try another trip length.</AppText>
          ) : (
            groups.map((group) => (
              <View key={group.label} style={styles.group}>
                {groups.length > 1 || group.label !== 'Plans' ? (
                  <AppText variant="subheading">{group.label}</AppText>
                ) : null}
                <View style={styles.grid}>
                  {group.plans.map((plan) => (
                    <PlanCard
                      key={plan.packageId}
                      plan={plan}
                      lowestPerDay={plan.packageId === cheapestPerDay}
                      popular={popularIds.has(plan.packageId)}
                      onBuy={onBuy}
                    />
                  ))}
                </View>
              </View>
            ))
          )}
          {dataOnly ? (
            <AppText variant="small" color="textMuted">
              Data only: the profile carries no phone number, your own stays as it is.
            </AppText>
          ) : null}
          {facts.data?.notes.map((note) => (
            <AppText key={note} variant="small" color="textMuted">
              {note}
            </AppText>
          ))}
          <View style={styles.row}>
            <Button label="Not sure of the size?" variant="secondary" size="sm" icon="calculator" onPress={() => router.push('/tools/data-calculator')} />
            <Button label="Will it work on my phone?" variant="secondary" size="sm" icon="phone" onPress={() => router.push('/tools/esim-check')} />
          </View>
        </View>
      ) : (
        <Banner tone="info" message="No plans are listed for this destination right now." />
      )}

      {subPages.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title={`More on ${name}`} />
          <Card padded={false}>
            {subPages.map((p, i) => (
              <View key={p.path}>
                {i > 0 ? <ListDivider /> : null}
                <ListRow title={p.title} subtitle={p.description} onPress={() => router.push(hrefForSitePath(p.path))} />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      {hasGuide && page.data ? (
        <ContentArticle page={page.data} />
      ) : (
        <Card tone="muted">
          <AppText variant="small" color="textMuted">
            There is no written guide for {name} yet. This page lists the plans we can serve; the general guides cover
            installation and activation.
          </AppText>
          <Button label="How to install an eSIM" variant="ghost" onPress={() => router.push('/learn')} />
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  flag: { fontSize: 44, lineHeight: 52 },
  headerText: { flex: 1, gap: spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  section: { gap: spacing.md },
  group: { gap: spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
