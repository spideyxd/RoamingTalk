import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { EmptyState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { ListDivider, ListRow } from '@/components/ui/list-row';
import { SearchBar } from '@/components/ui/search-bar';
import { SectionHeader } from '@/components/ui/section-header';
import { CatalogRow } from '@/features/content/components/catalog-row';
import { useCatalogSearch, usePageSearch } from '@/features/content/hooks/use-content';
import type { PageSection } from '@/features/content/types/content';
import { hrefForSitePath } from '@/features/content/utils/site-links';

const SECTION_LABEL: Partial<Record<PageSection, string>> = {
  destinations: 'Destination',
  rules: 'Rule',
  guides: 'Guide',
  devices: 'Phone',
  reviews: 'Review',
  tools: 'Tool',
};

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const places = useCatalogSearch(query, ['country', 'region', 'city', 'device']);
  const pages = usePageSearch(query);
  const q = query.trim();
  const placeHits = q ? (places.data ?? []).slice(0, 12) : [];
  const pageHits = q.length > 1 ? (pages.data ?? []) : [];

  return (
    <Screen>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Country, city, phone or topic" autoFocus />
      {!q ? (
        <AppText color="textMuted">Search works offline across every destination, phone and guide.</AppText>
      ) : null}

      {placeHits.length > 0 ? (
        <View>
          <SectionHeader title="Destinations & phones" />
          <Card padded={false}>
            {placeHits.map((entry, i) => (
              <View key={entry.path}>
                {i > 0 ? <ListDivider /> : null}
                <CatalogRow entry={entry} onPress={(e) => router.replace(hrefForSitePath(e.path))} />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      {pageHits.length > 0 ? (
        <View>
          <SectionHeader title="In the guides" />
          <Card padded={false}>
            {pageHits.map((hit, i) => (
              <View key={hit.path}>
                {i > 0 ? <ListDivider /> : null}
                <ListRow
                  title={hit.title}
                  subtitle={`${SECTION_LABEL[hit.section] ?? 'Page'} · ${hit.snippet}`}
                  onPress={() => router.replace(hrefForSitePath(hit.path))}
                />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      {q && placeHits.length === 0 && pageHits.length === 0 && !places.isFetching && !pages.isFetching ? (
        <EmptyState title={`Nothing found for “${q}”`} message="Try the English name of the country, or a phone model." />
      ) : null}
    </Screen>
  );
}
