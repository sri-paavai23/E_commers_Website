import * as Sentry from "@sentry/nextjs";

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return;
    }

    const { validateServerEnv } = await import("@/lib/env");
    const env = validateServerEnv();

    if (env.SENTRY_DSN) {
      Sentry.init({
        dsn: env.SENTRY_DSN,
        enabled: true,
        tracesSampleRate: 0.1,
      });
    }
  }
}

export const onRequestError = Sentry.captureRequestError;
