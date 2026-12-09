import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/agent-auth';
import { getLiveKitClients } from '@/lib/livekit-server';
import { CallRecord } from '@/lib/types';

function sessionUserId(user: unknown): string {
  if (!user || typeof user !== 'object' || !('id' in user)) return '';
  const id = (user as { id?: unknown }).id;
  if (typeof id !== 'string' && typeof id !== 'number') return '';
  return String(id).trim();
}

const DISPATCH_ROOM = /^call-[0-9a-f]{8}-[0-9a-f]{3}$/i;

function recordedRoomName(call: CallRecord): string | null {
  const withField = call as CallRecord & { roomName?: unknown };
  const candidates = [
    typeof withField.roomName === 'string' ? withField.roomName.trim() : '',
    /(?:^|\s)room:(\S+)/.exec(call.summary || '')?.[1] ?? '',
  ];
  return candidates.find((name) => DISPATCH_ROOM.test(name)) ?? null;
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser(req);
    const userId = sessionUserId(sessionUser);
    if (!userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const accountId =
      body && typeof body === 'object' && !Array.isArray(body) && typeof (body as { accountId?: unknown }).accountId === 'string'
        ? (body as { accountId: string }).accountId.trim()
        : '';
    if (!accountId) {
      return NextResponse.json({ error: 'accountId is required' }, { status: 400 });
    }
    const requestedRoom =
      body && typeof body === 'object' && !Array.isArray(body) && typeof (body as { roomName?: unknown }).roomName === 'string'
        ? (body as { roomName: string }).roomName.trim()
        : '';

    const account = await db.getAccountById(accountId, userId);
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const calls = await db.getCalls(userId);
    const recorded = calls
      .filter((call) => call.accountId === account.id && call.status === 'IN_PROGRESS')
      .map(recordedRoomName)
      .filter((name): name is string => !!name);

    let roomsToDelete: string[] = [];
    if (requestedRoom) {
      if (recorded.includes(requestedRoom)) roomsToDelete = [requestedRoom];
    } else {
      roomsToDelete = [...new Set(recorded)];
    }

    if (roomsToDelete.length > 0) {
      const { roomServiceClient } = getLiveKitClients();
      for (const roomName of roomsToDelete) {
        try {
          await roomServiceClient.deleteRoom(roomName);
        } catch {
          // Already deleted or closed
        }
      }
    }

    await db.finishInProgressCall(account.id, userId, 'COMPLETED');

    return NextResponse.json({ success: true, status: 'TERMINATED' });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to hang up call' }, { status: 500 });
  }
}
