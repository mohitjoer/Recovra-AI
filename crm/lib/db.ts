import { getDb } from './mongodb';
import { DebtorDocument } from './mongo';
import { Account, CallRecord, Campaign, Note, QueueSettings, QueuedCall, DashboardStats } from './types';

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
  getAccounts: async (userId?: string): Promise<Account[]> => {
    const database = await getDb();
    const query = userId ? { userId } : {};
    const rows = await database
      .collection<Account>('accounts')
      .find(query)
      .sort({ createdAt: -1 as any })
      .toArray();
    return rows.map(cleanDoc<Account>);
  },

  getAccountById: async (id: string, userId?: string): Promise<Account | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const row = await database.collection<Account>('accounts').findOne(query);
    return row ? cleanDoc<Account>(row) : null;
  },

  updateAccount: async (id: string, updates: Partial<Account>, userId?: string): Promise<Account | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const result = await database.collection<Account>('accounts').findOneAndUpdate(
      query,
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Account>(result) : null;
  },

  addAccount: async (account: Account, userId?: string): Promise<Account> => {
    const database = await getDb();
    const toInsert = {
      ...account,
      userId: userId || account.userId,
    };
    await database.collection<Account>('accounts').insertOne(toInsert as any);
    return toInsert;
  },

  addNote: async (accountId: string, noteText: string, author: string = 'Agent', userId?: string): Promise<Note | null> => {
    const acc = await db.getAccountById(accountId, userId);
    if (!acc) return null;

    const note: Note = {
      id: `n-${Date.now()}`,
      text: noteText,
      date: new Date().toISOString().split('T')[0],
      author,
    };

    const updatedNotes = [note, ...(acc.notes || [])];
    await db.updateAccount(accountId, { notes: updatedNotes }, userId);
    return note;
  },

  recordPromiseToPay: async (
    accountId: string,
    amount: number,
    date: string,
    method: string,
    userId?: string
  ): Promise<Account | null> => {
    const acc = await db.getAccountById(accountId, userId);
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
    }, userId);
  },

  getCalls: async (userId?: string): Promise<CallRecord[]> => {
    const database = await getDb();
    const query = userId ? { userId } : {};
    const rows = await database
      .collection<CallRecord>('calls')
      .find(query)
      .sort({ startTime: -1 })
      .toArray();
    return rows.map(cleanDoc<CallRecord>);
  },

  getCallById: async (id: string, userId?: string): Promise<CallRecord | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const row = await database.collection<CallRecord>('calls').findOne(query);
    return row ? cleanDoc<CallRecord>(row) : null;
  },

  addCall: async (call: CallRecord, userId?: string): Promise<CallRecord> => {
    const database = await getDb();

    // If userId not provided, look up debtor account to inherit owner userId
    let resolvedUserId = userId || call.userId;
    let account = null;
    if (call.accountId) {
      account = await db.getAccountById(call.accountId);
      if (account?.userId && !resolvedUserId) {
        resolvedUserId = account.userId;
      }
    }

    const toInsert = {
      ...call,
      userId: resolvedUserId,
    };

    await database.collection<CallRecord>('calls').insertOne(toInsert as any);

    // Update account last contact date
    if (call.accountId) {
      await db.updateAccount(call.accountId, {
        lastContactDate: new Date().toISOString().split('T')[0],
      }, resolvedUserId);
    }

    // If call was not answered or went to voicemail, schedule a queued reattempt
    if (call.disposition === 'NO_ANSWER' || call.disposition === 'VOICEMAIL') {
      try {
        const settings = await db.getQueueSettings(resolvedUserId);
        if (settings.autoReattemptEnabled) {
          const existingQueue = await database
            .collection<QueuedCall>('queued_calls')
            .findOne({ accountId: call.accountId, ...(resolvedUserId ? { userId: resolvedUserId } : {}) });

          const previousAttempts = existingQueue?.attemptCount ?? 0;
          const currentAttemptCount = previousAttempts + 1;

          if (currentAttemptCount <= settings.maxReattempts) {
            const nextAttemptDate = new Date(Date.now() + settings.reattemptIntervalMinutes * 60 * 1000);

            const queuedCall: QueuedCall = {
              id: existingQueue?.id || `Q-${Math.floor(1000 + Math.random() * 9000)}`,
              userId: resolvedUserId,
              accountId: call.accountId,
              debtorName: call.debtorName,
              phoneNumber: account?.phone || '',
              originalCreditor: account?.originalCreditor || 'Direct Portfolio',
              currentBalance: account?.currentBalance || 0,
              lastAttemptAt: call.startTime || new Date().toISOString(),
              lastDisposition: call.disposition,
              attemptCount: currentAttemptCount,
              maxAttempts: settings.maxReattempts,
              nextAttemptAt: nextAttemptDate.toISOString(),
              status: 'QUEUED',
              createdAt: existingQueue?.createdAt || new Date().toISOString(),
              notes: `Auto-scheduled reattempt after ${call.disposition.replace('_', ' ').toLowerCase()}`,
            };

            await db.upsertQueuedCall(queuedCall, resolvedUserId);
          } else if (existingQueue) {
            await db.updateQueuedCall(existingQueue.id, {
              status: 'EXHAUSTED',
              attemptCount: currentAttemptCount,
              lastAttemptAt: call.startTime || new Date().toISOString(),
              lastDisposition: call.disposition,
              notes: 'Max reattempt limit reached.',
            }, resolvedUserId);
          }
        }
      } catch (err) {
        console.error('Failed to queue reattempt for call:', err);
      }
    } else if (call.status === 'COMPLETED') {
      // If call connected, resolve any active queued calls for this account
      try {
        await database.collection('queued_calls').updateMany(
          { accountId: call.accountId, status: { $in: ['QUEUED', 'DUE'] }, ...(resolvedUserId ? { userId: resolvedUserId } : {}) },
          { $set: { status: 'COMPLETED', notes: `Resolved via ${call.disposition}` } }
        );
      } catch {
        // ignore
      }
    }

    return toInsert;
  },

  getCampaigns: async (userId?: string): Promise<Campaign[]> => {
    const database = await getDb();
    const query = userId ? { userId } : {};
    const rows = await database.collection<Campaign>('campaigns').find(query).toArray();
    return rows.map(cleanDoc<Campaign>);
  },

  updateCampaign: async (id: string, updates: Partial<Campaign>, userId?: string): Promise<Campaign | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const result = await database.collection<Campaign>('campaigns').findOneAndUpdate(
      query,
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Campaign>(result) : null;
  },

  getMetrics: async (userId?: string) => {
    const [accounts, calls] = await Promise.all([db.getAccounts(userId), db.getCalls(userId)]);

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

  getDatabaseCollections: async (userId?: string) => {
    const database = await getDb();
    const collectionInfos = await database.listCollections().toArray();

    const domainNames = ['accounts', 'calls', 'queued_calls', 'campaigns', 'settings'];

    const result = await Promise.all(
      domainNames.map(async (name) => {
        const col = database.collection(name);
        let filter: any = {};
        if (userId) {
          if (name === 'settings') {
            filter = { id: `user_${userId}` };
          } else {
            filter = { userId };
          }
        }

        const [count, sample] = await Promise.all([
          col.countDocuments(filter).catch(() => 0),
          col.find(filter).limit(5).toArray().catch(() => []),
        ]);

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

  getQueueSettings: async (userId?: string): Promise<QueueSettings> => {
    const database = await getDb();
    const settingId = userId ? `user_${userId}` : 'global';
    const row = await database.collection<QueueSettings>('settings').findOne({ id: settingId });
    if (row) return cleanDoc<QueueSettings>(row);

    // Fallback check: if user-specific not created, check global template
    let brandName = 'Recovra';
    let companyName = 'Recovra';
    if (userId) {
      const globalRow = await database.collection<QueueSettings>('settings').findOne({ id: 'global' });
      if (globalRow) {
        brandName = globalRow.brandName || brandName;
        companyName = globalRow.companyName || companyName;
      }
    }

    const defaultSettings: QueueSettings = {
      id: settingId,
      userId,
      brandName,
      companyName,
      reattemptIntervalMinutes: 60,
      maxReattempts: 3,
      autoReattemptEnabled: true,
      updatedAt: new Date().toISOString(),
    };
    await database.collection<QueueSettings>('settings').insertOne(defaultSettings as any);
    return defaultSettings;
  },

  updateQueueSettings: async (updates: Partial<QueueSettings>, userId?: string): Promise<QueueSettings> => {
    const database = await getDb();
    const settingId = userId ? `user_${userId}` : 'global';
    const existing = await db.getQueueSettings(userId);
    const merged: QueueSettings = {
      ...existing,
      ...updates,
      userId,
      updatedAt: new Date().toISOString(),
    };
    await database.collection<QueueSettings>('settings').updateOne(
      { id: settingId },
      { $set: merged },
      { upsert: true }
    );
    return merged;
  },

  getQueuedCalls: async (userId?: string): Promise<QueuedCall[]> => {
    const database = await getDb();
    const query = userId ? { userId } : {};
    const rows = await database
      .collection<QueuedCall>('queued_calls')
      .find(query)
      .sort({ nextAttemptAt: 1 })
      .toArray();
    return rows.map(cleanDoc<QueuedCall>);
  },

  getQueuedCallById: async (id: string, userId?: string): Promise<QueuedCall | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const row = await database.collection<QueuedCall>('queued_calls').findOne(query);
    return row ? cleanDoc<QueuedCall>(row) : null;
  },

  upsertQueuedCall: async (queuedCall: QueuedCall, userId?: string): Promise<QueuedCall> => {
    const database = await getDb();
    const toInsert = {
      ...queuedCall,
      userId: userId || queuedCall.userId,
    };
    const query = userId ? { id: queuedCall.id, userId } : { id: queuedCall.id };
    await database.collection<QueuedCall>('queued_calls').updateOne(
      query,
      { $set: toInsert },
      { upsert: true }
    );
    return toInsert;
  },

  updateQueuedCall: async (id: string, updates: Partial<QueuedCall>, userId?: string): Promise<QueuedCall | null> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const result = await database.collection<QueuedCall>('queued_calls').findOneAndUpdate(
      query,
      { $set: updates },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<QueuedCall>(result) : null;
  },

  deleteQueuedCall: async (id: string, userId?: string): Promise<boolean> => {
    const database = await getDb();
    const query = userId ? { id, userId } : { id };
    const result = await database.collection('queued_calls').deleteOne(query);
    return (result.deletedCount || 0) > 0;
  },

  getDashboardStats: async (userId?: string): Promise<DashboardStats> => {
    const [calls, accounts, queuedCalls] = await Promise.all([
      db.getCalls(userId),
      db.getAccounts(userId),
      db.getQueuedCalls(userId),
    ]);

    // 30-day daily trend calculation
    const daysCount = 30;
    const now = new Date();
    const dailyMap = new Map<string, number>();
    const datesList: Array<{ day: string; date: string }> = [];

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyMap.set(dateStr, 0);
      datesList.push({ day: dayLabel, date: dateStr });
    }

    for (const call of calls) {
      if (call.startTime) {
        const callDate = call.startTime.slice(0, 10);
        if (dailyMap.has(callDate)) {
          dailyMap.set(callDate, (dailyMap.get(callDate) || 0) + 1);
        }
      }
    }

    const dailyTrend = datesList.map(({ day, date }) => ({
      day,
      date,
      value: dailyMap.get(date) || 0,
    }));

    const counts = dailyTrend.map((d) => d.value);
    const peak = counts.length > 0 ? Math.max(...counts) : 0;
    const totalInWindow = counts.reduce((a, b) => a + b, 0);
    const activeDays = counts.filter((c) => c > 0).length;
    const avgPerDay = activeDays > 0 ? Number((totalInWindow / activeDays).toFixed(1)) : 0;

    // Channel breakdown
    const voiceCount = calls.length;
    let messageCount = 0;
    for (const call of calls) {
      if (call.disposition === 'PROMISE_TO_PAY' || call.amountPromised) {
        messageCount++;
      }
    }
    for (const acc of accounts) {
      if (acc.promiseToPay && acc.promiseToPay.amount > 0) {
        messageCount++;
      }
      if (acc.notes) {
        for (const note of acc.notes) {
          const lower = note.text.toLowerCase();
          if (lower.includes('sms') || lower.includes('message')) {
            messageCount++;
          }
        }
      }
    }

    let emailCount = 0;
    for (const acc of accounts) {
      if (acc.notes) {
        for (const note of acc.notes) {
          if (note.text.toLowerCase().includes('email')) {
            emailCount++;
          }
        }
      }
    }
    const channelTotal = voiceCount + messageCount + emailCount;

    // Outreach outcome
    let completed = 0;
    let responded = 0;
    let notResponded = 0;

    for (const call of calls) {
      if (call.status === 'COMPLETED') {
        completed++;
      }
      if (
        call.disposition !== 'NO_ANSWER' &&
        call.disposition !== 'VOICEMAIL' &&
        call.status !== 'FAILED'
      ) {
        responded++;
      } else {
        notResponded++;
      }
    }

    const pendingQueue = queuedCalls.filter(
      (q) => q.status === 'QUEUED' || q.status === 'DUE' || q.status === 'IN_PROGRESS'
    ).length;
    notResponded += pendingQueue;
    const totalSessions = completed + notResponded;

    // Portfolio summary
    const totalAccounts = accounts.length;
    const totalBalance = accounts.reduce((sum, acc) => sum + (acc.currentBalance || 0), 0);
    const totalOverdue = accounts
      .filter((acc) => acc.daysPastDue >= 30 && acc.status !== 'SETTLED')
      .reduce((sum, acc) => sum + (acc.currentBalance || 0), 0);
    const promisedAmount = accounts
      .filter((acc) => acc.status === 'PROMISE_TO_PAY' && acc.promiseToPay)
      .reduce((sum, acc) => sum + (acc.promiseToPay?.amount || 0), 0);
    const queuedCallsCount = queuedCalls.length;

    return {
      dailyTrend,
      trendSummary: {
        total: totalInWindow,
        avgPerDay,
        peak,
        daysCount,
      },
      channelBreakdown: {
        voice: voiceCount,
        message: messageCount,
        email: emailCount,
        total: channelTotal,
      },
      outreachOutcome: {
        completed,
        responded,
        notResponded,
        totalSessions,
      },
      portfolioSummary: {
        totalAccounts,
        totalBalance,
        totalOverdue,
        promisedAmount,
        queuedCallsCount,
      },
    };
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