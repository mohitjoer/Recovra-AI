import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { sqlite } from '@/lib/sqlite';

export async function GET(req: NextRequest) {
  try {
    const tables = db.getSqliteTables();
    return NextResponse.json({
      dbType: 'SQLite (WAL Mode)',
      filePath: 'crm/data/collection_crm.db',
      tables,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query || typeof query !== 'string') {
      return NextResponse.json({ error: 'SQL query string required' }, { status: 400 });
    }

    // Safety: Read only for custom web queries
    const trimmed = query.trim().toUpperCase();
    if (!trimmed.startsWith('SELECT') && !trimmed.startsWith('PRAGMA') && !trimmed.startsWith('EXPLAIN')) {
      return NextResponse.json({ error: 'Only SELECT / PRAGMA inspection queries are permitted in the public console.' }, { status: 403 });
    }

    const results = sqlite.prepare(query).all();
    return NextResponse.json({ success: true, results, count: results.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
