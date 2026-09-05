import { NextRequest, NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';

export async function POST(req: NextRequest) {
  try {
    const { roomName, participantName, metadata } = await req.json();

    const apiKey = process.env.LIVEKIT_API_KEY || 'devkey';
    const apiSecret = process.env.LIVEKIT_API_SECRET || 'secret';
    const livekitUrl = process.env.LIVEKIT_URL || 'wss://demo.livekit.cloud';

    if (!roomName || !participantName) {
      return NextResponse.json({ error: 'roomName and participantName are required' }, { status: 400 });
    }

    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      name: participantName,
      metadata: typeof metadata === 'object' ? JSON.stringify(metadata) : metadata,
    });

    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await at.toJwt();

    return NextResponse.json({
      token,
      url: livekitUrl,
      roomName,
      participantName
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create token' }, { status: 500 });
  }
}
