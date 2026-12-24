import Constants from 'expo-constants';
import { useRouter, type Href } from 'expo-router';
import { Linking } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { Screen } from '@/components/layout/screen';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { IconName } from '@/components/ui/icon';
import { ListDivider, ListRow } from '@/components/ui/list-row';
import { SectionHeader } from '@/components/ui/section-header';
import { env } from '@/core/config/env';
import { toUserMessage } from '@/core/errors/app-error';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { useContentSync, useLastSync } from '@/features/content/hooks/use-content';
import { formatCheckedDate } from '@/features/content/utils/dates';
import { hrefForSitePath } from '@/features/content/utils/site-links';

interface Item {
  title: string;
  subtitle?: string;
  icon: IconName;
  href: Href;
}

const TOOLS: Item[] = [
  { title: 'Will eSIM work on my phone?', subtitle: 'Your phone + your destination', icon: 'phone', href: '/tools/esim-check' },
  { title: 'Data calculator', subtitle: 'How much data the trip takes', icon: 'calculator', href: '/tools/data-calculator' },
  { title: 'IMEI fee calculator', subtitle: 'Türkiye and four more countries', icon: 'rules', href: '/tools/imei-fee-calculator' },
];

const LEARN: Item[] = [
  { title: 'Phones with eSIM', subtitle: 'A verdict per model', icon: 'phone', href: '/devices' },
  { title: 'What is an eSIM?', icon: 'sim', href: hrefForSitePath('/what-is-esim/') },
  { title: 'Data roaming explained', icon: 'data', href: hrefForSitePath('/guides/data-roaming/') },
  { title: 'Seller reviews', icon: 'star', href: hrefForSitePath('/reviews/') },
  { title: 'What changed, and when', subtitle: 'Regulator changes, dated', icon: 'news', href: hrefForSitePath('/updates/') },
  { title: 'Promo codes', icon: 'tag', href: '/promo-codes' },
];

const ABOUT: Item[] = [
  { title: 'About', icon: 'info', href: hrefForSitePath('/about/') },
  { title: 'Who writes this', icon: 'person', href: hrefForSitePath('/author/') },
  { title: 'Editorial policy', icon: 'shield', href: hrefForSitePath('/editorial-policy/') },
  { title: 'Refund policy', icon: 'doc', href: hrefForSitePath('/refund-policy/') },
  { title: 'Terms', icon: 'doc', href: hrefForSitePath('/terms/') },
  { title: 'Contact', icon: 'mail', href: hrefForSitePath('/contact/') },
];

function ItemList({ items }: { items: Item[] }) {
  const router = useRouter();
  return (
    <Card padded={false}>
      {items.map((item, i) => (
        <ItemRow key={item.title} first={i === 0} item={item} onPress={() => router.push(item.href)} />
      ))}
    </Card>
  );
}

function ItemRow({ item, first, onPress }: { item: Item; first: boolean; onPress: () => void }) {
  return (
    <>
      {first ? null : <ListDivider />}
      <ListRow icon={item.icon} title={item.title} subtitle={item.subtitle} onPress={onPress} />
    </>
  );
}

export default function MoreScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const status = useAuthStore((s) => s.status);
  const lastSync = useLastSync();
  const sync = useContentSync();

  return (
    <Screen largeTitle="More">
      <Card padded={false}>
        {status === 'signedIn' && user ? (
          <ListRow icon="person" title={user.name || user.email} subtitle="Your account" onPress={() => router.push('/account')} />
        ) : (
          <ListRow
            icon="person"
            title="Sign in or create an account"
            subtitle="Optional — you can buy with just an email."
            onPress={() => router.push('/auth/sign-in')}
          />
        )}
      </Card>

      <SectionHeader title="Tools" />
      <ItemList items={TOOLS} />

      <SectionHeader title="Learn" />
      <ItemList items={LEARN} />

      <SectionHeader title="Offline content" />
      <Card>
        <AppText variant="small" color="textMuted">
          Guides, rules and device pages are stored on this phone and stay readable offline.
          {lastSync.data ? ` Last updated ${formatCheckedDate(lastSync.data)}.` : ''}
        </AppText>
        {sync.isSuccess ? (
          <AppText variant="small" color="success">
            {sync.data.updated > 0 ? `${sync.data.updated} pages updated.` : 'Everything is up to date.'}
          </AppText>
        ) : null}
        {sync.isError ? <Banner tone="danger" message={toUserMessage(sync.error)} /> : null}
        <Button
          label="Update content now"
          icon="refresh"
          variant="secondary"
          loading={sync.isPending}
          onPress={() => sync.mutate()}
        />
      </Card>

      <SectionHeader title="About RoamingTalk" />
      <ItemList items={ABOUT} />

      <Button
        label={`Email ${env.supportEmail}`}
        variant="ghost"
        icon="mail"
        onPress={() => void Linking.openURL(`mailto:${env.supportEmail}`)}
      />
      <AppText variant="caption" color="textMuted" align="center">
        Version {Constants.expoConfig?.version ?? '—'}
      </AppText>
    </Screen>
  );
}
