import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { category, notes } = await req.json();
    const isHardship = category.includes('HARDSHIP');
    const newStatus = isHardship ? 'HARDSHIP_HOLD' : 'DISPUTED';

    const updated = db.updateAccount(params.id, {
      status: newStatus,
    });

    db.addNote(params.id, `Flagged [${category}]: ${notes}`, 'LiveKit Voice Agent');

    return NextResponse.json({ success: true, account: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
