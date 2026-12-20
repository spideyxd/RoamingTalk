import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { AppError } from '@/core/errors/app-error';
import { orderKeys } from '@/features/orders/hooks/use-orders';
import { ordersRepository } from '@/features/orders/repositories/orders-repository';
import type { CheckoutRequest } from '../schemas/pay-api';
import { payApi } from '../services/pay-api';

export const checkoutKeys = {
  quote: (packageId: string, country: string, promo: string) => ['checkout', 'quote', packageId, country, promo] as const,
  fx: (currency: string) => ['checkout', 'fx', currency] as const,
  popular: (cc: string) => ['checkout', 'popular', cc] as const,
  publicPromo: ['checkout', 'public-promo'] as const,
};

/** Live price from the payment backend. Never served from cache once stale (prices change). */
export function useQuote(packageId: string, country: string, promo: string | null) {
  return useQuery({
    queryKey: checkoutKeys.quote(packageId, country, promo ?? ''),
    queryFn: () => payApi.getQuote(packageId, country, promo ?? undefined),
    staleTime: 0,
    gcTime: 60_000,
  });
}

export function useFxRate(currency: string) {
  return useQuery({
    queryKey: checkoutKeys.fx(currency),
    queryFn: () => payApi.getFxRate(currency),
    enabled: currency !== 'USD',
    staleTime: 60 * 60 * 1000,
  });
}

export function usePopularPackages(countryCode: string | undefined) {
  return useQuery({
    queryKey: checkoutKeys.popular(countryCode ?? ''),
    queryFn: () => payApi.getPopular(countryCode ?? ''),
    enabled: Boolean(countryCode),
    staleTime: 10 * 60 * 1000,
  });
}

export function usePublicPromo() {
  return useQuery({ queryKey: checkoutKeys.publicPromo, queryFn: () => payApi.getPublicPromo(), staleTime: 0 });
}

export interface StartCheckoutInput extends CheckoutRequest {
  destinationSlug: string;
  destinationName: string;
  planTitle: string;
  amountCents: number;
}

export type StartCheckoutResult =
  | { kind: 'payment'; orderId: string; url: string }
  | { kind: 'duplicate' };

/**
 * Creates the checkout session and records the order locally as "pending" before the
 * buyer is sent to Stripe. Payment success is only ever learned from /pay/order-status.
 */
export function useStartCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: StartCheckoutInput): Promise<StartCheckoutResult> => {
      const pending = (await ordersRepository.latestPending())?.id;
      const res = await payApi.createCheckout({
        packageId: input.packageId,
        country: input.country,
        email: input.email,
        promo: input.promo,
        recipient: input.recipient,
        force: input.force,
        pending,
      });
      if (res.duplicate) return { kind: 'duplicate' };
      if (!res.url || !res.id) throw new AppError('validation', 'Checkout response without url', {
        userMessage: 'Could not open the payment page — nothing was charged. Try again in a minute.',
      });
      const now = new Date().toISOString();
      await ordersRepository.upsert({
        id: res.id,
        packageId: input.packageId,
        destinationSlug: input.destinationSlug,
        destinationName: input.destinationName,
        planTitle: input.planTitle,
        amountCents: input.amountCents,
        email: input.email,
        recipient: input.recipient ?? null,
        status: 'pending',
        payUrl: res.url,
        createdAt: now,
        updatedAt: now,
      });
      return { kind: 'payment', orderId: res.id, url: res.url };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderKeys.all }),
  });
}
