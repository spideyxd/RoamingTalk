export interface LocalOrder {
  /** Checkout session id returned by /pay/checkout. */
  id: string;
  packageId: string;
  destinationSlug: string;
  destinationName: string;
  planTitle: string;
  amountCents: number;
  email: string;
  recipient: string | null;
  /** Raw status from /pay/order-status ("pending" is the only documented value), or "gone". */
  status: string;
  payUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export type OrderPhase = 'awaiting_payment' | 'completed' | 'closed' | 'unknown';

export const GONE_STATUS = 'gone';

/**
 * Interprets the server status. Only "pending" (unpaid, resumable) and 404 ("gone") are
 * documented by the website; other values are shown as reported, never guessed at.
 */
export function orderPhase(status: string): OrderPhase {
  const s = status.toLowerCase();
  if (s === 'pending') return 'awaiting_payment';
  if (['paid', 'complete', 'completed', 'fulfilled', 'delivered', 'provisioned'].includes(s)) return 'completed';
  if ([GONE_STATUS, 'expired', 'failed', 'cancelled', 'canceled', 'refunded'].includes(s)) return 'closed';
  return 'unknown';
}

export interface OrderStatusCopy {
  title: string;
  message: string;
  tone: 'info' | 'success' | 'warn' | 'danger';
}

export function orderStatusCopy(order: Pick<LocalOrder, 'status' | 'email'>): OrderStatusCopy {
  switch (orderPhase(order.status)) {
    case 'awaiting_payment':
      return {
        title: 'Waiting for payment',
        message: 'Nothing has been charged yet. Continue to payment to finish the order.',
        tone: 'warn',
      };
    case 'completed':
      return {
        title: 'Payment received',
        message: `The QR code and your order link go to ${order.email}. Check Spam if it has not arrived in a few minutes.`,
        tone: 'success',
      };
    case 'closed':
      return {
        title: order.status === GONE_STATUS ? 'Checkout session closed' : `Order ${order.status}`,
        message:
          'If you paid, the QR code and order link were emailed to you. Use “Email me my order links” to get them again.',
        tone: 'info',
      };
    case 'unknown':
      return {
        title: `Status: ${order.status}`,
        message: `Updates and the QR code go to ${order.email}. If something looks wrong, contact support.`,
        tone: 'info',
      };
  }
}

/** Keep polling only while the order can still change on its own. */
export function shouldPollOrder(status: string): boolean {
  return orderPhase(status) === 'awaiting_payment';
}
