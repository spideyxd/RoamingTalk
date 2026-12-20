import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { EmptyState, SkeletonList } from '@/components/feedback/states';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ListDivider } from '@/components/ui/list-row';
import { SearchBar } from '@/components/ui/search-bar';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CatalogRow } from '@/features/content/components/catalog-row';
import { useCatalog, usePageList } from '@/features/content/hooks/use-content';
import type { CatalogEntry } from '@/features/content/types/content';
import { normalizeSearch } from '@/features/content/utils/search';
import { hrefForSitePath, pageHref } from '@/features/content/utils/site-links';
import { brandLabel, brandsOf, deviceBrand } from '@/features/devices/domain/brands';
import { maxContentWidth, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/use-app-theme';

export default function DevicesScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const devices = useCatalog(['device']);
  const hubs = usePageList('devices');
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('all');

  const brandOptions = useMemo(
    () => [{ value: 'all', label: 'All' }, ...brandsOf(devices.data ?? []).map((b) => ({ value: b, label: brandLabel(b) }))],
    [devices.data],
  );
  const guides = useMemo(
    () => (hubs.data ?? []).filter((p) => p.path.split('/').filter(Boolean).length === 2),
    [hubs.data],
  );
  const list = useMemo(() => {
    const q = normalizeSearch(query).replace(/\s/g, '');
    return (devices.data ?? []).filter(
      (d) =>
        (brand === 'all' || deviceBrand(d.path) === brand) &&
        (!q || normalizeSearch(d.name).replace(/\s/g, '').includes(q)),
    );
  }, [devices.data, brand, query]);

  const onPress = useCallback((entry: CatalogEntry) => router.push(hrefForSitePath(entry.path)), [router]);

  return (
    <FlatList
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={list}
      keyExtractor={(item) => item.path}
      renderItem={({ item }) => <CatalogRow entry={item} onPress={onPress} />}
      ItemSeparatorComponent={ListDivider}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <View style={styles.header}>
          <AppText color="textMuted">
            The verdict per model with the maker’s caveats. The check in Settings beats any list: an “Add eSIM” entry
            means the phone takes one.
          </AppText>
          <Button label="How to tell if your phone has eSIM" variant="secondary" icon="book" onPress={() => router.push(pageHref('/devices/'))} />
          <View style={styles.wrap}>
            {guides.map((g) => (
              <Button
                key={g.path}
                label={g.title.split(/[:—?]/)[0].trim()}
                variant="secondary"
                size="sm"
                onPress={() => router.push(pageHref(g.path))}
              />
            ))}
          </View>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Search a model, e.g. Galaxy S24" />
          <SegmentedControl options={brandOptions} value={brand} onChange={setBrand} accessibilityLabel="Brand" />
        </View>
      }
      ListEmptyComponent={
        devices.isPending ? <SkeletonList /> : <EmptyState title="No model found" message="Check the spelling, or pick All." />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.md, padding: spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  content: { paddingBottom: spacing.xxxl * 2, maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
});
