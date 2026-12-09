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

export async function GET(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser(req);
    const userId = sessionUserId(sessionUser);
    if (!userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const roomName = searchParams.get('roomName')?.trim() ?? '';
    const accountId = searchParams.get('accountId')?.trim() ?? '';
    if (!accountId || !roomName) {
      return NextResponse.json({ error: 'accountId and roomName are required' }, { status: 400 });
    }

    const account = await db.getAccountById(accountId, userId);
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const calls = await db.getCalls(userId);
    const owned = calls.some(
      (call) =>
        call.accountId === account.id &&
        call.status === 'IN_PROGRESS' &&
        recordedRoomName(call) === roomName
    );
    if (!owned) {
      return NextResponse.json({ error: 'Call not found' }, { status: 404 });
    }

    const { roomServiceClient } = getLiveKitClients();

    try {
      const participants = await roomServiceClient.listParticipants(roomName);

      if (!participants || participants.length === 0) {
        return NextResponse.json({ status: 'DIALING', active: true });
      }

      const borrower = participants.find((p) => p.identity.startsWith('borrower'));
      const agent = participants.find((p) => p.identity.includes('agent') || (p as any).isAgent);

      if (borrower) {
        const stateStr = String(borrower.state);
        if (stateStr === 'ACTIVE' || stateStr === 'JOINED' || borrower.state === 1 || borrower.state === 2) {
          return NextResponse.json({
            status: 'CONNECTED',
            active: true,
            agentConnected: !!agent,
            joinedAt: borrower.joinedAt,
          });
        }
        return NextResponse.json({
          status: 'RINGING',
          active: true,
          agentConnected: !!agent,
        });
      }

      return NextResponse.json({
        status: 'DIALING',
        active: true,
        agentConnected: !!agent,
      });
    } catch {
      return NextResponse.json({ status: 'ENDED', active: false });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to get call status' }, { status: 500 });
  }
}
