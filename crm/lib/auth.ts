import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { mongoDb } from './mongodb';

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret || authSecret.length < 32) {
  throw new Error('BETTER_AUTH_SECRET must be set and at least 32 characters long');
}

/** Absolute http(s) origin with no path, query, hash, or credentials. Invalid values are dropped. */
function absoluteHttpOrigin(value: string | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password) return null;
  if (url.pathname !== '/' || url.search || url.hash) return null;
  // Wildcards are not a single origin. better-auth would treat "*" as a pattern.
  if (!url.hostname || url.hostname.includes('*') || value.includes('*')) return null;
  return url.origin;
}

// Static allowlist. Never append the request Origin or Referer — that disables CSRF checks.
function trustedOriginList(): string[] {
  const origins = new Set<string>(['http://localhost:3000', 'http://127.0.0.1:3000']);
  for (const candidate of [process.env.BETTER_AUTH_URL, process.env.NEXT_PUBLIC_APP_URL]) {
    const origin = absoluteHttpOrigin(candidate);
    if (origin) origins.add(origin);
  }
  return [...origins];
}

export const auth = betterAuth({
  database: mongodbAdapter(mongoDb),
  baseURL:
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000'),
  secret: authSecret,
  trustedOrigins: trustedOriginList(),
  emailAndPassword: {
    enabled: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'Recovery Officer',
        input: false,
      },
      organization: {
        type: 'string',
        defaultValue: 'Recovra',
        input: false,
      },
    },
  },
});
