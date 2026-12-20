import { z } from 'zod';

/** POST /pay/quote — live price for a package, with an optional promo code. */
export const quoteResponseSchema = z.object({
  valid: z.boolean(),
  code: z.string().optional(),
  label: z.string().optional(),
  reason: z.string().optional(),
  amountCents: z.number().int().nonnegative(),
  discountCents: z.number().int().nonnegative().default(0),
});
export type QuoteResponse = z.infer<typeof quoteResponseSchema>;

/** POST /pay/checkout — creates a Stripe Checkout session, or reports a recent duplicate. */
export const checkoutResponseSchema = z.object({
  id: z.string().optional(),
  url: z.string().url().optional(),
  duplicate: z.boolean().optional(),
});
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;

/** GET /pay/order-status?session= — 404 means the session is gone. */
export const orderStatusSchema = z.object({
  status: z.string(),
  payUrl: z.string().url().nullish(),
  country: z.string().nullish(),
  title: z.string().nullish(),
  amountCents: z.number().int().nullish(),
});
export type OrderStatusResponse = z.infer<typeof orderStatusSchema>;

/** GET /pay/fx?currency= */
export const fxSchema = z.object({ country: z.string(), currency: z.string(), rate: z.number().positive() });
export type FxRate = z.infer<typeof fxSchema>;

/** GET /pay/promo-public — `{}` when no public code is running. */
export const publicPromoSchema = z.object({ code: z.string().optional(), label: z.string().optional() });

/** GET /pay/popular?country=CC — package ids currently most bought. */
export const popularSchema = z.array(z.string());

export interface CheckoutRequest {
  packageId: string;
  country: string;
  email: string;
  promo?: string;
  recipient?: string;
  /** Set after the buyer confirms they want a second identical eSIM. */
  force?: boolean;
  /** Pending session id, so the server can reuse an unpaid session. */
  pending?: string;
}
