import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { toUserMessage } from '@/core/errors/app-error';
import { payApi } from '@/features/checkout/services/pay-api';
import { GONE_STATUS, shouldPollOrder, type LocalOrder } from '../domain/order';
import { ordersRepository } from '../repositories/orders-repository';

export const orderKeys = {
  all: ['orders'] as const,
  list: ['orders', 'list'] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
};

export function useLocalOrders() {
  return useQuery({ queryKey: orderKeys.list, queryFn: () => ordersRepository.list() });
}

export interface OrderView extends LocalOrder {
  /** Set when the live status could not be fetched; the order shows its last known status. */
  liveStatusError: string | null;
}

/** Reads the local order and refreshes its status from the server, polling while unpaid. */
export function useOrder(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: async (): Promise<OrderView | null> => {
      const local = await ordersRepository.get(id);
      if (!local) return null;
      let remote;
      try {
        remote = await payApi.getOrderStatus(id);
      } catch (error) {
        return { ...local, liveStatusError: toUserMessage(error) };
      }
      const status = remote?.status ?? GONE_STATUS;
      const payUrl = remote?.payUrl ?? null;
      if (status !== local.status || payUrl !== local.payUrl) {
        await ordersRepository.updateStatus(id, status, payUrl, remote?.amountCents ?? undefined);
        void queryClient.invalidateQueries({ queryKey: orderKeys.list });
      }
      return {
        ...local,
        status,
        payUrl,
        amountCents: remote?.amountCents ?? local.amountCents,
        liveStatusError: null,
      };
    },
    refetchInterval: (query) => (query.state.data && shouldPollOrder(query.state.data.status) ? 5_000 : false),
  });
}

export function useRemoveOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ordersRepository.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}

export function useRecoverOrders() {
  return useMutation({ mutationFn: (email: string) => payApi.recoverOrders(email.trim()) });
}
