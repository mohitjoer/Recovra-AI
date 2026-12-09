import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/agent-auth';
import { unauthorizedResponse, notFoundOrForbiddenResponse } from '@/lib/tenant';
import { Account, AccountStatus } from '@/lib/types';

const ACCOUNT_STATUSES: readonly AccountStatus[] = [
  'ACTIVE',
  'PROMISE_TO_PAY',
  'INSTALLMENT_PLAN',
  'SETTLED',
  'DISPUTED',
  'HARDSHIP_HOLD',
  'UNREACHABLE',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && (ACCOUNT_STATUSES as readonly string[]).includes(value);
}

async function sessionUserId(req: NextRequest): Promise<string | null> {
  const user = await getSessionUser(req);
  if (!user || user.id == null) return null;
  const userId = String(user.id);
  return userId.trim() === '' ? null : userId;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const userId = await sessionUserId(req);
  if (!userId) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const account = await db.getAccountById(id, userId);
  if (!account) {
    return notFoundOrForbiddenResponse('Account');
  }
  return NextResponse.json(account);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await sessionUserId(req);
    if (!userId) {
      return unauthorizedResponse();
    }

    const { id } = await params;
    const body: unknown = await req.json();
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Invalid account payload' }, { status: 400 });
    }

    const updates: Partial<Account> = {};

    if ('name' in body) {
      if (typeof body.name !== 'string' || body.name.trim() === '') {
        return NextResponse.json({ error: 'name must be a non-empty string' }, { status: 400 });
      }
      updates.name = body.name.trim();
    }
    if ('phone' in body) {
      if (typeof body.phone !== 'string' || body.phone.trim() === '') {
        return NextResponse.json({ error: 'phone must be a non-empty string' }, { status: 400 });
      }
      updates.phone = body.phone.trim();
    }
    if ('email' in body) {
      if (typeof body.email !== 'string') {
        return NextResponse.json({ error: 'email must be a string' }, { status: 400 });
      }
      updates.email = body.email.trim();
    }
    if ('country' in body) {
      if (typeof body.country !== 'string') {
        return NextResponse.json({ error: 'country must be a string' }, { status: 400 });
      }
      updates.country = body.country.trim();
    }
    if ('originalCreditor' in body) {
      if (typeof body.originalCreditor !== 'string' || body.originalCreditor.trim() === '') {
        return NextResponse.json({ error: 'originalCreditor must be a non-empty string' }, { status: 400 });
      }
      updates.originalCreditor = body.originalCreditor.trim();
    }
    if ('currentBalance' in body) {
      if (typeof body.currentBalance !== 'number' || !Number.isFinite(body.currentBalance)) {
        return NextResponse.json({ error: 'currentBalance must be a finite number' }, { status: 400 });
      }
      updates.currentBalance = body.currentBalance;
    }
    if ('originalBalance' in body) {
      if (typeof body.originalBalance !== 'number' || !Number.isFinite(body.originalBalance)) {
        return NextResponse.json({ error: 'originalBalance must be a finite number' }, { status: 400 });
      }
      updates.originalBalance = body.originalBalance;
    }
    if ('daysPastDue' in body) {
      if (typeof body.daysPastDue !== 'number' || !Number.isInteger(body.daysPastDue) || body.daysPastDue < 0) {
        return NextResponse.json({ error: 'daysPastDue must be an integer greater than or equal to 0' }, { status: 400 });
      }
      updates.daysPastDue = body.daysPastDue;
    }
    if ('status' in body) {
      if (!isAccountStatus(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }
      updates.status = body.status;
    }
    if ('maxDiscountPercent' in body) {
      if (
        typeof body.maxDiscountPercent !== 'number' ||
        !Number.isFinite(body.maxDiscountPercent) ||
        body.maxDiscountPercent < 0 ||
        body.maxDiscountPercent > 100
      ) {
        return NextResponse.json({ error: 'maxDiscountPercent must be a finite number between 0 and 100' }, { status: 400 });
      }
      updates.maxDiscountPercent = body.maxDiscountPercent;
    }
    if ('riskScore' in body) {
      if (typeof body.riskScore !== 'number' || !Number.isFinite(body.riskScore)) {
        return NextResponse.json({ error: 'riskScore must be a finite number' }, { status: 400 });
      }
      updates.riskScore = body.riskScore;
    }

    const existing = await db.getAccountById(id, userId);
    if (!existing) {
      return notFoundOrForbiddenResponse('Account');
    }
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(existing);
    }

    const updated = await db.updateAccount(id, updates, userId);
    if (!updated) {
      return notFoundOrForbiddenResponse('Account');
    }
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
