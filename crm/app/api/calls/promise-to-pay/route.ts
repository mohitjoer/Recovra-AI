import { NextRequest, NextResponse } from 'next/server';
import { db, getAccountByIdUnscoped } from '@/lib/db';
import { Account } from '@/lib/types';
import { getSessionUser, isAgentAuthorized } from '@/lib/agent-auth';

function sessionUserId(user: unknown): string {
  if (!user || typeof user !== 'object' || !('id' in user)) return '';
  const id = (user as { id?: unknown }).id;
  if (typeof id !== 'string' && typeof id !== 'number') return '';
  return String(id).trim();
}

function isPromiseDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parsed.getTime() >= today.getTime();
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser(req);
    const signedInUserId = sessionUserId(sessionUser);
    const agent = isAgentAuthorized(req);
    if (!signedInUserId && !agent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Missing required PTP parameters' }, { status: 400 });
    }
    const payload = body as Record<string, unknown>;
    const { accountId, amount, date, method } = payload;
    if (typeof accountId !== 'string' || !accountId.trim() || amount == null || amount === '' || date == null || date === '') {
      return NextResponse.json({ error: 'Missing required PTP parameters' }, { status: 400 });
    }

    let userId: string;
    let account: Account | null;
    if (signedInUserId) {
      account = await db.getAccountById(accountId.trim(), signedInUserId);
      if (!account) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      userId = signedInUserId;
    } else {
      account = await getAccountByIdUnscoped(accountId.trim());
      if (!account) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      const ownerId = typeof account.userId === 'string' ? account.userId.trim() : '';
      if (!ownerId) {
        return NextResponse.json({ error: 'Account is not assigned to a tenant' }, { status: 422 });
      }
      userId = ownerId;
    }

    if (typeof account.currentBalance !== 'number' || !Number.isFinite(account.currentBalance)) {
      return NextResponse.json({ error: 'Account balance is not available' }, { status: 400 });
    }
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0 || amount > account.currentBalance) {
      return NextResponse.json(
        { error: 'amount must be a finite number greater than 0 and no greater than the current balance' },
        { status: 400 }
      );
    }
    if (!isPromiseDate(date)) {
      return NextResponse.json({ error: 'date must be YYYY-MM-DD and not in the past' }, { status: 400 });
    }

    const methodText = typeof method === 'string' && method.trim() ? method.trim() : 'Online Portal';
    const updatedAccount = await db.recordPromiseToPay(account.id, amount, date, methodText, userId);
    if (!updatedAccount) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `PTP logged for ${account.id}: $${amount} on ${date}`,
      account: updatedAccount,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
