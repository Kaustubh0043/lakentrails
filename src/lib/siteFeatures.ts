/**
 * Public site feature flags.
 *
 * The AI concierge is live and guarded by the server route at
 * `/api/concierge`. Set `NEXT_PUBLIC_ENABLE_AI_CONCIERGE=false` to hide the
 * button without removing the route (for example while rotating a key).
 */
export const AI_CONCIERGE_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_AI_CONCIERGE !== "false";

/**
 * Local-only preview flag retained for parity with the earlier placeholder.
 * The real concierge is controlled by `AI_CONCIERGE_ENABLED`.
 */
export const AI_CONCIERGE_DEV_PREVIEW =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_AI_CONCIERGE_PREVIEW === "true";
