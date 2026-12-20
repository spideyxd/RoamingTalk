import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

import { Banner } from '@/components/feedback/banner';
import { EmptyState, LoadingState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { Button } from '@/components/ui/button';
import { env } from '@/core/config/env';
import { ContentArticle } from '@/features/content/components/content-article';
import { useCatalogEntry, usePage } from '@/features/content/hooks/use-content';
import { normalizeSitePath } from '@/features/content/utils/site-links';

export default function PageScreen() {
  const { path: segments } = useLocalSearchParams<{ path: string[] }>();
  const router = useRouter();
  const path = normalizeSitePath(`/${(Array.isArray(segments) ? segments : [segments]).join('/')}`);
  const page = usePage(path);
  const device = useCatalogEntry(path);

  if (page.isPending) return <LoadingState />;

  if (!page.data) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Not available offline' }} />
        <EmptyState
          title="This page is not on your phone yet"
          message="It may be new since the last update. You can open it on the website."
          actionLabel="Open on the website"
          onAction={() => void WebBrowser.openBrowserAsync(`${env.siteOrigin}${path}`)}
        />
        <Button label="Go back" variant="ghost" onPress={() => router.back()} />
      </Screen>
    );
  }

  const isDevice = device.data?.kind === 'device';
  const noEsim = isDevice && /no eSIM/i.test(device.data?.hint ?? '');

  return (
    <Screen>
      <Stack.Screen options={{ title: page.data.section === 'devices' ? 'Phone' : '' }} />
      {isDevice && device.data ? (
        <Banner
          tone={noEsim ? 'danger' : 'success'}
          title={noEsim ? 'No eSIM on this model' : device.data.hint.replace(/^phone · /, '')}
          message="Settings beat any list: look for “Add eSIM” in your SIM settings."
        />
      ) : null}
      <ContentArticle page={page.data} />
      {path === '/contact/' ? (
        <Button
          label={`Email ${env.supportEmail}`}
          icon="mail"
          onPress={() => void Linking.openURL(`mailto:${env.supportEmail}`)}
        />
      ) : null}
    </Screen>
  );
}
