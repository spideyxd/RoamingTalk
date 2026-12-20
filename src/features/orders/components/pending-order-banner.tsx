import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { Banner } from '@/components/feedback/banner';
import { Button } from '@/components/ui/button';
import { formatUsd } from '@/features/destinations/domain/plans';
import { orderKeys } from '../hooks/use-orders';
import { ordersRepository } from '../repositories/orders-repository';

const PENDING_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Mirrors the website's "Your order is waiting for payment" bar (unpaid orders from the last 24 h). */
export function PendingOrderBanner() {
  const router = useRouter();
  const { data: order } = useQuery({
    queryKey: [...orderKeys.all, 'latest-pending'],
    queryFn: async () => {
      const latest = await ordersRepository.latestPending();
      return latest && Date.now() - Date.parse(latest.createdAt) <= PENDING_WINDOW_MS ? latest : null;
    },
  });
  if (!order) return null;

  return (
    <Banner
      tone="warn"
      icon="receipt"
      title={`${order.destinationName} · ${order.planTitle} for ${formatUsd(order.amountCents)} is waiting for payment`}
      message="Nothing has been charged. Your order is saved.">
      <Button
        label="Continue"
        size="sm"
        onPress={() => router.push({ pathname: '/order/[id]', params: { id: order.id } })}
      />
    </Banner>
  );
}
