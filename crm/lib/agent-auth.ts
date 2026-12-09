import { createHash, timingSafeEqual } from 'node:crypto';
import { auth } from './auth';

function bearerToken(req: Request): string | undefined {
  return req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1];
}

function hashesMatch(apiKey: string, token: string): boolean {
  const expected = createHash('sha256').update(apiKey).digest();
  const supplied = createHash('sha256').update(token).digest();
  return timingSafeEqual(expected, supplied);
}

/** True only when CRM_AGENT_API_KEY is non-empty and the Bearer token matches it. */
export function isAgentAuthorized(req: Request): boolean {
  const apiKey = process.env.CRM_AGENT_API_KEY;
  if (!apiKey) return false;
  const token = bearerToken(req);
  if (!token) return false;
  return hashesMatch(apiKey, token);
}

export async function getSessionUser(req: Request) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    return session?.user ?? null;
  } catch {
    return null;
  }
}

export async function isAgentOrSessionAuthorized(req: Request): Promise<boolean> {
  const apiKey = process.env.CRM_AGENT_API_KEY;
  const token = bearerToken(req);

  if (apiKey && token && hashesMatch(apiKey, token)) return true;

  const session = await auth.api.getSession({ headers: req.headers });
  return !!session?.user;
}
