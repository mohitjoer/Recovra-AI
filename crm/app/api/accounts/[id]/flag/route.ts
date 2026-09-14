import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { category, notes } = await req.json();
    const isHardship = category.includes('HARDSHIP');
    const newStatus = isHardship ? 'HARDSHIP_HOLD' : 'DISPUTED';

    const updated = await db.updateAccount(id, {
      status: newStatus,
    });

    await db.addNote(id, `Flagged [${category}]: ${notes}`, 'LiveKit Voice Agent');

    return NextResponse.json({ success: true, account: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
