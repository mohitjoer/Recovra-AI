import { NextRequest, NextResponse } from 'next/server';
import { db, getAccountByIdUnscoped } from '@/lib/db';
import { Account, CallDisposition, CallRecord } from '@/lib/types';
import { getTenantFromRequest, unauthorizedResponse } from '@/lib/tenant';
import { getSessionUser, isAgentAuthorized } from '@/lib/agent-auth';
import { sendPostCallDebtorEmail } from '@/lib/email';

const DISPOSITIONS: readonly CallDisposition[] = [
  'PROMISE_TO_PAY',
  'SETTLEMENT_OFFERED',
  'PAYMENT_PLAN',
  'DISPUTE_RAISED',
  'HARDSHIP',
  'CALL_BACK',
  'REFUSAL',
  'NO_ANSWER',
  'VOICEMAIL',
];

const CALL_STATUSES: readonly CallRecord['status'][] = ['COMPLETED', 'IN_PROGRESS', 'FAILED', 'VOICEMAIL'];
const SENTIMENTS: readonly CallRecord['sentiment'][] = ['POSITIVE', 'NEUTRAL', 'DEFENSIVE', 'ANXIOUS', 'ANGRY'];

function sessionUserId(user: unknown): string {
  if (!user || typeof user !== 'object' || !('id' in user)) return '';
  const id = (user as { id?: unknown }).id;
  if (typeof id !== 'string' && typeof id !== 'number') return '';
  return String(id).trim();
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function clampCompliance(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 100) return 100;
  return value;
}

function clientSummary(value: unknown): string {
  const raw =
    typeof value === 'string' && value.trim() ? value.trim() : 'Call handled by AI Voice Agent.';
  const stripped = raw.replace(/(?:^|\s)room:\S+/g, ' ').replace(/\s+/g, ' ').trim();
  return stripped || 'Call handled by AI Voice Agent.';
}

function isPromiseDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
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

export async function GET(req: NextRequest) {
  const tenant = await getTenantFromRequest(req);
  if (!tenant) {
    return unauthorizedResponse();
  }

  const calls = await db.getCalls(tenant.userId);
  return NextResponse.json({ calls });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }
    const payload = body as Record<string, unknown>;
    if (typeof payload.accountId !== 'string' || !payload.accountId.trim()) {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }
    const accountId = payload.accountId.trim();

    const sessionUser = await getSessionUser(req);
    const signedInUserId = sessionUserId(sessionUser);

    let userId: string;
    let account: Account | null;
    if (signedInUserId) {
      account = await db.getAccountById(accountId, signedInUserId);
      if (!account) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      userId = signedInUserId;
    } else if (isAgentAuthorized(req)) {
      account = await getAccountByIdUnscoped(accountId);
      if (!account) {
        return NextResponse.json({ error: 'Account not found' }, { status: 404 });
      }
      const ownerId = typeof account.userId === 'string' ? account.userId.trim() : '';
      if (!ownerId) {
        return NextResponse.json({ error: 'Account is not assigned to a tenant' }, { status: 422 });
      }
      userId = ownerId;
    } else {
      return unauthorizedResponse();
    }

    const disposition = oneOf(payload.disposition, DISPOSITIONS, 'CALL_BACK');
    const complianceScore = clampCompliance(payload.complianceScore);
    const miniMirandaPassed = typeof payload.miniMirandaPassed === 'boolean' ? payload.miniMirandaPassed : false;
    const amountPromised =
      typeof payload.amountPromised === 'number' && Number.isFinite(payload.amountPromised)
        ? payload.amountPromised
        : undefined;
    const promisedDate =
      typeof payload.promisedDate === 'string' && payload.promisedDate.trim() ? payload.promisedDate.trim() : undefined;

    const newCall: CallRecord = {
      id: await db.createCallId(),
      userId,
      accountId: account.id,
      debtorName: account.name,
      startTime:
        typeof payload.startTime === 'string' && payload.startTime.trim()
          ? payload.startTime.trim()
          : new Date().toISOString(),
      durationSeconds:
        typeof payload.durationSeconds === 'number' &&
        Number.isFinite(payload.durationSeconds) &&
        payload.durationSeconds >= 0
          ? payload.durationSeconds
          : 120,
      status: oneOf(payload.status, CALL_STATUSES, 'COMPLETED'),
      disposition,
      sentiment: oneOf(payload.sentiment, SENTIMENTS, 'POSITIVE'),
      complianceScore,
      miniMirandaPassed,
      transcript: Array.isArray(payload.transcript) ? (payload.transcript as CallRecord['transcript']) : [],
      summary: clientSummary(payload.summary),
      amountPromised,
      promisedDate,
    };

    const saved = await db.addCall(newCall, userId);

    if (
      disposition === 'PROMISE_TO_PAY' &&
      amountPromised !== undefined &&
      amountPromised > 0 &&
      promisedDate &&
      typeof account.currentBalance === 'number' &&
      Number.isFinite(account.currentBalance) &&
      amountPromised <= account.currentBalance &&
      isPromiseDate(promisedDate)
    ) {
      await db.recordPromiseToPay(account.id, amountPromised, promisedDate, 'Scheduled Debit', userId);
    }

    if (typeof account.email === 'string' && account.email.trim()) {
      const settings = await db.getQueueSettings(userId);
      const companyName = settings.brandName || settings.companyName || 'Recovra';
      sendPostCallDebtorEmail({
        account,
        call: saved,
        companyName,
      }).catch((err) => {
        console.error('[PostCallEmail] Failed to dispatch post-call email:', err?.message || err);
      });
    }

    return NextResponse.json(saved, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
