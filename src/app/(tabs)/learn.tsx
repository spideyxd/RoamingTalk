import { useRouter } from 'expo-router';
import { useState } from 'react';

import { EmptyState, SkeletonList } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ListDivider, ListRow } from '@/components/ui/list-row';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { usePageList } from '@/features/content/hooks/use-content';
import type { PageSummary } from '@/features/content/types/content';
import { hrefForSitePath, pageHref } from '@/features/content/utils/site-links';

type Tab = 'rules' | 'guides' | 'reviews';

const TABS: { value: Tab; label: string }[] = [
  { value: 'rules', label: 'Rules' },
  { value: 'guides', label: 'Guides' },
  { value: 'reviews', label: 'Seller reviews' },
];

const INTRO: Record<Tab, { path: string; label: string }> = {
  rules: { path: '/rules/', label: 'The rules that break your phone — overview' },
  guides: { path: '/guides/', label: 'All guides — overview' },
  reviews: { path: '/reviews/', label: 'How sellers are reviewed' },
};

export default function LearnScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('rules');
  const pages = usePageList(tab);

  return (
    <Screen
      largeTitle="Rules & guides"
      largeSubtitle="Read offline. Every rule is dated against the regulator’s own document.">
      <SegmentedControl options={TABS} value={tab} onChange={setTab} accessibilityLabel="Choose a section" />
      <Button
        label={INTRO[tab].label}
        variant="secondary"
        icon="book"
        onPress={() => router.push(pageHref(INTRO[tab].path))}
      />
      <Card padded={false}>
        {pages.isPending ? (
          <SkeletonList rows={5} />
        ) : (pages.data ?? []).length === 0 ? (
          <EmptyState title="Nothing here yet" message="This section will fill in after the next content sync." />
        ) : (
          (pages.data ?? []).map((page: PageSummary, i) => (
            <PageRow key={page.path} page={page} first={i === 0} onPress={() => router.push(hrefForSitePath(page.path))} />
          ))
        )}
      </Card>
    </Screen>
  );
}

function PageRow({ page, first, onPress }: { page: PageSummary; first: boolean; onPress: () => void }) {
  return (
    <>
      {first ? null : <ListDivider />}
      <ListRow title={page.title} subtitle={page.description} onPress={onPress} />
    </>
  );
}
