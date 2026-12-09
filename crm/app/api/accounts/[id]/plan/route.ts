import { NextRequest, NextResponse } from 'next/server';
import { db, getAccountByIdUnscoped } from '@/lib/db';
import { getSessionUser, isAgentAuthorized } from '@/lib/agent-auth';
import { Account } from '@/lib/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function withinOneCent(left: number, right: number): boolean {
  return Math.abs(Math.round(left * 100) - Math.round(right * 100)) <= 1;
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
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Invalid payment plan' }, { status: 400 });
    }

    const { monthlyAmount, months } = body;
    if (typeof monthlyAmount !== 'number' || !Number.isFinite(monthlyAmount) || monthlyAmount <= 0) {
      return NextResponse.json({ error: 'monthlyAmount must be a finite number greater than 0' }, { status: 400 });
    }
    if (typeof months !== 'number' || !Number.isInteger(months) || months < 1 || months > 12) {
      return NextResponse.json({ error: 'months must be an integer from 1 to 12' }, { status: 400 });
    }

    const balance = loaded.account.currentBalance;
    const product = monthlyAmount * months;
    if (typeof balance !== 'number' || !Number.isFinite(balance) || !Number.isFinite(product) || !withinOneCent(product, balance)) {
      return NextResponse.json(
        { error: 'monthlyAmount times months must match the account balance within one cent' },
        { status: 400 }
      );
    }

    let startDate = new Date().toISOString().split('T')[0];
    if (body.startDate !== undefined) {
      if (typeof body.startDate !== 'string' || body.startDate.trim() === '' || body.startDate.trim().length > 40) {
        return NextResponse.json({ error: 'startDate must be a non-empty string' }, { status: 400 });
      }
      startDate = body.startDate.trim();
    }

    const { userId } = loaded;
    const updated = await db.updateAccount(
      id,
      {
        status: 'INSTALLMENT_PLAN',
        paymentPlan: {
          monthlyAmount,
          months,
          startDate,
          remainingBalance: balance,
        },
      },
      userId
    );
    if (!updated) {
      return NextResponse.json({ error: 'Account not found or access denied' }, { status: 404 });
    }

    await db.addNote(
      id,
      `Enrolled in ${months}-month payment plan: $${monthlyAmount}/mo starting ${startDate}`,
      'AI Voice Agent',
      userId
    );

    return NextResponse.json({ success: true, account: updated });
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
