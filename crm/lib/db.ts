import { sqlite } from './sqlite';
import { Account, CallRecord, Campaign, Note } from './types';

function parseAccountRow(row: any): Account {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email || '',
    originalCreditor: row.originalCreditor,
    accountNumber: row.accountNumber,
    originalBalance: Number(row.originalBalance),
    currentBalance: Number(row.currentBalance),
    daysPastDue: Number(row.daysPastDue),
    bucket: row.bucket,
    status: row.status,
    riskScore: Number(row.riskScore),
    maxDiscountPercent: Number(row.maxDiscountPercent),
    assignedCampaign: row.assignedCampaign || undefined,
    lastContactDate: row.lastContactDate || undefined,
    nextActionDate: row.nextActionDate || undefined,
    paymentPlan: row.paymentPlanJson ? JSON.parse(row.paymentPlanJson) : undefined,
    promiseToPay: row.promiseToPayJson ? JSON.parse(row.promiseToPayJson) : undefined,
    notes: row.notesJson ? JSON.parse(row.notesJson) : [],
  };
}

function parseCallRow(row: any): CallRecord {
  return {
    id: row.id,
    accountId: row.accountId,
    debtorName: row.debtorName,
    startTime: row.startTime,
    durationSeconds: Number(row.durationSeconds),
    status: row.status,
    disposition: row.disposition,
    sentiment: row.sentiment,
    complianceScore: Number(row.complianceScore),
    miniMirandaPassed: Boolean(row.miniMirandaPassed),
    amountPromised: row.amountPromised !== null ? Number(row.amountPromised) : undefined,
    promisedDate: row.promisedDate || undefined,
    summary: row.summary || '',
    transcript: row.transcriptJson ? JSON.parse(row.transcriptJson) : [],
  };
}

export const db = {
  getAccounts: (): Account[] => {
    const rows = sqlite.prepare('SELECT * FROM accounts ORDER BY createdAt DESC').all();
    return rows.map(parseAccountRow);
  },

  getAccountById: (id: string): Account | null => {
    const row = sqlite.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
    return row ? parseAccountRow(row) : null;
  },

  updateAccount: (id: string, updates: Partial<Account>): Account | null => {
    const current = db.getAccountById(id);
    if (!current) return null;

    const updated: Account = { ...current, ...updates };

    const stmt = sqlite.prepare(`
      UPDATE accounts SET
        name = ?, phone = ?, email = ?, originalCreditor = ?, accountNumber = ?,
        originalBalance = ?, currentBalance = ?, daysPastDue = ?, bucket = ?,
        status = ?, riskScore = ?, maxDiscountPercent = ?, assignedCampaign = ?,
        lastContactDate = ?, nextActionDate = ?, paymentPlanJson = ?,
        promiseToPayJson = ?, notesJson = ?
      WHERE id = ?
    `);

    stmt.run(
      updated.name, updated.phone, updated.email, updated.originalCreditor, updated.accountNumber,
      updated.originalBalance, updated.currentBalance, updated.daysPastDue, updated.bucket,
      updated.status, updated.riskScore, updated.maxDiscountPercent, updated.assignedCampaign || null,
      updated.lastContactDate || null, updated.nextActionDate || null,
      updated.paymentPlan ? JSON.stringify(updated.paymentPlan) : null,
      updated.promiseToPay ? JSON.stringify(updated.promiseToPay) : null,
      JSON.stringify(updated.notes || []),
      id
    );

    return updated;
  },

  addAccount: (account: Account): Account => {
    const stmt = sqlite.prepare(`
      INSERT INTO accounts (
        id, name, phone, email, originalCreditor, accountNumber,
        originalBalance, currentBalance, daysPastDue, bucket,
        status, riskScore, maxDiscountPercent, assignedCampaign,
        lastContactDate, nextActionDate, paymentPlanJson, promiseToPayJson, notesJson
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      account.id, account.name, account.phone, account.email, account.originalCreditor, account.accountNumber,
      account.originalBalance, account.currentBalance, account.daysPastDue, account.bucket,
      account.status, account.riskScore, account.maxDiscountPercent, account.assignedCampaign || null,
      account.lastContactDate || null, account.nextActionDate || null,
      account.paymentPlan ? JSON.stringify(account.paymentPlan) : null,
      account.promiseToPay ? JSON.stringify(account.promiseToPay) : null,
      JSON.stringify(account.notes || [])
    );

    return account;
  },

  addNote: (accountId: string, noteText: string, author: string = 'Agent'): Note | null => {
    const acc = db.getAccountById(accountId);
    if (!acc) return null;

    const note: Note = {
      id: `n-${Date.now()}`,
      text: noteText,
      date: new Date().toISOString().split('T')[0],
      author
    };

    const updatedNotes = [note, ...(acc.notes || [])];
    db.updateAccount(accountId, { notes: updatedNotes });
    return note;
  },

  recordPromiseToPay: (accountId: string, amount: number, date: string, method: string): Account | null => {
    const acc = db.getAccountById(accountId);
    if (!acc) return null;

    const newNote: Note = {
      id: `n-${Date.now()}`,
      text: `Promise to Pay scheduled: $${amount.toFixed(2)} on ${date} via ${method}`,
      date: new Date().toISOString().split('T')[0],
      author: 'AI Voice Agent (LiveKit)'
    };

    return db.updateAccount(accountId, {
      status: 'PROMISE_TO_PAY',
      nextActionDate: date,
      promiseToPay: {
        amount,
        date,
        method,
        status: 'PENDING'
      },
      notes: [newNote, ...(acc.notes || [])]
    });
  },

  getCalls: (): CallRecord[] => {
    const rows = sqlite.prepare('SELECT * FROM calls ORDER BY startTime DESC').all();
    return rows.map(parseCallRow);
  },

  getCallById: (id: string): CallRecord | null => {
    const row = sqlite.prepare('SELECT * FROM calls WHERE id = ?').get(id);
    return row ? parseCallRow(row) : null;
  },

  addCall: (call: CallRecord): CallRecord => {
    const stmt = sqlite.prepare(`
      INSERT INTO calls (
        id, accountId, debtorName, startTime, durationSeconds,
        status, disposition, sentiment, complianceScore, miniMirandaPassed,
        amountPromised, promisedDate, summary, transcriptJson
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      call.id, call.accountId, call.debtorName, call.startTime, call.durationSeconds,
      call.status, call.disposition, call.sentiment, call.complianceScore,
      call.miniMirandaPassed ? 1 : 0, call.amountPromised || null, call.promisedDate || null,
      call.summary, JSON.stringify(call.transcript || [])
    );

    // Update account last contact
    db.updateAccount(call.accountId, {
      lastContactDate: new Date().toISOString().split('T')[0]
    });

    return call;
  },

  getCampaigns: (): Campaign[] => {
    const rows = sqlite.prepare('SELECT * FROM campaigns').all() as any[];
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      targetBucket: r.targetBucket,
      totalAccounts: Number(r.totalAccounts),
      completedCalls: Number(r.completedCalls),
      connectedRate: Number(r.connectedRate),
      ptpRate: Number(r.ptpRate),
      recoveredAmount: Number(r.recoveredAmount),
      status: r.status,
      createdAt: r.createdAt
    }));
  },

  updateCampaign: (id: string, updates: Partial<Campaign>): Campaign | null => {
    const current = db.getCampaigns().find(c => c.id === id);
    if (!current) return null;
    const updated = { ...current, ...updates };

    const stmt = sqlite.prepare(`
      UPDATE campaigns SET
        name = ?, targetBucket = ?, totalAccounts = ?, completedCalls = ?,
        connectedRate = ?, ptpRate = ?, recoveredAmount = ?, status = ?
      WHERE id = ?
    `);

    stmt.run(
      updated.name, updated.targetBucket, updated.totalAccounts, updated.completedCalls,
      updated.connectedRate, updated.ptpRate, updated.recoveredAmount, updated.status,
      id
    );

    return updated;
  },

  getMetrics: () => {
    const accounts = db.getAccounts();
    const calls = db.getCalls();

    const totalOutstanding = accounts.reduce((acc, a) => acc + a.currentBalance, 0);
    const totalPtp = accounts
      .filter(a => a.status === 'PROMISE_TO_PAY' && a.promiseToPay)
      .reduce((acc, a) => acc + (a.promiseToPay?.amount || 0), 0);
    const activeCount = accounts.filter(a => a.status !== 'SETTLED').length;
    const settledCount = accounts.filter(a => a.status === 'SETTLED').length;
    const ptpCount = accounts.filter(a => a.status === 'PROMISE_TO_PAY').length;

    // Real compliance calculation from SQLite calls
    const complianceScores = calls.map(c => c.complianceScore).filter(s => typeof s === 'number' && !isNaN(s));
    const averageCompliance = complianceScores.length > 0
      ? Number((complianceScores.reduce((a, b) => a + b, 0) / complianceScores.length).toFixed(1))
      : 100.0;

    // Real average duration
    const durations = calls.map(c => c.durationSeconds).filter(d => typeof d === 'number' && !isNaN(d));
    const averageDurationSeconds = durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

    // Real Mini-Miranda pass rate
    const miniMirandaPassedCount = calls.filter(c => c.miniMirandaPassed).length;
    const miniMirandaPassRate = calls.length > 0
      ? Math.round((miniMirandaPassedCount / calls.length) * 100)
      : 100;

    // Real recovery rate from balances
    const totalOriginal = accounts.reduce((acc, a) => acc + a.originalBalance, 0);
    const totalRecovered = accounts.reduce((acc, a) => acc + Math.max(0, a.originalBalance - a.currentBalance), 0);
    const recoveryRate = totalOriginal > 0
      ? Number(((totalRecovered / totalOriginal) * 100).toFixed(1))
      : 0;

    // Dynamic Delinquency Buckets from SQLite accounts
    const bucketDefs = [
      { id: '30_DPD', label: '30 DPD (Early Delinquency)', color: 'bg-zinc-200' },
      { id: '60_DPD', label: '60 DPD (Mid-Stage)', color: 'bg-zinc-400' },
      { id: '90_DPD', label: '90 DPD (Late-Stage)', color: 'bg-zinc-500' },
      { id: '120_PLUS_DPD', label: '120+ DPD (Pre-Chargeoff)', color: 'bg-zinc-600' },
    ];

    const maxBucketTotal = Math.max(...bucketDefs.map(b => 
      accounts.filter(a => a.bucket === b.id).reduce((sum, a) => sum + a.currentBalance, 0)
    ), 1);

    const bucketSummary = bucketDefs.map(b => {
      const inBucket = accounts.filter(a => a.bucket === b.id);
      const amount = inBucket.reduce((sum, a) => sum + a.currentBalance, 0);
      const widthPct = Math.max(10, Math.round((amount / maxBucketTotal) * 100));
      return {
        id: b.id,
        label: b.label,
        count: inBucket.length,
        amount,
        color: b.color,
        bar: `w-[${widthPct}%]`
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
      bucketSummary
    };
  },

  // SQLite Schema and Tables inspection for SaaS Data Showcase
  getSqliteTables: () => {
    const tables = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
    `).all() as { name: string }[];

    return tables.map(t => {
      const info = sqlite.prepare(`PRAGMA table_info(${t.name})`).all();
      const count = (sqlite.prepare(`SELECT COUNT(*) as count FROM ${t.name}`).get() as { count: number }).count;
      const sample = sqlite.prepare(`SELECT * FROM ${t.name} LIMIT 5`).all();
      return {
        tableName: t.name,
        rowCount: count,
        columns: info,
        sampleRows: sample
      };
    });
  }
};
