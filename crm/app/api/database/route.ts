import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getDb } from '@/lib/mongodb';

export async function GET() {
  try {
    const tables = await db.getDatabaseCollections();

    return NextResponse.json({
      dbType: 'MongoDB Atlas Cluster',
      connected: true,
      collections: tables.length,
      tables,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const database = await getDb();

    let collectionName = 'accounts';
    let filter = {};

    if (body.collection && typeof body.collection === 'string') {
      collectionName = body.collection;
    } else if (body.query && typeof body.query === 'string') {
      const q = body.query.trim();
      // Parse simple collection names or JSON filter
      if (q.startsWith('{') && q.endsWith('}')) {
        try {
          filter = JSON.parse(q);
        } catch {
          // ignore
        }
      } else {
        const words = q.split(/[\s.]+/);
        if (words[0]) collectionName = words[0].toLowerCase();
      }
    }

    const safeCollection = database.collection(collectionName);
    const results = await safeCollection.find(filter).limit(25).toArray();

    // Clean MongoDB _id to string for JSON output
    const cleanResults = results.map((r: any) => {
      const { _id, ...rest } = r;
      return { id: _id?.toString() || rest.id, ...rest };
    });

    return NextResponse.json({ success: true, results: cleanResults, count: cleanResults.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}