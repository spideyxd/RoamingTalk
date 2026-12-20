import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback } from 'react';
import { Linking } from 'react-native';

import { logger } from '@/core/logging/logger';
import { resolveSiteLink } from '../utils/site-links';

/** Opens any link found in site content: native screen, in-app browser, or mail app. */
export function useOpenLink() {
  const router = useRouter();
  return useCallback(
    (href: string) => {
      const link = resolveSiteLink(href);
      switch (link.type) {
        case 'internal':
          router.push(link.href);
          return;
        case 'external':
          WebBrowser.openBrowserAsync(link.url).catch((error: unknown) =>
            logger.warn('Could not open browser', { error: String(error) }),
          );
          return;
        case 'mail':
          Linking.openURL(link.url).catch((error: unknown) =>
            logger.warn('Could not open mail app', { error: String(error) }),
          );
          return;
        case 'none':
          return;
      }
    },
    [router],
  );
}
