import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { SectionHeader } from '@/components/ui/section-header';
import { useIsOnline } from '@/core/network/use-is-online';
import { ContentArticle } from '@/features/content/components/content-article';
import { useCatalog, usePage } from '@/features/content/hooks/use-content';
import type { CatalogEntry } from '@/features/content/types/content';
import { hrefForSitePath, pageHref } from '@/features/content/utils/site-links';
import { PriceEstimator } from '@/features/destinations/components/price-estimator';
import { formatUsd } from '@/features/destinations/domain/plans';
import { PendingOrderBanner } from '@/features/orders/components/pending-order-banner';
import { minTouchTarget, radius, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

const QUICK_ACTIONS: { label: string; icon: IconName; path: string }[] = [
  { label: 'Will eSIM work on my phone?', icon: 'phone', path: '/tools/esim-check/' },
  { label: 'How much data will I need?', icon: 'calculator', path: '/tools/data-calculator/' },
  { label: 'What is an eSIM?', icon: 'sim', path: '/what-is-esim/' },
  { label: 'Find my order', icon: 'receipt', path: '/order/recover/' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const online = useIsOnline();
  const home = usePage('/');
  const catalog = useCatalog(['country', 'region']);

  const { traps, guides } = useMemo(() => {
    const entries = catalog.data ?? [];
    return {
      traps: entries.filter((e) => e.badge === 'rules'),
      guides: entries.filter((e) => e.badge === 'guide'),
    };
  }, [catalog.data]);

  const openEntry = (entry: CatalogEntry) => router.push(hrefForSitePath(entry.path));

  return (
    <Screen largeTitle="RoamingTalk" largeSubtitle="What a country’s rules do to your phone — dated, sourced, per country.">
      <Pressable
        accessibilityRole="search"
        accessibilityLabel="Find a country"
        onPress={() => router.push('/search')}
        style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Icon name="search" size={18} color={colors.textMuted} />
        <AppText color="textMuted">Find a country, phone or rule</AppText>
      </Pressable>

      {online === false ? (
        <Banner
          tone="warn"
          icon="wifiOff"
          title="You’re offline"
          message="Every guide and rule stays readable. Prices and checkout need a connection."
        />
      ) : null}

      <PendingOrderBanner />

      <PriceEstimator />

      <View style={styles.grid}>
        {QUICK_ACTIONS.map((action) => (
          <Card
            key={action.path}
            style={styles.action}
            accessibilityLabel={action.label}
            onPress={() => router.push(hrefForSitePath(action.path))}>
            <Icon name={action.icon} color={colors.accentStrong} size={24} />
            <AppText variant="smallStrong">{action.label}</AppText>
          </Card>
        ))}
      </View>

      {traps.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Countries with a confirmed trap"
            subtitle="Each one rests on the regulator’s own document."
            action={<Button label="All rules" variant="ghost" size="sm" onPress={() => router.push('/learn')} />}
          />
          <DestinationStrip entries={traps} onPress={openEntry} />
        </View>
      ) : null}

      {guides.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title="Published guides"
            subtitle={`${guides.length} countries with a written, dated guide.`}
            action={
              <Button label="All countries" variant="ghost" size="sm" onPress={() => router.push('/destinations')} />
            }
          />
          <DestinationStrip entries={guides} onPress={openEntry} />
        </View>
      ) : null}

      {home.data ? (
        <Card>
          <ContentArticle page={home.data} showTitle={false} />
        </Card>
      ) : null}

      <Button
        label="Editorial policy — how pages are sourced"
        variant="ghost"
        onPress={() => router.push(pageHref('/editorial-policy/'))}
      />
    </Screen>
  );
}

function DestinationStrip({ entries, onPress }: { entries: CatalogEntry[]; onPress: (e: CatalogEntry) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {entries.map((entry) => (
        <Card key={entry.path} style={styles.destCard} accessibilityLabel={entry.name} onPress={() => onPress(entry)}>
          <AppText variant="title" accessibilityElementsHidden>
            {entry.flag || '🌐'}
          </AppText>
          <AppText variant="smallStrong" numberOfLines={2}>
            {entry.name}
          </AppText>
          {entry.fromCents !== null ? (
            <AppText variant="caption" color="textMuted">
              from {formatUsd(entry.fromCents)}
            </AppText>
          ) : null}
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: minTouchTarget + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  action: { flexBasis: '46%', flexGrow: 1, gap: spacing.sm, minHeight: 96 },
  section: { gap: spacing.md },
  strip: { gap: spacing.md, paddingRight: spacing.lg },
  destCard: { width: 128, gap: spacing.xs, padding: spacing.md },
});
