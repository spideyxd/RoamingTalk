import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';

import { EmptyState, ErrorState, SkeletonList } from '@/components/feedback/states';
import { Screen } from '@/components/layout/screen';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ListDivider, ListRow } from '@/components/ui/list-row';
import { formatCheckedDate } from '@/features/content/utils/dates';
import { pageHref } from '@/features/content/utils/site-links';
import { formatUsd } from '@/features/destinations/domain/plans';
import { orderPhase, type OrderPhase } from '@/features/orders/domain/order';
import { useLocalOrders } from '@/features/orders/hooks/use-orders';

const PHASE_BADGE: Record<OrderPhase, { label: string; tone: BadgeTone }> = {
  awaiting_payment: { label: 'Unpaid', tone: 'warn' },
  completed: { label: 'Paid', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  unknown: { label: 'See details', tone: 'neutral' },
};

export default function OrdersScreen() {
  const router = useRouter();
  const orders = useLocalOrders();

  return (
    <Screen
      largeTitle="Orders"
      largeSubtitle="Orders started on this phone. The QR code is always emailed to you as well."
      refreshing={orders.isRefetching}
      onRefresh={() => void orders.refetch()}>
      <Card tone="muted">
        <ListRow
          icon="mail"
          title="Find my order"
          subtitle="Bought on the website or another phone? We email every order link to you."
          onPress={() => router.push('/order/recover')}
        />
      </Card>

      {orders.isPending ? (
        <SkeletonList rows={3} />
      ) : orders.isError ? (
        <ErrorState message="Your saved orders could not be read." onAction={() => void orders.refetch()} />
      ) : orders.data.length === 0 ? (
        <EmptyState
          icon="sim"
          title="No orders yet"
          message="Pick a destination to see its rules and plans."
          actionLabel="Browse destinations"
          onAction={() => router.push('/destinations')}
        />
      ) : (
        <Card padded={false}>
          {orders.data.map((order, i) => {
            const badge = PHASE_BADGE[orderPhase(order.status)];
            return (
              <ListRowWithDivider key={order.id} first={i === 0}>
                <ListRow
                  title={`${order.destinationName} · ${order.planTitle}`}
                  subtitle={`${formatUsd(order.amountCents)} · ${formatCheckedDate(order.createdAt)}`}
                  trailing={<Badge label={badge.label} tone={badge.tone} />}
                  onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
                />
              </ListRowWithDivider>
            );
          })}
        </Card>
      )}

      <Button label="Refund policy" variant="ghost" onPress={() => router.push(pageHref('/refund-policy/'))} />
    </Screen>
  );
}

function ListRowWithDivider({ first, children }: { first: boolean; children: ReactNode }) {
  return (
    <>
      {first ? null : <ListDivider />}
      {children}
    </>
  );
}
