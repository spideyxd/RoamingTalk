import { siteClient, type HttpClient } from '@/core/api/http-client';
import { AppError } from '@/core/errors/app-error';
import {
  checkoutResponseSchema,
  fxSchema,
  orderStatusSchema,
  popularSchema,
  publicPromoSchema,
  quoteResponseSchema,
  type CheckoutRequest,
  type CheckoutResponse,
  type FxRate,
  type OrderStatusResponse,
  type QuoteResponse,
} from '../schemas/pay-api';

function required<T>(value: T | null, path: string): T {
  if (value === null) throw new AppError('validation', `Empty response: ${path}`);
  return value;
}

/** Client for the website's existing checkout API (/pay/*). Payment itself happens on Stripe. */
export function createPayApi(client: HttpClient = siteClient) {
  return {
    async getQuote(packageId: string, country: string, promo?: string): Promise<QuoteResponse> {
      const res = await client.request('/pay/quote', {
        method: 'POST',
        json: { packageId, country, promo },
        schema: quoteResponseSchema,
      });
      return required(res, '/pay/quote');
    },

    async createCheckout(request: CheckoutRequest): Promise<CheckoutResponse> {
      const res = await client.request('/pay/checkout', {
        method: 'POST',
        json: { ...request, src: { utm_source: 'app' } },
        schema: checkoutResponseSchema,
        timeoutMs: 30_000,
      });
      return required(res, '/pay/checkout');
    },

    /** `null` when the session no longer exists (404). */
    getOrderStatus(sessionId: string): Promise<OrderStatusResponse | null> {
      return client.request('/pay/order-status', {
        query: { session: sessionId },
        schema: orderStatusSchema,
        nullOn: [404],
      });
    },

    /** Emails every order link for this address. The list is never returned to the client. */
    async recoverOrders(email: string): Promise<void> {
      await client.request('/pay/recover', { method: 'POST', form: { email }, responseType: 'none' });
    },

    async getFxRate(currency: string): Promise<FxRate> {
      return required(await client.request('/pay/fx', { query: { currency }, schema: fxSchema }), '/pay/fx');
    },

    async getPublicPromo(): Promise<{ code: string; label: string } | null> {
      const res = await client.request('/pay/promo-public', { schema: publicPromoSchema });
      return res?.code ? { code: res.code, label: res.label ?? res.code } : null;
    },

    async getPopular(countryCode: string): Promise<string[]> {
      return (await client.request('/pay/popular', { query: { country: countryCode }, schema: popularSchema })) ?? [];
    },
  };
}

export const payApi = createPayApi();
