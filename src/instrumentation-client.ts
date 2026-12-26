import * as Sentry from "@sentry/nextjs";
import { getPublicEnv } from "@/lib/public-env";

const { NEXT_PUBLIC_SENTRY_DSN } = getPublicEnv();

Sentry.init({
  dsn: NEXT_PUBLIC_SENTRY_DSN,
  enabled: Boolean(NEXT_PUBLIC_SENTRY_DSN),
  tracesSampleRate: 0.1,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
