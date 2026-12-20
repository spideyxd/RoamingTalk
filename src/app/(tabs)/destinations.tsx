import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState, ErrorState, SkeletonList } from '@/components/feedback/states';
import { AppText } from '@/components/ui/app-text';
import { ListDivider } from '@/components/ui/list-row';
import { SearchBar } from '@/components/ui/search-bar';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CatalogRow } from '@/features/content/components/catalog-row';
import { useCatalog, useCatalogSearch } from '@/features/content/hooks/use-content';
import type { CatalogEntry, CatalogKind } from '@/features/content/types/content';
import { hrefForSitePath } from '@/features/content/utils/site-links';
import { maxContentWidth, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

type Filter = 'countries' | 'regions' | 'cities' | 'guides';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'countries', label: 'Countries' },
  { value: 'regions', label: 'Regional' },
  { value: 'cities', label: 'Cities' },
  { value: 'guides', label: 'With a guide' },
];

const DESTINATION_KINDS: CatalogKind[] = ['country', 'region', 'city'];

function applyFilter(entries: CatalogEntry[], filter: Filter): CatalogEntry[] {
  switch (filter) {
    case 'countries':
      return entries.filter((e) => e.kind === 'country');
    case 'regions':
      return entries.filter((e) => e.kind === 'region');
    case 'cities':
      return entries.filter((e) => e.kind === 'city');
    case 'guides':
      return entries.filter((e) => e.badge !== null);
  }
}

export default function DestinationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('countries');
  const all = useCatalog(DESTINATION_KINDS);
  const search = useCatalogSearch(query, DESTINATION_KINDS);

  const searching = query.trim().length > 0;
  const data = useMemo(
    () => (searching ? (search.data ?? []) : applyFilter(all.data ?? [], filter)),
    [searching, search.data, all.data, filter],
  );

  const onPress = useCallback((entry: CatalogEntry) => router.push(hrefForSitePath(entry.path)), [router]);
  const renderItem = useCallback(
    ({ item }: { item: CatalogEntry }) => <CatalogRow entry={item} onPress={onPress} />,
    [onPress],
  );

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
      <AppText variant="display" accessibilityRole="header">
        Destinations
      </AppText>
      <AppText color="textMuted">
        Every country we can serve. A flag without a guide says so — the rules come first, the plan second.
      </AppText>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Find a country or city" />
      {!searching ? (
        <SegmentedControl options={FILTERS} value={filter} onChange={setFilter} accessibilityLabel="Filter destinations" />
      ) : null}
    </View>
  );

  if (all.isError) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        {header}
        <ErrorState message="The destination list could not be read from this device." onAction={() => void all.refetch()} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="never"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={data}
      keyExtractor={(item) => item.path}
      renderItem={renderItem}
      ItemSeparatorComponent={ListDivider}
      ListHeaderComponent={header}
      ListEmptyComponent={
        all.isPending ? (
          <SkeletonList />
        ) : (
          <EmptyState
            title="No destination found"
            message="Try the country name in English, or a nearby city."
          />
        )
      }
      contentContainerStyle={styles.content}
      initialNumToRender={20}
      windowSize={11}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  content: { paddingBottom: spacing.xxxl * 2, maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
});
