import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/agent-auth';
import { getLiveKitClients } from '@/lib/livekit-server';
import { Account, CallRecord, QueuedCall } from '@/lib/types';

const E164 = /^\+[1-9]\d{7,14}$/;

function sessionUserId(user: unknown): string {
  if (!user || typeof user !== 'object' || !('id' in user)) return '';
  const id = (user as { id?: unknown }).id;
  if (typeof id !== 'string' && typeof id !== 'number') return '';
  return String(id).trim();
}

function toE164(raw: string | undefined | null): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (!cleaned) return null;
  const formatted = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  return E164.test(formatted) ? formatted : null;
}

function spokenBalance(account: Account): number {
  const overdue = account.overdueAmount;
  if (typeof overdue === 'number' && Number.isFinite(overdue) && overdue > 0) return overdue;
  return account.currentBalance;
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser(req);
    const userId = sessionUserId(sessionUser);
    if (!userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof (body as { accountId?: unknown }).accountId !== 'string') {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }
    const accountId = (body as { accountId: string }).accountId.trim();
    if (!accountId) {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }

    const account = await db.getAccountById(accountId, userId);
    if (!account) {
      return NextResponse.json({ error: 'Account not found or access denied' }, { status: 404 });
    }

    const storedPhone = account.phone?.trim() ?? '';
    if (!storedPhone) {
      return NextResponse.json({ error: 'No phone number on this account for an outbound call' }, { status: 400 });
    }
    const formattedPhone = toE164(storedPhone);
    if (!formattedPhone) {
      return NextResponse.json(
        { error: `Invalid phone format: ${storedPhone}. Outbound calls require E.164 format (e.g. +15555550100).` },
        { status: 400 }
      );
    }

    const dueAmount = spokenBalance(account);

    const { agentDispatchClient } = getLiveKitClients();
    const agentName = (process.env.LIVEKIT_AGENT_NAME ?? 'recovra-collection-agent').trim();
    const roomName = `call-${randomUUID().slice(0, 12)}`;
    const participantIdentity = `borrower-${account.id}`;

    const settings = await db.getQueueSettings(userId);
    const companyName = settings.companyName || settings.brandName || 'Recovra';
    const balanceLabel = dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    const metadata = JSON.stringify({
      accountId: account.id,
      debtorName: account.name,
      companyName,
      originalCreditor: account.originalCreditor,
      currentBalance: dueAmount,
      daysPastDue: account.daysPastDue,
      maxDiscountPercent: account.maxDiscountPercent,
      phone_number: formattedPhone,
      participantIdentity,
      customPrompt: settings.customPrompt || undefined,
      greetingTemplate: settings.greetingTemplate || undefined,
    });

    const dispatch = await agentDispatchClient.createDispatch(roomName, agentName, { metadata });

    const callNote = {
      id: `n-${Date.now()}`,
      text: `Autonomous collection call dispatched to ${formattedPhone} on due balance of $${balanceLabel}.`,
      date: new Date().toISOString().split('T')[0],
      author: 'AI Voice Engine',
    };
    const updatedAccount = await db.updateAccount(
      account.id,
      {
        notes: [callNote, ...(account.notes || [])],
        lastContactDate: new Date().toISOString().split('T')[0],
      },
      userId
    );

    const newCall: CallRecord = {
      id: await db.createCallId(),
      userId,
      accountId: account.id,
      debtorName: account.name,
      startTime: new Date().toISOString(),
      durationSeconds: 0,
      status: 'IN_PROGRESS',
      disposition: 'CALL_BACK',
      sentiment: 'NEUTRAL',
      complianceScore: 100,
      miniMirandaPassed: true,
      transcript: [],
      summary: `room:${roomName} Autonomous collection call dispatched on due balance of $${balanceLabel}.`,
    };
    await db.addCall(newCall, userId);

    const existingQueueList = await db.getQueuedCalls(userId);
    const existingQueue = existingQueueList.find((q) => q.accountId === account.id);
    const attemptCount = (existingQueue?.attemptCount || 0) + 1;

    const queueRecord: QueuedCall = {
      id: existingQueue?.id || `Q-${Math.floor(1000 + Math.random() * 9000)}`,
      userId,
      accountId: account.id,
      debtorName: account.name,
      phoneNumber: formattedPhone,
      originalCreditor: account.originalCreditor,
      currentBalance: dueAmount,
      lastAttemptAt: new Date().toISOString(),
      lastDisposition: 'CALL_BACK',
      attemptCount,
      maxAttempts: settings.maxReattempts || 3,
      nextAttemptAt: new Date().toISOString(),
      status: 'IN_PROGRESS',
      createdAt: existingQueue?.createdAt || new Date().toISOString(),
      notes: `Outbound call triggered on $${dueAmount.toFixed(2)} due balance`,
    };
    await db.upsertQueuedCall(queueRecord, userId);

    return NextResponse.json({
      success: true,
      roomName,
      dispatchId: dispatch.id,
      phoneNumber: formattedPhone,
      debtorName: account.name,
      dueAmount,
      updatedAccount: updatedAccount || account,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to dispatch outbound call' },
      { status: 500 }
    );
  }
}
