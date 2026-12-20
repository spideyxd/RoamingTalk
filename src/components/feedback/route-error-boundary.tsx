import type { ErrorBoundaryProps } from 'expo-router';

import { ErrorState } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { logger } from '@/core/logging/logger';

/** Route-level error boundary (exported from layouts as `ErrorBoundary`). Never shows internals. */
export function RouteErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  logger.error('Unhandled screen error', { name: error.name, message: error.message });
  return (
    <Screen>
      <ErrorState
        title="This screen hit a problem"
        message="Your orders and saved content are safe. Try again, or go back and open it once more."
        onAction={() => void retry()}
      />
    </Screen>
  );
}
