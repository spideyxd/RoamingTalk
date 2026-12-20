type Level = 'debug' | 'info' | 'warn' | 'error';
type Context = Record<string, unknown>;

const SENSITIVE_KEY = /email|token|password|secret|authorization|payurl|recipient|qr|activation/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

/** Removes values that must never reach logs or crash reports. */
export function redact(context: Context): Context {
  const out: Context = {};
  for (const [key, value] of Object.entries(context)) {
    if (SENSITIVE_KEY.test(key)) out[key] = '[redacted]';
    else if (typeof value === 'string') out[key] = value.replace(EMAIL, '[email]');
    else out[key] = value;
  }
  return out;
}

export interface LogSink {
  log(level: Level, message: string, context: Context): void;
}

const consoleSink: LogSink = {
  log(level, message, context) {
    if (!__DEV__ && level === 'debug') return;
    const fn = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    fn(`[${level}] ${message}`, context);
  },
};

let sinks: LogSink[] = [consoleSink];

/** Integration point for crash reporting / monitoring (e.g. Sentry). */
export function addLogSink(sink: LogSink): void {
  sinks = [...sinks, sink];
}

function emit(level: Level, message: string, context: Context = {}): void {
  const safe = redact(context);
  for (const sink of sinks) sink.log(level, message, safe);
}

export const logger = {
  debug: (message: string, context?: Context) => emit('debug', message, context),
  info: (message: string, context?: Context) => emit('info', message, context),
  warn: (message: string, context?: Context) => emit('warn', message, context),
  error: (message: string, context?: Context) => emit('error', message, context),
};
