import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { Account, CallRecord, Campaign, Note } from './types';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'collection_crm.db');
const sqlite = new Database(dbPath);

// Enable WAL mode for high concurrency
sqlite.pragma('journal_mode = WAL');

// Initialize tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    originalCreditor TEXT NOT NULL,
    accountNumber TEXT NOT NULL,
    originalBalance REAL NOT NULL,
    currentBalance REAL NOT NULL,
    daysPastDue INTEGER NOT NULL,
    bucket TEXT NOT NULL,
    status TEXT NOT NULL,
    riskScore INTEGER NOT NULL,
    maxDiscountPercent INTEGER NOT NULL,
    assignedCampaign TEXT,
    lastContactDate TEXT,
    nextActionDate TEXT,
    paymentPlanJson TEXT,
    promiseToPayJson TEXT,
    notesJson TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS calls (
    id TEXT PRIMARY KEY,
    accountId TEXT NOT NULL,
    debtorName TEXT NOT NULL,
    startTime TEXT NOT NULL,
    durationSeconds INTEGER NOT NULL,
    status TEXT NOT NULL,
    disposition TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    complianceScore INTEGER NOT NULL,
    miniMirandaPassed INTEGER NOT NULL,
    amountPromised REAL,
    promisedDate TEXT,
    summary TEXT,
    transcriptJson TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    targetBucket TEXT NOT NULL,
    totalAccounts INTEGER NOT NULL,
    completedCalls INTEGER NOT NULL,
    connectedRate REAL NOT NULL,
    ptpRate REAL NOT NULL,
    recoveredAmount REAL NOT NULL,
    status TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    plan TEXT NOT NULL,
    seats INTEGER NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    orgId TEXT NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed default data if empty
const countStmt = sqlite.prepare('SELECT COUNT(*) as count FROM accounts');
const count = (countStmt.get() as { count: number }).count;

if (count === 0) {
  // Seed Orgs & Users
  const insertOrg = sqlite.prepare('INSERT INTO organizations (id, name, slug, plan, seats) VALUES (?, ?, ?, ?, ?)');
  insertOrg.run('org_apex', 'Apex Financial Recovery', 'apex-recovery', 'Enterprise Tier', 25);
  insertOrg.run('org_cascade', 'Cascade Recovery Group', 'cascade-recovery', 'Growth Tier', 10);

  const insertUser = sqlite.prepare('INSERT INTO users (id, name, email, role, orgId) VALUES (?, ?, ?, ?, ?)');
  insertUser.run('usr_1', 'Sarah Jenkins (Admin)', 'admin@apexrecovery.com', 'Admin', 'org_apex');
  insertUser.run('usr_2', 'Alex (AI Voice Agent)', 'voice-agent@apexrecovery.com', 'AI Worker', 'org_apex');

  // Seed Accounts
  const insertAcc = sqlite.prepare(`
    INSERT INTO accounts (
      id, name, phone, email, originalCreditor, accountNumber,
      originalBalance, currentBalance, daysPastDue, bucket,
      status, riskScore, maxDiscountPercent, assignedCampaign,
      lastContactDate, nextActionDate, paymentPlanJson, promiseToPayJson, notesJson
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAcc.run(
    'ACC-10492', 'Marcus Vance', '+1 (555) 234-8901', 'marcus.vance@example.com',
    'Horizon Premier Visa', '•••• 4892', 1850.00, 1450.00, 68, '60_DPD',
    'ACTIVE', 42, 20, 'Q3 Medium Delinquency Recovery',
    '2026-08-28', '2026-09-06', null, null,
    JSON.stringify([{ id: 'n-1', text: 'Debtor expressed temporary layoff in July. Now re-employed.', date: '2026-08-28', author: 'AI Agent (Alex)' }])
  );

  insertAcc.run(
    'ACC-10518', 'Elena Rostova', '+1 (555) 349-1120', 'elena.rostova@example.com',
    'Apex Auto Finance', '•••• 8901', 3200.00, 2890.00, 34, '30_DPD',
    'PROMISE_TO_PAY', 28, 10, 'Early 30-Day Courtesy Dialer',
    '2026-09-02', '2026-09-12', null,
    JSON.stringify({ amount: 500.00, date: '2026-09-12', method: 'ACH Debit', status: 'PENDING' }),
    JSON.stringify([{ id: 'n-2', text: 'Confirmed $500 payment on Friday payday. Will settle remaining over 3 months.', date: '2026-09-02', author: 'AI Voice Worker' }])
  );

  insertAcc.run(
    'ACC-10334', 'David K. Miller', '+1 (555) 890-4432', 'david.miller99@example.com',
    'Cascade Health Systems', '•••• 1120', 4600.00, 4600.00, 112, '90_DPD',
    'HARDSHIP_HOLD', 78, 25, 'Pre-Chargeoff Resolution Initiative',
    '2026-08-30', '2026-09-20', null, null,
    JSON.stringify([{ id: 'n-3', text: 'Medical hardship reported. Requested 30-day hold for documentation review.', date: '2026-08-30', author: 'AI Voice Worker' }])
  );

  insertAcc.run(
    'ACC-10882', 'Sarah Jenkins', '+1 (555) 671-9923', 'sjenkins.design@example.com',
    'Sterling Retail Card', '•••• 6672', 890.00, 890.00, 45, '30_DPD',
    'ACTIVE', 35, 15, 'Early 30-Day Courtesy Dialer',
    '2026-08-20', '2026-09-07', null, null, JSON.stringify([])
  );

  insertAcc.run(
    'ACC-10904', 'Raymond Morales', '+1 (555) 781-3094', 'rmorales44@example.com',
    'Pinnacle Personal Loans', '•••• 9043', 5500.00, 3850.00, 140, '120_PLUS_CHARGE_OFF',
    'INSTALLMENT_PLAN', 65, 30, 'Pre-Chargeoff Resolution Initiative',
    '2026-08-25', '2026-09-15',
    JSON.stringify({ monthlyAmount: 350.00, months: 11, startDate: '2026-09-15', remainingBalance: 3850.00 }),
    null,
    JSON.stringify([{ id: 'n-4', text: 'Enrolled in 11-month fixed payment plan via automated LiveKit agent call.', date: '2026-08-25', author: 'AI Agent' }])
  );

  // Seed Calls
  const insertCall = sqlite.prepare(`
    INSERT INTO calls (
      id, accountId, debtorName, startTime, durationSeconds,
      status, disposition, sentiment, complianceScore, miniMirandaPassed,
      amountPromised, promisedDate, summary, transcriptJson
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCall.run(
    'CALL-8891', 'ACC-10518', 'Elena Rostova', '2026-09-02T14:22:10Z', 184,
    'COMPLETED', 'PROMISE_TO_PAY', 'POSITIVE', 100, 1,
    500.00, '2026-09-12',
    'Borrower confirmed identity, acknowledged $2,890 balance on Apex Auto Finance. Negotiated initial $500 payment for next payday (Sept 12th) with remaining balance on installment structure.',
    JSON.stringify([
      { id: 't-1', speaker: 'agent', text: 'Hello Elena, this is Alex with Apex Financial Solutions on a recorded line regarding your Apex Auto Finance account. How are you doing today?', timestamp: '00:03', sentiment: 'neutral' },
      { id: 't-2', speaker: 'debtor', text: 'Hi. Yes, this is Elena. I was expecting this call.', timestamp: '00:08', sentiment: 'neutral' },
      { id: 't-3', speaker: 'agent', text: 'Thank you for verifying, Elena. Please note this is an attempt to collect a debt and any information obtained will be used for that purpose. I see an outstanding balance of $2,890.00 which is currently 34 days past due. We would like to work with you to bring this account current today.', timestamp: '00:15', sentiment: 'neutral' },
      { id: 't-4', speaker: 'debtor', text: 'I cannot pay the entire amount right now because I had an unexpected expense, but I can make a payment of $500 on my next paycheck on the 12th.', timestamp: '00:32', sentiment: 'defensive' },
      { id: 't-5', speaker: 'agent', text: 'I completely understand unexpected expenses happen. A $500 commitment on September 12th sounds like a great step. I can schedule that for you right now through our secure portal or bank debit. Would that work for you?', timestamp: '00:46', sentiment: 'positive' },
      { id: 't-6', speaker: 'debtor', text: 'Yes, please schedule it for September 12th via bank debit.', timestamp: '01:05', sentiment: 'positive' },
      { id: 't-7', speaker: 'agent', text: 'Perfect! I have recorded your Promise to Pay of $500 for September 12th. You will receive an SMS confirmation shortly. Thank you so much for working with us today, Elena. Have a wonderful day!', timestamp: '01:18', sentiment: 'positive' }
    ])
  );

  insertCall.run(
    'CALL-8890', 'ACC-10492', 'Marcus Vance', '2026-08-28T11:05:40Z', 142,
    'COMPLETED', 'CALL_BACK', 'NEUTRAL', 98, 1,
    null, null,
    'Mini-Miranda provided. Debtor stated they are driving and requested a callback next week after reviewing paystub.',
    JSON.stringify([
      { id: 't-10', speaker: 'agent', text: 'Hello Marcus, this is Alex with Apex Financial Solutions on a recorded line regarding your Horizon Premier Visa account.', timestamp: '00:04', sentiment: 'neutral' },
      { id: 't-11', speaker: 'debtor', text: 'Hey Alex, I am in the middle of driving right now. Can someone call me back early next week?', timestamp: '00:14', sentiment: 'neutral' },
      { id: 't-12', speaker: 'agent', text: 'Safety first, Marcus. I will set a callback reminder for early next week. Have a safe drive!', timestamp: '00:22', sentiment: 'positive' }
    ])
  );

  // Seed Campaigns
  const insertCmp = sqlite.prepare(`
    INSERT INTO campaigns (id, name, targetBucket, totalAccounts, completedCalls, connectedRate, ptpRate, recoveredAmount, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCmp.run('CMP-101', 'Early 30-Day Courtesy Dialer', '30_DPD', 148, 112, 68.4, 41.2, 48500.00, 'RUNNING', '2026-08-15');
  insertCmp.run('CMP-102', 'Q3 Medium Delinquency Recovery (60 DPD)', '60_DPD', 94, 86, 59.1, 34.8, 32400.00, 'RUNNING', '2026-08-20');
  insertCmp.run('CMP-103', 'Pre-Chargeoff Resolution Initiative (90+ DPD)', '90_DPD & 120+ DPD', 62, 45, 46.2, 28.5, 21900.00, 'PAUSED', '2026-08-28');
}

export { sqlite };
