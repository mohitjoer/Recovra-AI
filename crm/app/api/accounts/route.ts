import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/agent-auth';
import { unauthorizedResponse } from '@/lib/tenant';
import { Account, AccountStatus, DpdBucket } from '@/lib/types';

const ACCOUNT_STATUSES: readonly AccountStatus[] = [
  'ACTIVE',
  'PROMISE_TO_PAY',
  'INSTALLMENT_PLAN',
  'SETTLED',
  'DISPUTED',
  'HARDSHIP_HOLD',
  'UNREACHABLE',
];

const DPD_BUCKETS: readonly DpdBucket[] = ['CURRENT', '30_DPD', '60_DPD', '90_DPD', '120_PLUS_CHARGE_OFF'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isAccountStatus(value: unknown): value is AccountStatus {
  return typeof value === 'string' && (ACCOUNT_STATUSES as readonly string[]).includes(value);
}

function isDpdBucket(value: unknown): value is DpdBucket {
  return typeof value === 'string' && (DPD_BUCKETS as readonly string[]).includes(value);
}

async function sessionUserId(req: NextRequest): Promise<string | null> {
  const user = await getSessionUser(req);
  if (!user || user.id == null) return null;
  const userId = String(user.id);
  return userId.trim() === '' ? null : userId;
}

function requiredText(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function finiteOrNull(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value;
}

function bucketForDays(daysPastDue: number): DpdBucket {
  if (daysPastDue >= 120) return '120_PLUS_CHARGE_OFF';
  if (daysPastDue >= 90) return '90_DPD';
  if (daysPastDue >= 60) return '60_DPD';
  if (daysPastDue >= 30) return '30_DPD';
  return 'CURRENT';
}

function clampDiscount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 20;
  return Math.min(100, Math.max(0, value));
}

export async function GET(req: NextRequest) {
  const userId = await sessionUserId(req);
  if (!userId) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const bucket = searchParams.get('bucket');
  const query = searchParams.get('q')?.toLowerCase();

  let accounts = await db.getAccounts(userId);

  if (status && status !== 'ALL') {
    accounts = accounts.filter((a) => a.status === status);
  }
  if (bucket && bucket !== 'ALL') {
    accounts = accounts.filter((a) => a.bucket === bucket);
  }
  if (query) {
    accounts = accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(query) ||
        a.id.toLowerCase().includes(query) ||
        a.phone.includes(query) ||
        a.originalCreditor.toLowerCase().includes(query)
    );
  }

  const metrics = await db.getMetrics(userId);
  return NextResponse.json({ accounts, metrics });
}

export async function POST(req: NextRequest) {
  try {
    const userId = await sessionUserId(req);
    if (!userId) {
      return unauthorizedResponse();
    }

    const body: unknown = await req.json();
    if (!isRecord(body)) {
      return NextResponse.json({ error: 'Invalid account payload' }, { status: 400 });
    }

    const name = requiredText(body.name);
    const phone = requiredText(body.phone);
    const originalCreditor = requiredText(body.originalCreditor);
    if (!name || !phone || !originalCreditor) {
      return NextResponse.json(
        { error: 'name, phone, and originalCreditor must be non-empty strings' },
        { status: 400 }
      );
    }

    if (body.email !== undefined && typeof body.email !== 'string') {
      return NextResponse.json({ error: 'email must be a string' }, { status: 400 });
    }
    if (body.country !== undefined && typeof body.country !== 'string') {
      return NextResponse.json({ error: 'country must be a string' }, { status: 400 });
    }

    let currentBalance = 0;
    if (body.currentBalance !== undefined) {
      const parsed = finiteOrNull(body.currentBalance);
      if (parsed === null) {
        return NextResponse.json({ error: 'currentBalance must be a finite number' }, { status: 400 });
      }
      currentBalance = parsed;
    }

    let originalBalance = currentBalance;
    if (body.originalBalance !== undefined) {
      const parsed = finiteOrNull(body.originalBalance);
      if (parsed === null) {
        return NextResponse.json({ error: 'originalBalance must be a finite number' }, { status: 400 });
      }
      originalBalance = parsed;
    }

    let daysPastDue = 0;
    if (body.daysPastDue !== undefined) {
      if (typeof body.daysPastDue !== 'number' || !Number.isInteger(body.daysPastDue) || body.daysPastDue < 0) {
        return NextResponse.json({ error: 'daysPastDue must be an integer greater than or equal to 0' }, { status: 400 });
      }
      daysPastDue = body.daysPastDue;
    }

    let status: AccountStatus = 'ACTIVE';
    if (body.status !== undefined) {
      if (!isAccountStatus(body.status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
      }
      status = body.status;
    }

    let riskScore = 50;
    if (body.riskScore !== undefined) {
      const parsed = finiteOrNull(body.riskScore);
      if (parsed === null) {
        return NextResponse.json({ error: 'riskScore must be a finite number' }, { status: 400 });
      }
      riskScore = parsed;
    }

    const id = await db.createAccountId();
    const account: Account = {
      id,
      userId,
      name,
      phone,
      email: typeof body.email === 'string' ? body.email.trim() : '',
      originalCreditor,
      accountNumber: id,
      originalBalance,
      currentBalance,
      daysPastDue,
      bucket: isDpdBucket(body.bucket) ? body.bucket : bucketForDays(daysPastDue),
      status,
      riskScore,
      maxDiscountPercent: clampDiscount(body.maxDiscountPercent),
      notes: [],
    };
    if (typeof body.country === 'string' && body.country.trim() !== '') {
      account.country = body.country.trim();
    }

    await db.addAccount(account, userId);
    return NextResponse.json(account, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
