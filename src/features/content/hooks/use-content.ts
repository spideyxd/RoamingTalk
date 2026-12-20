import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef } from 'react';

import { useIsOnline } from '@/core/network/use-is-online';
import { logger } from '@/core/logging/logger';
import * as repo from '../repositories/content-repository';
import { LAST_SYNC_KEY, syncContent } from '../services/content-sync';
import type { CatalogKind, PageSection } from '../types/content';

export const contentKeys = {
  all: ['content'] as const,
  page: (path: string) => ['content', 'page', path] as const,
  pages: (section: PageSection, prefix?: string) => ['content', 'pages', section, prefix ?? ''] as const,
  catalog: (kinds: CatalogKind[]) => ['content', 'catalog', ...kinds] as const,
  catalogSearch: (q: string, kinds: CatalogKind[]) => ['content', 'catalog-search', q, ...kinds] as const,
  pageSearch: (q: string) => ['content', 'page-search', q] as const,
  plans: (slug: string) => ['content', 'plans', slug] as const,
  plan: (slug: string, id: string) => ['content', 'plan', slug, id] as const,
  facts: (slug: string) => ['content', 'facts', slug] as const,
  catalogEntry: (path: string) => ['content', 'catalog-entry', path] as const,
  esimCheck: ['content', 'esim-check'] as const,
  homeCalculator: ['content', 'home-calculator'] as const,
  meta: (key: string) => ['content', 'meta', key] as const,
};

// Local SQLite reads: always "fresh" until a sync invalidates them.
const local = { staleTime: Infinity, retry: false } as const;

export function usePage(path: string) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.page(path), queryFn: () => repo.getPage(db, path), ...local });
}

export function usePageList(section: PageSection, prefix?: string) {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: contentKeys.pages(section, prefix),
    queryFn: () => repo.listPages(db, section, prefix),
    ...local,
  });
}

export function useCatalog(kinds: CatalogKind[]) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.catalog(kinds), queryFn: () => repo.listCatalog(db, kinds), ...local });
}

export function useCatalogSearch(query: string, kinds: CatalogKind[]) {
  const db = useSQLiteContext();
  const q = query.trim();
  return useQuery({
    queryKey: contentKeys.catalogSearch(q, kinds),
    queryFn: () => repo.searchCatalog(db, q, kinds),
    enabled: q.length > 0,
    placeholderData: (previous) => previous,
    ...local,
  });
}

export function usePageSearch(query: string) {
  const db = useSQLiteContext();
  const q = query.trim();
  return useQuery({
    queryKey: contentKeys.pageSearch(q),
    queryFn: () => repo.searchPages(db, q),
    enabled: q.length > 1,
    placeholderData: (previous) => previous,
    ...local,
  });
}

export function usePlans(slug: string) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.plans(slug), queryFn: () => repo.getPlans(db, slug), ...local });
}

export function usePlan(slug: string, packageId: string) {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: contentKeys.plan(slug, packageId),
    queryFn: () => repo.getPlan(db, slug, packageId),
    ...local,
  });
}

export function useDestinationFacts(slug: string) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.facts(slug), queryFn: () => repo.getDestinationFacts(db, slug), ...local });
}

export function useCatalogEntry(path: string) {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.catalogEntry(path), queryFn: () => repo.getCatalogEntry(db, path), ...local });
}

export function useEsimCheckData() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.esimCheck, queryFn: () => repo.getEsimCheckData(db), ...local });
}

export function useHomeCalculatorConfig() {
  const db = useSQLiteContext();
  return useQuery({ queryKey: contentKeys.homeCalculator, queryFn: () => repo.getHomeCalculatorConfig(db), ...local });
}

export function useLastSync() {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: contentKeys.meta(LAST_SYNC_KEY),
    queryFn: async () => (await repo.getMeta(db, LAST_SYNC_KEY)) ?? (await repo.getMeta(db, 'snapshot_built_at')),
    ...local,
  });
}

export function useContentSync() {
  const db = useSQLiteContext();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => syncContent(db),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contentKeys.all }),
    onError: (error) => logger.warn('Content sync failed', { error: String(error) }),
  });
}

const AUTO_SYNC_INTERVAL_MS = 12 * 60 * 60 * 1000;

/** Syncs content in the background when online and the last sync is older than 12 hours. */
export function useAutoContentSync(): void {
  const db = useSQLiteContext();
  const online = useIsOnline();
  const { mutate, isPending } = useContentSync();
  const attempted = useRef(false);

  useEffect(() => {
    if (!online || attempted.current || isPending) return;
    attempted.current = true;
    repo
      .getMeta(db, LAST_SYNC_KEY)
      .then((last) => {
        const age = last ? Date.now() - Date.parse(last) : Infinity;
        if (age > AUTO_SYNC_INTERVAL_MS) mutate();
      })
      .catch((error: unknown) => logger.warn('Auto sync check failed', { error: String(error) }));
  }, [db, online, isPending, mutate]);
}
