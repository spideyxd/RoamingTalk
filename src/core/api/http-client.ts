import type { z } from 'zod';

import { env } from '@/core/config/env';
import { AppError } from '@/core/errors/app-error';
import { logger } from '@/core/logging/logger';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions<T> {
  method?: Method;
  /** JSON body. */
  json?: unknown;
  /** Form body (application/x-www-form-urlencoded). */
  form?: Record<string, string>;
  headers?: Record<string, string>;
  query?: Record<string, string | undefined>;
  /** Response validator. Required for JSON responses. */
  schema?: z.ZodType<T>;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Statuses that are not errors and are returned as `null` (e.g. 404 for "gone"). */
  nullOn?: number[];
  responseType?: 'json' | 'text' | 'none';
}

export interface HttpClient {
  request<T>(path: string, options?: RequestOptions<T>): Promise<T | null>;
}

function buildUrl(baseUrl: string, path: string, query?: Record<string, string | undefined>): string {
  const url = /^https?:\/\//.test(path) ? path : `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  if (!query) return url;
  const params = Object.entries(query)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return params ? `${url}${url.includes('?') ? '&' : '?'}${params}` : url;
}

function serverMessage(body: unknown): string | undefined {
  if (body && typeof body === 'object') {
    const record = body as Record<string, unknown>;
    for (const key of ['error', 'message', 'reason']) {
      const value = record[key];
      if (typeof value === 'string' && value.length > 0 && value.length < 300) return value;
    }
  }
  return undefined;
}

export interface HttpClientConfig {
  baseUrl: string;
  getHeaders?: () => Promise<Record<string, string>> | Record<string, string>;
  fetchImpl?: typeof fetch;
}

export function createHttpClient(config: HttpClientConfig): HttpClient {
  const fetchImpl = config.fetchImpl ?? fetch;

  return {
    async request<T>(path: string, options: RequestOptions<T> = {}): Promise<T | null> {
      const url = buildUrl(config.baseUrl, path, options.query);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? env.requestTimeoutMs);
      const onAbort = () => controller.abort();
      options.signal?.addEventListener('abort', onAbort);

      const headers: Record<string, string> = {
        Accept: options.responseType === 'text' ? 'text/markdown, text/plain' : 'application/json',
        ...(await config.getHeaders?.()),
        ...options.headers,
      };
      let body: string | undefined;
      if (options.json !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(options.json);
      } else if (options.form) {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
        body = new URLSearchParams(options.form).toString();
      }

      let response: Response;
      try {
        response = await fetchImpl(url, { method: options.method ?? 'GET', headers, body, signal: controller.signal });
      } catch (cause) {
        const aborted = controller.signal.aborted && !options.signal?.aborted;
        throw new AppError(aborted ? 'timeout' : 'network', `Request failed: ${path}`, { cause });
      } finally {
        clearTimeout(timeout);
        options.signal?.removeEventListener('abort', onAbort);
      }

      if (options.nullOn?.includes(response.status)) return null;

      const responseType = options.responseType ?? 'json';
      let parsed: unknown = null;
      if (responseType === 'text') parsed = await response.text();
      else if (responseType === 'json') parsed = await response.json().catch(() => null);

      if (!response.ok) {
        logger.warn('HTTP error', { path, status: response.status });
        throw new AppError(response.status === 404 ? 'not_found' : 'http', `HTTP ${response.status}: ${path}`, {
          status: response.status,
          userMessage: serverMessage(parsed),
        });
      }

      if (responseType === 'none') return null;
      if (!options.schema) return parsed as T;
      const result = options.schema.safeParse(parsed);
      if (!result.success) {
        logger.error('Response failed validation', { path, issues: result.error.issues.length });
        throw new AppError('validation', `Invalid response: ${path}`, { cause: result.error });
      }
      return result.data;
    },
  };
}

/** Client for esimrules.com (content + /pay/* checkout API). */
export const siteClient = createHttpClient({ baseUrl: env.siteOrigin });
