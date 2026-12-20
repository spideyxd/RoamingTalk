import type { HttpClient, RequestOptions } from '@/core/api/http-client';
import { AppError } from '@/core/errors/app-error';
import { createAuthService, tokenStore } from '../auth-service';

const mockStore = new Map<string, string>();
jest.mock('@/core/storage/secure-storage', () => ({
  secureStorage: {
    get: async (k: string) => mockStore.get(k) ?? null,
    set: async (k: string, v: string) => void mockStore.set(k, v),
    remove: async (k: string) => void mockStore.delete(k),
  },
}));

const tokens = (access: string) => ({
  accessToken: access,
  refreshToken: `refresh-${access}`,
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
});
const user = { id: 'u1', email: 'ana@example.com', name: 'Ana' };

type Handler = (path: string, options: RequestOptions<unknown>) => unknown;

function fakeClient(handler: Handler): HttpClient & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    async request<T>(path: string, options: RequestOptions<T> = {}) {
      calls.push(path);
      return handler(path, options as RequestOptions<unknown>) as T;
    },
  };
}

beforeEach(() => mockStore.clear());

describe('auth service', () => {
  it('stores tokens on sign-in', async () => {
    const service = createAuthService(fakeClient(() => ({ user, tokens: tokens('a1') })));
    await expect(service.signIn({ email: user.email, password: 'secret' })).resolves.toEqual(user);
    expect((await tokenStore.read())?.accessToken).toBe('a1');
  });

  it('refreshes once on 401 and retries with the new access token', async () => {
    await tokenStore.write(tokens('old'));
    const client = fakeClient((path, options) => {
      if (path === '/auth/refresh') return { tokens: tokens('new') };
      const auth = options.headers?.Authorization;
      if (auth === 'Bearer old') throw new AppError('http', 'expired', { status: 401 });
      return user;
    });
    const service = createAuthService(client);
    await expect(service.restore()).resolves.toEqual(user);
    expect(client.calls).toEqual(['/me', '/auth/refresh', '/me']);
    expect((await tokenStore.read())?.accessToken).toBe('new');
  });

  it('signs out locally when the refresh token is rejected', async () => {
    await tokenStore.write(tokens('old'));
    const service = createAuthService(
      fakeClient(() => {
        throw new AppError('http', 'unauthorized', { status: 401 });
      }),
    );
    await expect(service.restore()).resolves.toBeNull();
    expect(await tokenStore.read()).toBeNull();
  });

  it('reports a clear "not available yet" error while the backend is not deployed', async () => {
    const service = createAuthService(
      fakeClient(() => {
        throw new AppError('not_found', 'HTTP 404', { status: 404 });
      }),
    );
    await expect(service.signUp({ email: user.email, password: 'abcdefghij1' })).rejects.toMatchObject({
      kind: 'unavailable',
    });
  });
});
