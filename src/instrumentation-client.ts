import { publicEnv } from "@/config/env";

/*
  Browser error reporting (Sentry / GlitchTip), only when NEXT_PUBLIC_SENTRY_DSN is
  set. Loaded lazily so the SDK never counts against the initial JS budget.
*/
const dsn = publicEnv.NEXT_PUBLIC_SENTRY_DSN;
const SAMPLE_RATE = 0.1;

if (dsn) {
  void import("@sentry/nextjs").then((Sentry) => Sentry.init({ dsn, tracesSampleRate: SAMPLE_RATE }));
}
