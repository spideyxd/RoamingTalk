import { getAppDb } from '@/core/database/app-db';
import type { LocalOrder } from '../domain/order';

interface OrderRow {
  id: string;
  package_id: string;
  destination_slug: string;
  destination_name: string;
  plan_title: string;
  amount_cents: number;
  email: string;
  recipient: string | null;
  status: string;
  pay_url: string | null;
  created_at: string;
  updated_at: string;
}

const toOrder = (r: OrderRow): LocalOrder => ({
  id: r.id,
  packageId: r.package_id,
  destinationSlug: r.destination_slug,
  destinationName: r.destination_name,
  planTitle: r.plan_title,
  amountCents: r.amount_cents,
  email: r.email,
  recipient: r.recipient,
  status: r.status,
  payUrl: r.pay_url,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Orders started on this device. The server stays the source of truth for their status. */
export const ordersRepository = {
  async upsert(order: LocalOrder): Promise<void> {
    const db = await getAppDb();
    await db.runAsync(
      `INSERT INTO orders (id, package_id, destination_slug, destination_name, plan_title, amount_cents, email,
                           recipient, status, pay_url, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET status=excluded.status, pay_url=excluded.pay_url,
         amount_cents=excluded.amount_cents, updated_at=excluded.updated_at`,
      order.id,
      order.packageId,
      order.destinationSlug,
      order.destinationName,
      order.planTitle,
      order.amountCents,
      order.email,
      order.recipient,
      order.status,
      order.payUrl,
      order.createdAt,
      order.updatedAt,
    );
  },

  async updateStatus(id: string, status: string, payUrl: string | null, amountCents?: number): Promise<void> {
    const db = await getAppDb();
    await db.runAsync(
      `UPDATE orders SET status = ?, pay_url = ?, amount_cents = COALESCE(?, amount_cents), updated_at = ? WHERE id = ?`,
      status,
      payUrl,
      amountCents ?? null,
      new Date().toISOString(),
      id,
    );
  },

  async list(): Promise<LocalOrder[]> {
    const db = await getAppDb();
    const rows = await db.getAllAsync<OrderRow>('SELECT * FROM orders ORDER BY created_at DESC');
    return rows.map(toOrder);
  },

  async get(id: string): Promise<LocalOrder | null> {
    const db = await getAppDb();
    const row = await db.getFirstAsync<OrderRow>('SELECT * FROM orders WHERE id = ?', id);
    return row ? toOrder(row) : null;
  },

  async latestPending(): Promise<LocalOrder | null> {
    const db = await getAppDb();
    const row = await db.getFirstAsync<OrderRow>(
      `SELECT * FROM orders WHERE status = 'pending' ORDER BY created_at DESC LIMIT 1`,
    );
    return row ? toOrder(row) : null;
  },

  async remove(id: string): Promise<void> {
    const db = await getAppDb();
    await db.runAsync('DELETE FROM orders WHERE id = ?', id);
  },
};
