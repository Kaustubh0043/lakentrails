type Env = Record<string, string | undefined>;
export function deployment(env: Env = process.env) {
  if (env.VERCEL === "1") {
    if (env.NODE_ENV !== "production") return null;
    if (env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview")
      return env.VERCEL_ENV;
    return null;
  }
  if (env.VERCEL || (env.VERCEL_ENV && env.VERCEL_ENV !== "development"))
    return null;
  return "development";
}

export function reviewsAvailable(env: Env = process.env) {
  return deployment(env) === "production" && !!env.MONGODB_URI?.trim();
}

type SecretName =
  | "BOOKING_MONGODB_URI"
  | "BOOKING_OTP_SECRET"
  | "ADMIN_ACCOUNTS_JSON"
  | "ADMIN_OWNER_EMAILS"
  | "RESEND_API_KEY"
  | "BOOKING_FROM_EMAIL"
  | "BOOKING_REPLY_TO_EMAIL"
  | "BOOKING_OWNER_EMAILS";
export function privateSetting(key: SecretName, env: Env = process.env) {
  const scope = deployment(env);
  if (!scope) return undefined;
  if (scope === "production") return env[key];
  const value = env["TEST_" + key];
  return value && value !== env[key] ? value : undefined;
}
export function databaseTarget(env: Env = process.env) {
  const scope = deployment(env);
  const uri = privateSetting("BOOKING_MONGODB_URI", env);
  if (!scope || !uri) return null;
  const name =
    scope === "production"
      ? "lakentrails_bookings"
      : "lakentrails_bookings_" + scope;
  if (scope !== "production" && env.TEST_BOOKING_ACCESS !== name) return null;
  const local =
    scope === "development" &&
    /^mongodb:\/\/127\.0\.0\.1:\d+\/(?:lakentrails_bookings_development)?(?:\?directConnection=true)?$/.test(
      uri,
    );
  if (!local) {
    if (
      !/^mongodb\+srv:\/\/[^/@\s]+:[^/@\s]+@[\w.-]+\.mongodb\.net\//i.test(uri)
    )
      return null;
    if (!URL.canParse(uri)) return null;
    const url = new URL(uri);
    if (url.pathname !== "/" && url.pathname !== "/" + name) return null;
    for (const [k, v] of url.searchParams) {
      if (/^(tls|ssl)$/i.test(k) && v !== "true") return null;
      if (/allowinvalid|insecure|proxy|tlsdisable/i.test(k)) return null;
    }
  }
  return { name, uri, local, scope };
}

export function permittedRoles(name: string, roles: unknown) {
  if (!Array.isArray(roles) || roles.length !== 1) return false;
  return roles[0]?.db === name && roles[0]?.role === "readWrite";
}
export function deliveryAllowed(email: string, env: Env = process.env) {
  const scope = deployment(env);
  if (!scope) return false;
  if (scope === "production") return true;
  return (
    !!email &&
    !!env.TEST_MAIL_RECIPIENTS?.split(",").some(
      (item) => item.trim().toLowerCase() === email.toLowerCase(),
    )
  );
}
