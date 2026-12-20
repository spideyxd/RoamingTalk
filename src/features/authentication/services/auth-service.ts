import { createHttpClient, type HttpClient, type RequestOptions } from '@/core/api/http-client';
import { env } from '@/core/config/env';
import { AppError, isAppError } from '@/core/errors/app-error';
import { secureStorage } from '@/core/storage/secure-storage';
import {
  refreshResponseSchema,
  sessionResponseSchema,
  tokensSchema,
  userSchema,
  type AuthTokens,
  type SessionResponse,
  type SignInInput,
  type SignUpInput,
  type User,
} from '../schemas/auth';

const TOKENS_KEY = 'auth.tokens';

export const tokenStore = {
  async read(): Promise<AuthTokens | null> {
    const raw = await secureStorage.get(TOKENS_KEY);
    if (!raw) return null;
    const parsed = tokensSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      await secureStorage.remove(TOKENS_KEY);
      return null;
    }
    return parsed.data;
  },
  write: (tokens: AuthTokens) => secureStorage.set(TOKENS_KEY, JSON.stringify(tokens)),
  clear: () => secureStorage.remove(TOKENS_KEY),
};

/** 404/405/501 from the auth routes means the accounts backend is not deployed yet. */
function mapAvailability(error: unknown): never {
  if (isAppError(error) && (error.kind === 'not_found' || error.status === 405 || error.status === 501)) {
    throw new AppError('unavailable', 'Auth API not deployed', {
      userMessage: 'Accounts are not available yet. You can still buy without an account — orders are tied to your email.',
      cause: error,
    });
  }
  throw error;
}

export function createAuthService(client: HttpClient = createHttpClient({ baseUrl: env.appApiBaseUrl })) {
  let refreshing: Promise<AuthTokens | null> | null = null;

  async function refresh(): Promise<AuthTokens | null> {
    refreshing ??= (async () => {
      const current = await tokenStore.read();
      if (!current) return null;
      try {
        const res = await client.request('/auth/refresh', {
          method: 'POST',
          json: { refreshToken: current.refreshToken },
          schema: refreshResponseSchema,
        });
        if (!res) return null;
        await tokenStore.write(res.tokens);
        return res.tokens;
      } catch (error) {
        if (isAppError(error) && (error.status === 401 || error.status === 403)) {
          await tokenStore.clear();
          return null;
        }
        throw error;
      }
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  /** Authorized request with one refresh-and-retry on 401. */
  async function authorized<T>(path: string, options: RequestOptions<T> = {}): Promise<T | null> {
    const send = (tokens: AuthTokens) =>
      client.request(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${tokens.accessToken}` } });
    const tokens = await tokenStore.read();
    if (!tokens) throw new AppError('http', 'Not signed in', { status: 401 });
    try {
      return await send(tokens);
    } catch (error) {
      if (!isAppError(error) || error.status !== 401) throw error;
      const renewed = await refresh();
      if (!renewed) throw error;
      return send(renewed);
    }
  }

  async function startSession(res: SessionResponse | null): Promise<User> {
    if (!res) throw new AppError('validation', 'Empty auth response');
    await tokenStore.write(res.tokens);
    return res.user;
  }

  return {
    async signIn(input: SignInInput): Promise<User> {
      const res = await client
        .request('/auth/login', { method: 'POST', json: input, schema: sessionResponseSchema })
        .catch(mapAvailability);
      return startSession(res);
    },

    async signUp(input: SignUpInput): Promise<User> {
      const res = await client
        .request('/auth/register', { method: 'POST', json: input, schema: sessionResponseSchema })
        .catch(mapAvailability);
      return startSession(res);
    },

    /** Restores the session from SecureStore. Returns null when signed out or the session expired. */
    async restore(): Promise<User | null> {
      if (!(await tokenStore.read())) return null;
      try {
        return await authorized('/me', { schema: userSchema });
      } catch (error) {
        if (isAppError(error) && (error.status === 401 || error.kind === 'not_found')) {
          await tokenStore.clear();
          return null;
        }
        throw error;
      }
    },

    async signOut(): Promise<void> {
      const tokens = await tokenStore.read();
      await tokenStore.clear();
      if (tokens) {
        // Server-side invalidation is best effort; local tokens are already gone.
        await client
          .request('/auth/logout', { method: 'POST', json: { refreshToken: tokens.refreshToken }, responseType: 'none' })
          .catch(() => undefined);
      }
    },

    authorized,
  };
}

export const authService = createAuthService();
