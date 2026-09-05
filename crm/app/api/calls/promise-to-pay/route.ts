import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const { accountId, amount, date, method } = await req.json();

    if (!accountId || !amount || !date) {
      return NextResponse.json({ error: 'Missing required PTP parameters' }, { status: 400 });
    }

    const updatedAccount = db.recordPromiseToPay(
      accountId,
      Number(amount),
      String(date),
      String(method || 'Online Portal')
    );

    if (!updatedAccount) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `PTP logged for ${accountId}: $${amount} on ${date}`,
      account: updatedAccount
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
