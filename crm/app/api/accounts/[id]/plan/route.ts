import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { monthlyAmount, months, startDate, total } = await req.json();
    const account = db.getAccountById(params.id);
    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    const updated = db.updateAccount(params.id, {
      status: 'INSTALLMENT_PLAN',
      paymentPlan: {
        monthlyAmount: Number(monthlyAmount),
        months: Number(months),
        startDate: startDate || new Date().toISOString().split('T')[0],
        remainingBalance: Number(total || account.currentBalance)
      }
    });

    db.addNote(params.id, `Enrolled in ${months}-month payment plan: $${monthlyAmount}/mo starting ${startDate}`, 'AI Voice Agent');

    return NextResponse.json({ success: true, account: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
