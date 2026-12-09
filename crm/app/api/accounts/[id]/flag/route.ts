import { NextRequest, NextResponse } from 'next/server';
import { db, getAccountByIdUnscoped } from '@/lib/db';
import { getSessionUser, isAgentAuthorized } from '@/lib/agent-auth';
import { Account } from '@/lib/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

async function loadAccountForWrite(
  req: NextRequest,
  id: string
): Promise<{ account: Account; userId: string } | { error: 401 | 404 }> {
  const sessionUser = await getSessionUser(req);
  if (sessionUser) {
    if (sessionUser.id == null || String(sessionUser.id).trim() === '') {
      return { error: 401 };
    }
    const userId = String(sessionUser.id);
    const account = await db.getAccountById(id, userId);
    if (!account) return { error: 404 };
    return { account, userId };
  }

  if (isAgentAuthorized(req)) {
    const account = await getAccountByIdUnscoped(id);
    if (!account || account.userId == null || String(account.userId).trim() === '') {
      return { error: 404 };
    }
    return { account, userId: String(account.userId) };
  }

  return { error: 401 };
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const loaded = await loadAccountForWrite(req, id);
    if ('error' in loaded) {
      if (loaded.error === 401) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.json({ error: 'Account not found or access denied' }, { status: 404 });
    }

    const body: unknown = await req.json();
    if (!isRecord(body) || typeof body.category !== 'string' || body.category.trim() === '') {
      return NextResponse.json({ error: 'category must be a non-empty string' }, { status: 400 });
    }
    if (body.notes !== undefined && typeof body.notes !== 'string') {
      return NextResponse.json({ error: 'notes must be a string' }, { status: 400 });
    }

    const category = body.category.trim();
    const notes = typeof body.notes === 'string' ? body.notes : '';
    const status = category.includes('HARDSHIP') ? 'HARDSHIP_HOLD' : 'DISPUTED';
    const { userId } = loaded;

    const updated = await db.updateAccount(id, { status }, userId);
    if (!updated) {
      return NextResponse.json({ error: 'Account not found or access denied' }, { status: 404 });
    }

    await db.addNote(id, `Flagged [${category}]: ${notes}`, 'AI Voice Agent', userId);
    return NextResponse.json({ success: true, account: updated });
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
