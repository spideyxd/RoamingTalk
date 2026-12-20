import { orderPhase, orderStatusCopy, shouldPollOrder } from '../order';

describe('order status', () => {
  it('treats pending as unpaid and keeps polling only then', () => {
    expect(orderPhase('pending')).toBe('awaiting_payment');
    expect(shouldPollOrder('pending')).toBe(true);
    expect(shouldPollOrder('paid')).toBe(false);
  });

  it('treats a vanished session as closed, not as paid', () => {
    expect(orderPhase('gone')).toBe('closed');
    expect(orderStatusCopy({ status: 'gone', email: 'a@b.co' }).title).toBe('Checkout session closed');
  });

  it('shows unknown server statuses as reported instead of guessing', () => {
    expect(orderPhase('provisioning_retry')).toBe('unknown');
    expect(orderStatusCopy({ status: 'provisioning_retry', email: 'a@b.co' }).title).toBe('Status: provisioning_retry');
  });
});
