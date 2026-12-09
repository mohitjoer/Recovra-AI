import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDb } from '@/lib/mongodb';
import { getSessionUser } from '@/lib/agent-auth';
import { unauthorizedResponse } from '@/lib/tenant';

const ALLOWED_COLLECTIONS = ['accounts', 'calls', 'queued_calls', 'campaigns', 'settings'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function sessionUserId(req: NextRequest): Promise<string | null> {
  const user = await getSessionUser(req);
  if (!user || user.id == null) return null;
  const userId = String(user.id);
  return userId.trim() === '' ? null : userId;
}

// Reject $where, $expr, $or, and any other operator document before the query runs.
function containsQueryOperator(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (key.startsWith('$')) return true;
    if (looksLikeOperator(child)) return true;
    if (containsQueryOperator(child)) return true;
  }
  return false;
}

function looksLikeOperator(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.keys(value as Record<string, unknown>).some((key) => key.startsWith('$'));
}

export async function GET(req: NextRequest) {
  try {
    const userId = await sessionUserId(req);
    if (!userId) {
      return unauthorizedResponse();
    }

    const tables = await db.getDatabaseCollections(userId);

    return NextResponse.json({
      dbType: 'MongoDB Atlas Cluster',
      connected: true,
      collections: tables.length,
      tables,
    });
  } catch {
    return NextResponse.json({ error: 'Database request failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await sessionUserId(req);
    if (!userId) {
      return unauthorizedResponse();
    }

    const body: unknown = await req.json();
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Invalid query payload' }, { status: 400 });
    }

    const database = await getDb();

    let collectionName = 'accounts';
    let filter: Record<string, unknown> = {};

    if (typeof body.collection === 'string') {
      collectionName = body.collection;
    } else if (typeof body.query === 'string') {
      const q = body.query.trim();
      if (q.startsWith('{') && q.endsWith('}')) {
        try {
          const parsed: unknown = JSON.parse(q);
          if (!isRecord(parsed)) {
            return NextResponse.json({ error: 'Query filter must be an object' }, { status: 400 });
          }
          filter = parsed;
        } catch {
          // ignore malformed JSON and keep the empty filter
        }
      } else {
        const words = q.split(/[\s.]+/);
        if (words[0]) collectionName = words[0].toLowerCase();
      }
    }

    if (!ALLOWED_COLLECTIONS.includes(collectionName)) {
      return NextResponse.json(
        { error: 'Access to this collection is restricted for multi-tenant security.' },
        { status: 403 }
      );
    }

    if (containsQueryOperator(filter)) {
      return NextResponse.json({ error: 'Query operators are not allowed' }, { status: 400 });
    }

    const scopedFilter: Record<string, unknown> = { ...filter };
    if (collectionName === 'settings') {
      scopedFilter.id = `user_${userId}`;
    } else {
      scopedFilter.userId = userId;
    }

    const safeCollection = database.collection(collectionName);
    const results = await safeCollection.find(scopedFilter).limit(25).toArray();

    const cleanResults = results.map((r: { _id?: { toString(): string }; id?: string }) => {
      const { _id, ...rest } = r;
      return { id: _id?.toString() || rest.id, ...rest };
    });

    return NextResponse.json({ success: true, results: cleanResults, count: cleanResults.length });
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
