import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { isAppError } from '@/core/errors/app-error';

// Refetch live data (order status, prices) when the app returns to the foreground,
// e.g. after the buyer closes the Stripe payment page.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
    return () => subscription.remove();
  });
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failureCount, error) => {
        if (isAppError(error) && ['not_found', 'validation', 'unavailable'].includes(error.kind)) return false;
        return failureCount < 2;
      },
    },
    mutations: { retry: false },
  },
});
