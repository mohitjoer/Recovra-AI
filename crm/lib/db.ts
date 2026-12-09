import { randomBytes } from 'node:crypto';
import { getDb } from './mongodb';
import { DebtorDocument } from './mongo';
import {
  Account,
  CallRecord,
  Campaign,
  Note,
  QueueSettings,
  QueuedCall,
  DashboardStats,
  WebhookLog,
  InboundClientPayload,
} from './types';

function cleanDoc<T>(doc: any): T {
  if (!doc) return doc;
  const { _id, ...rest } = doc;
  return rest as T;
}

const TENANT_REQUIRED = 'Tenant scope is required';
const PLACEHOLDER_PHONE_E164 = '+10000000000';
const ID_ALLOCATION_ATTEMPTS = 5;

function requireTenant(userId?: string): string {
  if (typeof userId !== 'string' || userId.trim() === '') {
    throw new Error(TENANT_REQUIRED);
  }
  return userId;
}

function assertPromiseAmount(amount: number): void {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    throw new Error('Promise amount must be a finite number greater than or equal to zero');
  }
}

function buildNote(text: string, author: string): Note {
  return {
    id: `n-${randomBytes(8).toString('hex')}`,
    text,
    date: new Date().toISOString().split('T')[0],
    author,
  };
}

function stripPhone(raw: string): string {
  return raw.trim().replace(/[\s\-()]/g, '');
}

function phoneForStorage(raw: string | undefined | null): string {
  if (!raw) return '';
  const stripped = stripPhone(raw);
  if (!stripped || stripped === PLACEHOLDER_PHONE_E164) return '';
  return stripped;
}

function isOutreachPhone(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone);
}

function moneyAmount(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function daysPastDueFromPayload(client: InboundClientPayload): number {
  const raw = (client as InboundClientPayload & { daysPastDue?: unknown }).daysPastDue;
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0) return raw;
  return 0;
}

// CURRENT is the pre-due / current bucket (<30 DPD) from the aging report.
// 30_DPD / 60_DPD / 90_DPD / 120_PLUS_DPD are the ids already used in this file,
// and 30_DPD applies only once daysPastDue is actually in that range.
function bucketForDaysPastDue(daysPastDue: number): string {
  if (daysPastDue >= 120) return '120_PLUS_DPD';
  if (daysPastDue >= 90) return '90_DPD';
  if (daysPastDue >= 60) return '60_DPD';
  if (daysPastDue >= 30) return '30_DPD';
  return 'CURRENT';
}

async function allocateUniqueId(collectionName: string, prefix: string): Promise<string> {
  const database = await getDb();
  const collection = database.collection(collectionName);
  for (let attempt = 0; attempt < ID_ALLOCATION_ATTEMPTS; attempt++) {
    const id = `${prefix}${randomBytes(8).toString('hex')}`;
    const existing = await collection.countDocuments({ id }, { limit: 1 });
    if (existing === 0) return id;
  }
  throw new Error(`Unable to allocate a unique ${prefix} id`);
}

export async function createAccountId(): Promise<string> {
  return allocateUniqueId('accounts', 'ACC-');
}

export async function createCallId(): Promise<string> {
  return allocateUniqueId('calls', 'CALL-');
}

// Id-only lookup for the voice-agent key path. Callers must pass the account's own userId into scoped writes.
export async function getAccountByIdUnscoped(id: string): Promise<Account | null> {
  if (typeof id !== 'string' || id.trim() === '') return null;
  const database = await getDb();
  const row = await database.collection<Account>('accounts').findOne({ id });
  return row ? cleanDoc<Account>(row) : null;
}

async function findScopedAccount(
  userId: string,
  conditions: Record<string, unknown>[]
): Promise<Account | null> {
  if (conditions.length === 0) return null;
  const database = await getDb();
  const found = await database.collection<Account>('accounts').findOne({
    userId,
    $or: conditions,
  });
  return found ? cleanDoc<Account>(found) : null;
}

export async function connectMongoDb() {
  return getDb();
}

export async function closeMongoDb() {
  // Managed by client pool in mongodb.ts
}

export const db = {
  getAccounts: async (userId?: string): Promise<Account[]> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const rows = await database
      .collection<Account>('accounts')
      .find({ userId: tenantId })
      .sort({ createdAt: -1 as any })
      .toArray();
    return rows.map(cleanDoc<Account>);
  },

  getAccountById: async (id: string, userId?: string): Promise<Account | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const row = await database.collection<Account>('accounts').findOne({ id, userId: tenantId });
    return row ? cleanDoc<Account>(row) : null;
  },

  getAccountByIdUnscoped,

  updateAccount: async (id: string, updates: Partial<Account>, userId?: string): Promise<Account | null> => {
    const tenantId = requireTenant(userId);
    if (updates.promiseToPay && updates.promiseToPay.amount !== undefined) {
      assertPromiseAmount(updates.promiseToPay.amount);
    }
    const database = await getDb();
    const result = await database.collection<Account>('accounts').findOneAndUpdate(
      { id, userId: tenantId },
      { $set: { ...updates, userId: tenantId } },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Account>(result) : null;
  },

  addAccount: async (account: Account, userId?: string): Promise<Account> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const toInsert = {
      ...account,
      userId: tenantId,
    };
    await database.collection<Account>('accounts').insertOne(toInsert as any);
    return toInsert;
  },

  addNote: async (accountId: string, noteText: string, author: string = 'Agent', userId?: string): Promise<Note | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const note = buildNote(noteText, author);
    const result = await database.collection<Account>('accounts').findOneAndUpdate(
      { id: accountId, userId: tenantId },
      { $push: { notes: { $each: [note], $position: 0 } } },
      { returnDocument: 'after' }
    );
    return result ? note : null;
  },

  recordPromiseToPay: async (
    accountId: string,
    amount: number,
    date: string,
    method: string,
    userId?: string
  ): Promise<Account | null> => {
    const tenantId = requireTenant(userId);
    assertPromiseAmount(amount);
    const database = await getDb();
    const note = buildNote(
      `Promise to Pay scheduled: $${amount.toFixed(2)} on ${date} via ${method}`,
      'AI Voice Agent'
    );
    const result = await database.collection<Account>('accounts').findOneAndUpdate(
      { id: accountId, userId: tenantId },
      {
        $set: {
          status: 'PROMISE_TO_PAY',
          nextActionDate: date,
          promiseToPay: {
            amount,
            date,
            method,
            status: 'PENDING',
          },
        },
        $push: {
          notes: { $each: [note], $position: 0 },
        },
      },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Account>(result) : null;
  },

  getCalls: async (userId?: string): Promise<CallRecord[]> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const rows = await database
      .collection<CallRecord>('calls')
      .find({ userId: tenantId })
      .sort({ startTime: -1 })
      .toArray();
    return rows.map(cleanDoc<CallRecord>);
  },

  getCallById: async (id: string, userId?: string): Promise<CallRecord | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const row = await database.collection<CallRecord>('calls').findOne({ id, userId: tenantId });
    return row ? cleanDoc<CallRecord>(row) : null;
  },

  addCall: async (call: CallRecord, userId?: string): Promise<CallRecord> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();

    if (call.accountId) {
      const account = await db.getAccountById(call.accountId, tenantId);
      if (!account) {
        throw new Error('Account not found for this tenant');
      }
    }

    // Caller-supplied tenant wins. Never inherit a different account.userId.
    const toInsert: CallRecord = { ...call, userId: tenantId };
    let isUpdated = false;
    if (call.accountId && call.status !== 'IN_PROGRESS') {
      const existingInProgress = await database.collection<CallRecord>('calls').findOne({
        accountId: call.accountId,
        status: 'IN_PROGRESS',
        userId: tenantId,
      });

      if (existingInProgress) {
        await database.collection<CallRecord>('calls').updateOne(
          { id: existingInProgress.id, userId: tenantId },
          {
            $set: {
              userId: tenantId,
              status: call.status,
              disposition: call.disposition,
              durationSeconds: call.durationSeconds,
              sentiment: call.sentiment,
              complianceScore: call.complianceScore,
              miniMirandaPassed: call.miniMirandaPassed,
              transcript: call.transcript,
              summary: call.summary,
              amountPromised: call.amountPromised,
              promisedDate: call.promisedDate,
            },
          }
        );
        toInsert.id = existingInProgress.id;
        isUpdated = true;
      }
    }

    if (!isUpdated) {
      await database.collection<CallRecord>('calls').insertOne(toInsert as any);
    }

    if (call.accountId) {
      await db.updateAccount(call.accountId, {
        lastContactDate: new Date().toISOString().split('T')[0],
      }, tenantId);
    }

    try {
      if (!call.accountId) {
        return toInsert;
      }
      const settings = await db.getQueueSettings(tenantId);
      const isResolved =
        call.status === 'COMPLETED' &&
        (call.disposition === 'PROMISE_TO_PAY' ||
          call.disposition === 'PAYMENT_PLAN' ||
          call.disposition === 'SETTLEMENT_OFFERED');

      const existingQueue = await database
        .collection<QueuedCall>('queued_calls')
        .findOne({ accountId: call.accountId, userId: tenantId });

      if (isResolved) {
        await database.collection('queued_calls').updateMany(
          { accountId: call.accountId, userId: tenantId },
          { $set: { status: 'COMPLETED', notes: `Resolved via ${call.disposition.replace(/_/g, ' ')}` } }
        );
      } else if (existingQueue) {
        const maxAttempts = existingQueue.maxAttempts || settings.maxReattempts || 3;
        const currentAttemptCount = existingQueue.attemptCount || 1;
        const intervalMins = settings.reattemptIntervalMinutes || 30;

        if (settings.autoReattemptEnabled && currentAttemptCount < maxAttempts) {
          const nextAttemptDate = new Date(Date.now() + intervalMins * 60 * 1000);
          await database.collection('queued_calls').updateOne(
            { id: existingQueue.id, userId: tenantId },
            {
              $set: {
                status: 'QUEUED',
                lastAttemptAt: call.startTime || new Date().toISOString(),
                lastDisposition: call.disposition,
                nextAttemptAt: nextAttemptDate.toISOString(),
                notes:
                  call.status === 'FAILED'
                    ? 'Reattempt scheduled after carrier failure'
                    : `Auto-scheduled reattempt after ${call.disposition.replace(/_/g, ' ').toLowerCase()}`,
              },
            }
          );
        } else {
          await database.collection('queued_calls').updateOne(
            { id: existingQueue.id, userId: tenantId },
            {
              $set: {
                status: 'EXHAUSTED',
                lastAttemptAt: call.startTime || new Date().toISOString(),
                lastDisposition: call.disposition,
                notes:
                  call.status === 'FAILED'
                    ? 'Carrier connection failed (call rejected)'
                    : 'Max reattempt limit reached.',
              },
            }
          );
        }
      }
    } catch (err) {
      console.error('Failed to synchronize queued call on addCall:', err);
    }

    return toInsert;
  },

  finishInProgressCall: async (
    accountId?: string,
    userId?: string,
    status: 'COMPLETED' | 'FAILED' = 'COMPLETED'
  ): Promise<void> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const query: any = { status: 'IN_PROGRESS', userId: tenantId };
    if (accountId) query.accountId = accountId;

    await database.collection<CallRecord>('calls').updateMany(query, {
      $set: {
        status,
        durationSeconds: 15,
        disposition: status === 'COMPLETED' ? 'CALL_BACK' : 'NO_ANSWER',
      },
    });

    const queueQuery: any = { status: 'IN_PROGRESS', userId: tenantId };
    if (accountId) queueQuery.accountId = accountId;

    await database.collection<QueuedCall>('queued_calls').updateMany(queueQuery, {
      $set: {
        status: status === 'COMPLETED' ? 'COMPLETED' : 'QUEUED',
        lastAttemptAt: new Date().toISOString(),
      },
    });
  },

  getCampaigns: async (userId?: string): Promise<Campaign[]> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const rows = await database.collection<Campaign>('campaigns').find({ userId: tenantId }).toArray();
    return rows.map(cleanDoc<Campaign>);
  },

  updateCampaign: async (id: string, updates: Partial<Campaign>, userId?: string): Promise<Campaign | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const result = await database.collection<Campaign>('campaigns').findOneAndUpdate(
      { id, userId: tenantId },
      { $set: { ...updates, userId: tenantId } },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<Campaign>(result) : null;
  },

  getMetrics: async (userId?: string) => {
    const tenantId = requireTenant(userId);
    const [accounts, calls] = await Promise.all([db.getAccounts(tenantId), db.getCalls(tenantId)]);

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
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const domainNames = ['accounts', 'calls', 'queued_calls', 'campaigns', 'settings'];

    const result = await Promise.all(
      domainNames.map(async (name) => {
        const col = database.collection(name);
        const filter =
          name === 'settings' ? { id: `user_${tenantId}` } : { userId: tenantId };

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
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const settingId = `user_${tenantId}`;
    const row = await database.collection<QueueSettings>('settings').findOne({ id: settingId });
    if (row) return cleanDoc<QueueSettings>(row);

    let brandName = 'Recovra';
    let companyName = 'Recovra';
    const globalRow = await database.collection<QueueSettings>('settings').findOne({ id: 'global' });
    if (globalRow) {
      brandName = globalRow.brandName || brandName;
      companyName = globalRow.companyName || companyName;
    }

    const defaultSettings: QueueSettings = {
      id: settingId,
      userId: tenantId,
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
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const settingId = `user_${tenantId}`;
    const existing = await db.getQueueSettings(tenantId);
    const merged: QueueSettings = {
      ...existing,
      ...updates,
      id: settingId,
      userId: tenantId,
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
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const rows = await database
      .collection<QueuedCall>('queued_calls')
      .find({ userId: tenantId })
      .sort({ nextAttemptAt: 1 })
      .toArray();
    return rows.map(cleanDoc<QueuedCall>);
  },

  getQueuedCallById: async (id: string, userId?: string): Promise<QueuedCall | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const row = await database.collection<QueuedCall>('queued_calls').findOne({ id, userId: tenantId });
    return row ? cleanDoc<QueuedCall>(row) : null;
  },

  upsertQueuedCall: async (queuedCall: QueuedCall, userId?: string): Promise<QueuedCall> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const toInsert = {
      ...queuedCall,
      userId: tenantId,
    };
    await database.collection<QueuedCall>('queued_calls').updateOne(
      { id: queuedCall.id, userId: tenantId },
      { $set: toInsert },
      { upsert: true }
    );
    return toInsert;
  },

  updateQueuedCall: async (id: string, updates: Partial<QueuedCall>, userId?: string): Promise<QueuedCall | null> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const result = await database.collection<QueuedCall>('queued_calls').findOneAndUpdate(
      { id, userId: tenantId },
      { $set: { ...updates, userId: tenantId } },
      { returnDocument: 'after' }
    );
    return result ? cleanDoc<QueuedCall>(result) : null;
  },

  deleteQueuedCall: async (id: string, userId?: string): Promise<boolean> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const result = await database.collection('queued_calls').deleteOne({ id, userId: tenantId });
    return (result.deletedCount || 0) > 0;
  },

  getDashboardStats: async (userId?: string): Promise<DashboardStats> => {
    const tenantId = requireTenant(userId);
    const [calls, accounts, queuedCalls] = await Promise.all([
      db.getCalls(tenantId),
      db.getAccounts(tenantId),
      db.getQueuedCalls(tenantId),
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

  getWebhookKey: async (userId: string): Promise<string> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const settingId = `user_${tenantId}`;
    const row = await database.collection<QueueSettings>('settings').findOne({ id: settingId });
    if (row?.webhookKey) {
      return row.webhookKey;
    }
    const newKey = `whsec_live_${randomBytes(16).toString('hex')}`;
    await database.collection('settings').updateOne(
      { id: settingId },
      { $set: { webhookKey: newKey, userId: tenantId, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );
    return newKey;
  },

  regenerateWebhookKey: async (userId: string): Promise<string> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const settingId = `user_${tenantId}`;
    const newKey = `whsec_live_${randomBytes(16).toString('hex')}`;
    await database.collection('settings').updateOne(
      { id: settingId },
      { $set: { webhookKey: newKey, userId: tenantId, updatedAt: new Date().toISOString() } },
      { upsert: true }
    );
    return newKey;
  },

  getUserIdByWebhookKey: async (key: string): Promise<string | null> => {
    if (!key || typeof key !== 'string') return null;
    const database = await getDb();
    const row = await database.collection<QueueSettings>('settings').findOne({ webhookKey: key.trim() });
    if (!row) return null;
    return row.userId || row.id.replace('user_', '') || null;
  },

  addWebhookLog: async (log: Omit<WebhookLog, 'id'>): Promise<WebhookLog> => {
    requireTenant(log.userId);
    const database = await getDb();
    const id = await allocateUniqueId('webhook_logs', 'whlog-');
    const fullLog: WebhookLog = {
      id,
      ...log,
    };
    await database.collection<WebhookLog>('webhook_logs').insertOne(fullLog as any);
    return fullLog;
  },

  getWebhookLogs: async (userId: string, limit = 50): Promise<WebhookLog[]> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const rows = await database
      .collection<WebhookLog>('webhook_logs')
      .find({ userId: tenantId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
    return rows.map(cleanDoc<WebhookLog>);
  },

  ingestClientFromWebhook: async (
    userId: string,
    client: InboundClientPayload
  ): Promise<{
    account?: Account;
    isNew: boolean;
    action: 'CREATED' | 'UPDATED' | 'DELETED' | 'SKIPPED';
    queued?: boolean;
    message?: string;
  }> => {
    const tenantId = requireTenant(userId);
    const database = await getDb();
    const name = (client.name || 'Client Debtor').trim();
    const email = (client.email || '').trim().toLowerCase();
    const rawPhone = (client.phoneNumber || client.phone || '').trim();
    const phone = phoneForStorage(rawPhone);
    const country = (client.country || client.countryCode || 'United States').trim();
    const overdueAmount = moneyAmount(client.overdueAmount);
    const predueAmount = moneyAmount(client.predueAmount);
    const totalBalance = Math.max(0, overdueAmount + predueAmount);

    const externalUserId = (
      client.metadata?.userId ||
      (client.metadata as any)?.user_id ||
      client.externalUserId ||
      (client as any)?.user_id ||
      (client as any)?.userId ||
      ''
    ).toString().trim();

    const metadata = client.metadata || (externalUserId ? { userId: externalUserId } : undefined);
    const accountNumber = (client.accountNumber || '').trim();

    const strongConditions: Record<string, unknown>[] = [];
    if (externalUserId) {
      strongConditions.push({ externalUserId });
      strongConditions.push({ 'metadata.userId': externalUserId });
    }
    if (accountNumber) strongConditions.push({ accountNumber });

    const strongMatch = await findScopedAccount(tenantId, strongConditions);

    if (overdueAmount <= 0 && predueAmount <= 0) {
      if (!strongMatch) {
        return {
          isNew: false,
          action: 'SKIPPED',
          queued: false,
          message: 'Both overdue and pre-due amounts are $0.00. No strong account match, so nothing was created or deleted.',
        };
      }

      await database.collection('accounts').deleteOne({ id: strongMatch.id, userId: tenantId });
      await database.collection('queued_calls').deleteMany({ accountId: strongMatch.id, userId: tenantId });

      return {
        account: strongMatch,
        isNew: false,
        action: 'DELETED',
        queued: false,
        message: `Both amounts are $0.00. Debtor account ${strongMatch.id} (${strongMatch.name}) and active queued calls were removed.`,
      };
    }

    const weakConditions: Record<string, unknown>[] = [];
    if (phone) {
      weakConditions.push({ phone });
      if (rawPhone && rawPhone !== phone) weakConditions.push({ phone: rawPhone });
    }
    if (email) weakConditions.push({ email });

    const existing = strongMatch || (await findScopedAccount(tenantId, weakConditions));

    const settings = await db.getQueueSettings(tenantId);
    const creditorName = client.originalCreditor?.trim() || settings.companyName || settings.brandName || 'Recovra Portfolio';

    let account: Account;
    let isNew = false;
    let action: 'CREATED' | 'UPDATED' = 'CREATED';

    if (existing) {
      action = 'UPDATED';
      const note = buildNote(
        `Webhook sync update: Overdue set to $${overdueAmount.toFixed(2)}, Pre-due $${predueAmount.toFixed(2)}${externalUserId ? `, User ID: ${externalUserId}` : ''}.`,
        'Inbound Webhook'
      );
      const keptPhone = phone || phoneForStorage(existing.phone);

      const updates: Partial<Account> = {
        name: name || existing.name,
        email: email || existing.email,
        phone: keptPhone,
        country: country || existing.country,
        overdueAmount,
        predueAmount,
        currentBalance: overdueAmount > 0 ? overdueAmount : totalBalance,
        lastContactDate: new Date().toISOString().split('T')[0],
      };

      if (externalUserId) {
        updates.externalUserId = externalUserId;
      }
      if (metadata) {
        updates.metadata = { ...(existing.metadata || {}), ...metadata };
      }
      if (accountNumber) {
        updates.accountNumber = accountNumber;
      }
      if (client.originalCreditor) {
        updates.originalCreditor = client.originalCreditor;
      }

      const updated = await database.collection<Account>('accounts').findOneAndUpdate(
        { id: existing.id, userId: tenantId },
        {
          $set: updates,
          $push: { notes: { $each: [note], $position: 0 } },
        },
        { returnDocument: 'after' }
      );
      account = updated ? cleanDoc<Account>(updated) : { ...existing, ...updates, notes: [note, ...(existing.notes || [])] };
    } else {
      isNew = true;
      action = 'CREATED';
      const daysPastDue = daysPastDueFromPayload(client);
      const newAccount: Account = {
        id: await createAccountId(),
        userId: tenantId,
        name,
        email,
        phone,
        country,
        overdueAmount,
        predueAmount,
        externalUserId: externalUserId || undefined,
        metadata: metadata || undefined,
        originalCreditor: creditorName,
        accountNumber: accountNumber || `CLI-${randomBytes(4).toString('hex')}`,
        originalBalance: totalBalance > 0 ? totalBalance : overdueAmount,
        currentBalance: overdueAmount > 0 ? overdueAmount : totalBalance,
        daysPastDue,
        bucket: bucketForDaysPastDue(daysPastDue) as Account['bucket'],
        status: 'ACTIVE',
        riskScore: overdueAmount > 1000 ? 75 : 45,
        maxDiscountPercent: 20,
        notes: [
          buildNote(
            `Debtor client ingested via Webhook. Country: ${country}, Overdue: $${overdueAmount.toFixed(2)}, Pre-due: $${predueAmount.toFixed(2)}${externalUserId ? `, User ID: ${externalUserId}` : ''}.`,
            'Inbound Webhook'
          ),
        ],
      };

      await db.addAccount(newAccount, tenantId);
      account = newAccount;
    }

    let queued = false;
    if (overdueAmount > 0 && isOutreachPhone(account.phone)) {
      try {
        const existingQueued = await database.collection<QueuedCall>('queued_calls').findOne({
          userId: tenantId,
          accountId: account.id,
          status: { $in: ['QUEUED', 'DUE', 'IN_PROGRESS'] },
        });

        if (!existingQueued) {
          const queuedCall: QueuedCall = {
            id: await allocateUniqueId('queued_calls', 'q-'),
            userId: tenantId,
            accountId: account.id,
            debtorName: account.name,
            phoneNumber: account.phone,
            originalCreditor: account.originalCreditor,
            currentBalance: account.currentBalance,
            lastAttemptAt: new Date().toISOString(),
            lastDisposition: 'NO_ANSWER',
            attemptCount: 0,
            maxAttempts: settings.maxReattempts || 3,
            nextAttemptAt: new Date(Date.now() + 1000 * 60 * 5).toISOString(),
            status: 'QUEUED',
            createdAt: new Date().toISOString(),
            notes: `Auto-queued via Inbound Webhook (Overdue: $${overdueAmount.toFixed(2)})`,
          };
          await db.upsertQueuedCall(queuedCall, tenantId);
          queued = true;
        } else {
          await database.collection('queued_calls').updateOne(
            { id: existingQueued.id, userId: tenantId },
            { $set: { currentBalance: account.currentBalance, debtorName: account.name, phoneNumber: account.phone } }
          );
        }
      } catch (err) {
        console.error('Failed to auto-queue call from webhook:', err);
      }
    }

    return {
      account,
      isNew,
      action,
      queued,
      message: `Account ${account.id} ${action.toLowerCase()} successfully.`,
    };
  },

  createAccountId,
  createCallId,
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
