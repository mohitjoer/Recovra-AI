import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { db } from '@/lib/db';
import { getLiveKitClients } from '@/lib/livekit-server';

export async function POST(req: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body.accountId !== 'string' || !body.accountId.trim()) {
      return NextResponse.json({ error: 'Valid accountId is required' }, { status: 400 });
    }

    const userId = (session.user as any).id?.toString();
    const account = await db.getAccountById(body.accountId, userId);
    if (!account) {
      return NextResponse.json({ error: 'Account not found or access denied' }, { status: 404 });
    }

    const rawPhone = typeof body.phoneNumber === 'string' && body.phoneNumber.trim()
      ? body.phoneNumber.trim()
      : account.phone?.trim();

    if (!rawPhone) {
      return NextResponse.json({ error: 'No phone number provided for outbound call' }, { status: 400 });
    }

    // Format phone to E.164
    const cleaned = rawPhone.replace(/[\s\-()]/g, '');
    const formattedPhone = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
    if (!/^\+[1-9]\d{7,14}$/.test(formattedPhone)) {
      return NextResponse.json(
        { error: `Invalid phone format: ${rawPhone}. Outbound calls require E.164 format (e.g. +19897474190).` },
        { status: 400 }
      );
    }

    const { agentDispatchClient } = getLiveKitClients();
    const agentName = (process.env.LIVEKIT_AGENT_NAME ?? 'recovra-collection-agent').trim();
    const roomName = `call-${randomUUID().slice(0, 12)}`;
    const participantIdentity = `borrower-${account.id}`;

    const settings = await db.getQueueSettings(userId);
    const companyName = settings.companyName || settings.brandName || 'Recovra';

    const metadata = JSON.stringify({
      accountId: account.id,
      debtorName: account.name,
      companyName,
      originalCreditor: account.originalCreditor,
      currentBalance: account.currentBalance,
      daysPastDue: account.daysPastDue,
      maxDiscountPercent: account.maxDiscountPercent,
      phone_number: formattedPhone,
      participantIdentity,
      customPrompt: settings.customPrompt || undefined,
      greetingTemplate: settings.greetingTemplate || undefined,
    });

    const dispatch = await agentDispatchClient.createDispatch(roomName, agentName, { metadata });

    return NextResponse.json({
      success: true,
      roomName,
      dispatchId: dispatch.id,
      phoneNumber: formattedPhone,
      debtorName: account.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to dispatch outbound call' },
      { status: 500 }
    );
  }
}
