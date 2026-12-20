import { z } from 'zod';

import { AppError } from '@/core/errors/app-error';
import { createHttpClient } from '../http-client';

function fakeFetch(status: number, body: unknown) {
  return jest.fn(async (_url: RequestInfo | URL, _init?: RequestInit) =>
    new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  );
}

describe('createHttpClient', () => {
  const schema = z.object({ rate: z.number() });

  it('sends JSON, builds the query string and validates the response', async () => {
    const fetchImpl = fakeFetch(200, { rate: 0.93 });
    const client = createHttpClient({ baseUrl: 'https://x.test', fetchImpl });
    await expect(client.request('/pay/fx', { query: { currency: 'EUR', skip: undefined }, schema })).resolves.toEqual({ rate: 0.93 });
    expect(fetchImpl.mock.calls[0][0]).toBe('https://x.test/pay/fx?currency=EUR');

    await client.request('/pay/quote', { method: 'POST', json: { a: 1 }, schema });
    const init = fetchImpl.mock.calls[1][1];
    expect(init?.body).toBe('{"a":1}');
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
  });

  it('returns null for statuses the caller expects (e.g. 404 = gone)', async () => {
    const client = createHttpClient({ baseUrl: 'https://x.test', fetchImpl: fakeFetch(404, {}) });
    await expect(client.request('/pay/order-status', { schema, nullOn: [404] })).resolves.toBeNull();
  });

  it('surfaces the server message for HTTP errors', async () => {
    const client = createHttpClient({ baseUrl: 'https://x.test', fetchImpl: fakeFetch(400, { error: 'This promo code is not valid' }) });
    await expect(client.request('/pay/checkout', { schema })).rejects.toMatchObject({
      kind: 'http',
      status: 400,
      userMessage: 'This promo code is not valid',
    });
  });

  it('rejects responses that fail validation', async () => {
    const client = createHttpClient({ baseUrl: 'https://x.test', fetchImpl: fakeFetch(200, { rate: 'high' }) });
    await expect(client.request('/pay/fx', { schema })).rejects.toMatchObject({ kind: 'validation' });
  });

  it('maps network failures to a network error', async () => {
    const fetchImpl = jest.fn(async () => {
      throw new TypeError('Network request failed');
    });
    const client = createHttpClient({ baseUrl: 'https://x.test', fetchImpl });
    const error = await client.request('/x').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).kind).toBe('network');
  });
});
