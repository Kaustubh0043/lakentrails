/**
 * Public site feature flags.
 *
 * The AI Concierge will be implemented in a later phase. Keep the flag off
 * until the server-side integration is ready so public visitors never see a
 * non-functional control.
 */
export const AI_CONCIERGE_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_AI_CONCIERGE === "true";

/**
 * Local-only preview of the reserved AI Concierge button. It is intentionally
 * disabled and does not simulate any AI behaviour.
 */
export const AI_CONCIERGE_DEV_PREVIEW =
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_AI_CONCIERGE_PREVIEW === "true";
