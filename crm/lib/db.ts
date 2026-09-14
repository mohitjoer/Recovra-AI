import { getDb } from './mongodb';
import { DebtorDocument } from './mongo';
import { Account, CallRecord, Campaign, Note } from './types';

function cleanDoc<T>(doc: any): T {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest as T;
}

export async function connectMongoDb() {
  return getDb();
}

export async function closeMongoDb() {
  // Managed by client pool in mongodb.ts
}

export const db = {
  getAccounts: async (): Promise<Account[]> => {
    const database = await getDb();
    const rows = await database
      .collection<Account>('accounts')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    return rows.map(cleanDoc<Account>);
  },

  getAccountById: async (id: string): Promise<Account | null> => {
    const database = await getDb();
    const row = await database.collection<Account>('accounts').findOne({ id });
    return row ? cleanDoc<Account>(row) : null;
  },

  updateAccount: async (id: string, updates: Partial<Account>): Promise<Account | null> => {
    const database = await getDb();
    const result = await database.collection<Account>('accounts').findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Account>(result) : null;
  },

  addAccount: async (account: Account): Promise<Account> => {
    const database = await getDb();
    await database.collection<Account>('accounts').insertOne(account as any);
    return account;
  },

  addNote: async (accountId: string, noteText: string, author: string = 'Agent'): Promise<Note | null> => {
    const acc = await db.getAccountById(accountId);
    if (!acc) return null;

    const note: Note = {
      id: `n-${Date.now()}`,
      text: noteText,
      date: new Date().toISOString().split('T')[0],
      author,
    };

    const updatedNotes = [note, ...(acc.notes || [])];
    await db.updateAccount(accountId, { notes: updatedNotes });
    return note;
  },

  recordPromiseToPay: async (
    accountId: string,
    amount: number,
    date: string,
    method: string
  ): Promise<Account | null> => {
    const acc = await db.getAccountById(accountId);
    if (!acc) return null;

    const newNote: Note = {
      id: `n-${Date.now()}`,
      text: `Promise to Pay scheduled: $${amount.toFixed(2)} on ${date} via ${method}`,
      date: new Date().toISOString().split('T')[0],
      author: 'AI Voice Agent',
    };

    return db.updateAccount(accountId, {
      status: 'PROMISE_TO_PAY',
      nextActionDate: date,
      promiseToPay: {
        amount,
        date,
        method,
        status: 'PENDING',
      },
      notes: [newNote, ...(acc.notes || [])],
    });
  },

  getCalls: async (): Promise<CallRecord[]> => {
    const database = await getDb();
    const rows = await database
      .collection<CallRecord>('calls')
      .find({})
      .sort({ startTime: -1 })
      .toArray();
    return rows.map(cleanDoc<CallRecord>);
  },

  getCallById: async (id: string): Promise<CallRecord | null> => {
    const database = await getDb();
    const row = await database.collection<CallRecord>('calls').findOne({ id });
    return row ? cleanDoc<CallRecord>(row) : null;
  },

  addCall: async (call: CallRecord): Promise<CallRecord> => {
    const database = await getDb();
    await database.collection<CallRecord>('calls').insertOne(call as any);

    // Update account last contact date
    await db.updateAccount(call.accountId, {
      lastContactDate: new Date().toISOString().split('T')[0],
    });

    return call;
  },

  getCampaigns: async (): Promise<Campaign[]> => {
    const database = await getDb();
    const rows = await database.collection<Campaign>('campaigns').find({}).toArray();
    return rows.map(cleanDoc<Campaign>);
  },

  updateCampaign: async (id: string, updates: Partial<Campaign>): Promise<Campaign | null> => {
    const database = await getDb();
    const result = await database.collection<Campaign>('campaigns').findOneAndUpdate(
      { id },
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Campaign>(result) : null;
  },

  getMetrics: async () => {
    const [accounts, calls] = await Promise.all([db.getAccounts(), db.getCalls()]);

    const totalOutstanding = accounts.reduce((acc, a) => acc + (a.currentBalance || 0), 0);
    const totalPtp = accounts
      .filter((a) => a.status === 'PROMISE_TO_PAY' && a.promiseToPay)
      .reduce((acc, a) => acc + (a.promiseToPay?.amount || 0), 0);
    const activeCount = accounts.filter((a) => a.status !== 'SETTLED').length;
    const settledCount = accounts.filter((a) => a.status === 'SETTLED').length;
    const ptpCount = accounts.filter((a) => a.status === 'PROMISE_TO_PAY').length;

    // Compliance calculation
    const complianceScores = calls
      .map((c) => c.complianceScore)
      .filter((s) => typeof s === 'number' && !isNaN(s));
    const averageCompliance =
      complianceScores.length > 0
        ? Number((complianceScores.reduce((a, b) => a + b, 0) / complianceScores.length).toFixed(1))
        : 100.0;

    // Average duration
    const durations = calls
      .map((c) => c.durationSeconds)
      .filter((d) => typeof d === 'number' && !isNaN(d));
    const averageDurationSeconds =
      durations.length > 0
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : 0;

    // Mini-Miranda pass rate
    const miniMirandaPassedCount = calls.filter((c) => c.miniMirandaPassed).length;
    const miniMirandaPassRate =
      calls.length > 0 ? Math.round((miniMirandaPassedCount / calls.length) * 100) : 100;

    // Recovery rate from balances
    const totalOriginal = accounts.reduce((acc, a) => acc + (a.originalBalance || 0), 0);
    const totalRecovered = accounts.reduce(
      (acc, a) => acc + Math.max(0, (a.originalBalance || 0) - (a.currentBalance || 0)),
      0
    );
    const recoveryRate =
      totalOriginal > 0 ? Number(((totalRecovered / totalOriginal) * 100).toFixed(1)) : 0;

    // Dynamic Delinquency Buckets
    const bucketDefs = [
      { id: '30_DPD', label: '30 DPD (Early Delinquency)', color: 'bg-zinc-200' },
      { id: '60_DPD', label: '60 DPD (Mid-Stage)', color: 'bg-zinc-400' },
      { id: '90_DPD', label: '90 DPD (Late-Stage)', color: 'bg-zinc-500' },
      { id: '120_PLUS_DPD', label: '120+ DPD (Pre-Chargeoff)', color: 'bg-zinc-600' },
    ];

    const maxBucketTotal = Math.max(
      ...bucketDefs.map((b) =>
        accounts.filter((a) => a.bucket === b.id).reduce((sum, a) => sum + (a.currentBalance || 0), 0)
      ),
      1
    );

    const bucketSummary = bucketDefs.map((b) => {
      const inBucket = accounts.filter((a) => a.bucket === b.id);
      const amount = inBucket.reduce((sum, a) => sum + (a.currentBalance || 0), 0);
      const widthPct = Math.max(10, Math.round((amount / maxBucketTotal) * 100));
      return {
        id: b.id,
        label: b.label,
        count: inBucket.length,
        amount,
        color: b.color,
        bar: `w-[${widthPct}%]`,
      };
    });

    return {
      totalOutstanding,
      totalPtp,
      activeCount,
      settledCount,
      ptpCount,
      totalCalls: calls.length,
      averageCompliance,
      averageDurationSeconds,
      miniMirandaPassRate,
      recoveryRate,
      bucketSummary,
    };
  },

  // MongoDB Collection inspection for SaaS Data Showcase
  getDatabaseCollections: async () => {
    const database = await getDb();
    const collectionInfos = await database.listCollections().toArray();

    // Default primary collection names to include if not yet populated
    const targetNames = ['accounts', 'calls', 'campaigns', 'user', 'session', 'account'];
    const allNames = Array.from(new Set([...collectionInfos.map((c) => c.name), ...targetNames]));

    const result = await Promise.all(
      allNames.map(async (name) => {
        const col = database.collection(name);
        const [count, sample] = await Promise.all([
          col.countDocuments().catch(() => 0),
          col.find({}).limit(5).toArray().catch(() => []),
        ]);

        // Derive column names from sample documents
        const columnKeys = new Set<string>();
        sample.forEach((doc) => Object.keys(doc).forEach((k) => columnKeys.add(k)));

        const columns = Array.from(columnKeys).map((colName) => ({
          cid: 0,
          name: colName,
          type: colName === '_id' ? 'ObjectId' : typeof (sample[0] as any)?.[colName],
          notnull: colName === '_id' ? 1 : 0,
          dflt_value: null,
          pk: colName === '_id' ? 1 : 0,
        }));

        return {
          tableName: name,
          rowCount: count,
          columns,
          sampleRows: sample.map(cleanDoc),
        };
      })
    );

    return result;
  },
};

// MongoDB Debtor Operations for Voice Agent
export async function getDebtorByAccountNumber(
  accountNumber: string
): Promise<DebtorDocument | null> {
  const database = await connectMongoDb();
  const doc = await database.collection('debtors').findOne({ account_number: accountNumber });
  return (doc as unknown as DebtorDocument) || null;
}

export async function updateDebtorByAccountNumber(
  accountNumber: string,
  updates: Partial<DebtorDocument>
): Promise<DebtorDocument | null> {
  const database = await connectMongoDb();
  const result = await database.collection('debtors').findOneAndUpdate(
    { account_number: accountNumber },
    { $set: { ...updates, updated_at: new Date() } },
    { returnDocument: 'after' }
  );
  return (result as unknown as DebtorDocument) || null;
}

export async function incrementAttemptsToday(
  accountNumber: string
): Promise<DebtorDocument | null> {
  const database = await connectMongoDb();
  const result = await database.collection('debtors').findOneAndUpdate(
    { account_number: accountNumber },
    { $inc: { attempts_today: 1 }, $set: { updated_at: new Date() } },
    { returnDocument: 'after' }
  );
  return (result as unknown as DebtorDocument) || null;
}

export async function resetAttemptsToday(
  accountNumber: string
): Promise<DebtorDocument | null> {
  const database = await connectMongoDb();
  const result = await database.collection('debtors').findOneAndUpdate(
    { account_number: accountNumber },
    { $set: { attempts_today: 0, updated_at: new Date() } },
    { returnDocument: 'after' }
  );
  return (result as unknown as DebtorDocument) || null;
}

export async function pushInteractionHistory(
  accountNumber: string,
  interaction: {
    timestamp: Date;
    type: string;
    outcome_type: string;
    outcome_payload?: Record<string, any>;
    duration_seconds?: number;
    notes?: string;
    agent_id?: string;
  }
): Promise<DebtorDocument | null> {
  const database = await connectMongoDb();
  const result = await database.collection('debtors').findOneAndUpdate(
    { account_number: accountNumber },
    {
      $push: { interaction_history: interaction as any },
      $set: { updated_at: new Date() },
    },
    { returnDocument: 'after' }
  );
  return (result as unknown as DebtorDocument) || null;
}