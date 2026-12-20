import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Suspense, useEffect } from 'react';

import { contentAssetSource, CONTENT_DB_NAME, onContentDbInit } from '@/core/database/content-db';
import { queryClient } from '@/core/query/query-client';
import { useAuthStore } from '@/features/authentication/store/auth-store';
import { useAutoContentSync } from '@/features/content/hooks/use-content';
import { useAppTheme } from '@/theme/use-app-theme';

export { RouteErrorBoundary as ErrorBoundary } from '@/components/feedback/route-error-boundary';

SplashScreen.preventAutoHideAsync();

/** Runs once the content database is open. */
function AppBootstrap() {
  useAutoContentSync();
  const restore = useAuthStore((s) => s.restore);
  useEffect(() => {
    SplashScreen.hideAsync();
    void restore();
  }, [restore]);
  return null;
}

export default function RootLayout() {
  const { colors, isDark } = useAppTheme();
  const base = isDark ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.link,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Suspense fallback={null}>
          <SQLiteProvider
            databaseName={CONTENT_DB_NAME}
            assetSource={contentAssetSource}
            onInit={onContentDbInit}
            useSuspense>
            <AppBootstrap />
            <Stack
              screenOptions={{
                headerBackButtonDisplayMode: 'minimal',
                headerTintColor: colors.text,
                headerShadowVisible: false,
                headerStyle: { backgroundColor: colors.background },
                contentStyle: { backgroundColor: colors.background },
              }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Home' }} />
              <Stack.Screen name="destination/[slug]" options={{ title: '' }} />
              <Stack.Screen name="page/[...path]" options={{ title: '' }} />
              <Stack.Screen name="search" options={{ title: 'Search', presentation: 'modal' }} />
              <Stack.Screen name="devices" options={{ title: 'Phones with eSIM' }} />
              <Stack.Screen name="promo-codes" options={{ title: 'Promo codes' }} />
              <Stack.Screen name="tools/esim-check" options={{ title: 'Will eSIM work?' }} />
              <Stack.Screen name="tools/data-calculator" options={{ title: 'Data calculator' }} />
              <Stack.Screen name="tools/imei-fee-calculator" options={{ title: 'IMEI fee calculator' }} />
              <Stack.Screen name="checkout/[slug]/[packageId]" options={{ title: 'Checkout', presentation: 'modal' }} />
              <Stack.Screen name="order/[id]" options={{ title: 'Order' }} />
              <Stack.Screen name="order/recover" options={{ title: 'Find my order' }} />
              <Stack.Screen name="account" options={{ title: 'Account' }} />
              <Stack.Screen name="auth/sign-in" options={{ title: 'Sign in', presentation: 'modal' }} />
              <Stack.Screen name="auth/sign-up" options={{ title: 'Create account', presentation: 'modal' }} />
            </Stack>
          </SQLiteProvider>
        </Suspense>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
