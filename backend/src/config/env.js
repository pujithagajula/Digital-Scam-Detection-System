export function validateEnvironment(env = process.env) {
  const errors = [];
  if (!env.MONGODB_URI) errors.push("MONGODB_URI is required.");
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) {
    errors.push("JWT_SECRET must be set to at least 32 characters.");
  }
  if (env.AUTH_COOKIE_SAME_SITE && !["lax", "strict", "none"].includes(env.AUTH_COOKIE_SAME_SITE.toLowerCase())) {
    errors.push("AUTH_COOKIE_SAME_SITE must be lax, strict, or none.");
  }
  if (env.AUTH_COOKIE_SAME_SITE?.toLowerCase() === "none" && env.NODE_ENV === "production" && env.AUTH_COOKIE_SECURE !== "true") {
    errors.push("AUTH_COOKIE_SECURE=true is required when AUTH_COOKIE_SAME_SITE=none in production.");
  }
  for (const [key, maximum] of [["API_RATE_LIMIT_MAX", 10000], ["AUTH_RATE_LIMIT_MAX", 1000], ["API_RATE_LIMIT_WINDOW_MS", 3600000]]) {
    if (env[key] !== undefined && (!/^\d+$/.test(env[key]) || Number(env[key]) < 1 || Number(env[key]) > maximum)) {
      errors.push(`${key} must be a positive integer no greater than ${maximum}.`);
    }
  }
  if (env.TRUST_PROXY !== undefined && (!/^\d+$/.test(env.TRUST_PROXY) || Number(env.TRUST_PROXY) > 10)) {
    errors.push("TRUST_PROXY must be a hop count from 0 to 10.");
  }

  if (errors.length) {
    throw new Error(`Invalid environment configuration: ${errors.join(" ")}`);
  }
}
