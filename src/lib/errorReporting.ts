
type CaptureFn = (err: unknown, context?: Record<string, unknown>) => void;

const consoleCapture: CaptureFn = (err, context) => {
    if (context) console.error('[Error]', err, context);
    else console.error('[Error]', err);
};

let capture: CaptureFn = consoleCapture;
let initialized = false;

export function initErrorReporting(): void {
    if (initialized) return;
    initialized = true;

    const dsn = import.meta.env.VITE_SENTRY_DSN;
    if (!dsn || typeof window === 'undefined') return;

    import('@sentry/react')
        .then((Sentry) => {
            Sentry.init({
                dsn,
                environment: import.meta.env.MODE,
                tracesSampleRate: 0,
                replaysSessionSampleRate: 0,
                replaysOnErrorSampleRate: 0,
            });
            capture = (err, context) => {
                Sentry.captureException(err, context ? { extra: context } : undefined);
            };
        })
        .catch(() => undefined);
}

export function captureException(err: unknown, context?: Record<string, unknown>): void {
    capture(err, context);
}
