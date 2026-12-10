# Recovra

**Autonomous voice agents & financial recovery SaaS CRM** — a debt-collection
platform that pairs a Next.js CRM dashboard with a LiveKit real-time voice
agent. The agent conducts calls with borrowers (balance notification,
promise-to-pay, settlement/installment tools, disputes & hardship flagging),
and syncs call outcomes and transcripts back into the CRM, which tracks
debtor accounts, a retry queue, a dialer, call logs, webhooks, and recovery
analytics.

```
Borrower (phone / browser)
        │
        ▼
   LiveKit Cloud  ◄──dispatch / SIP trunk──  CRM (Next.js, :3000)
        │                                          ▲  │
        ▼                                          │  │ MongoDB
  Voice Agent (Python worker) ──HTTPS + CRM_AGENT_API_KEY──┘
        │
        ├─► LLM:  Gemini → Groq → LiveKit Inference → OpenAI   (fallback chain)
        ├─► STT:  Deepgram → Sarvam → OpenAI                    (fallback chain)
        └─► TTS:  Deepgram → Sarvam → Cartesia → OpenAI         (fallback chain)
```

## Contents

- [Overview & how it works](#overview--how-it-works)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [UI routes](#ui-routes)
- [Frontend architecture](#frontend-architecture)
- [Data model & persistence](#data-model--persistence)
- [Auth, tenancy & route protection](#auth-tenancy--route-protection)
- [API reference](#api-reference)
- [Voice agent](#voice-agent)
- [Caller workflows](#caller-workflows)
- [Webhook ingestion](#webhook-ingestion)
- [Queue & reattempt lifecycle](#queue--reattempt-lifecycle)
- [MCP server](#mcp-server)
- [Prerequisites](#prerequisites)
- [Quick start (Docker, recommended)](#quick-start-docker-recommended)
- [Local development (without Docker)](#local-development-without-docker)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Docker & deployment](#docker--deployment)
- [Verification & testing](#verification--testing)
- [Troubleshooting](#troubleshooting)
- [Notes, limitations & compliance](#notes-limitations--compliance)

## Overview & how it works

Recovra is a monorepo with two deployable services:

1. **`crm/`** — a Next.js 16 (App Router) SaaS dashboard + API. Agents
   (recovery officers) sign in, manage debtor accounts, trigger calls, watch
   live transcripts, manage the retry queue, edit the agent's prompt, and
   receive debtor records through an inbound webhook.
2. **`voice_agent/`** — a Python LiveKit Agents worker named
   `recovra-collection-agent`. LiveKit dispatches it into a room; it joins,
   optionally dials out over a SIP trunk, speaks with the borrower using a
   fallback chain of LLM/STT/TTS providers, executes CRM-backed tools, and
   flushes a transcript + disposition to the CRM when the call ends.

Supporting pieces: MongoDB (`collection_crm` database), Better Auth for
sessions, Nodemailer/SMTP for post-call emails, and an MCP server
(`crm/mcp_server`) that exposes CRM data to AI clients.

### Call flows

**Outbound phone call (SIP):**

1. Officer clicks “call” on an account/queue row → `POST /api/calls/dispatch`
   (session required) validates the account and E.164 phone number, picks the
   due amount (`dueAmount` override → `overdueAmount` → `currentBalance`),
   and creates a LiveKit dispatch whose **metadata** carries the account
   context (balance, DPD, discount cap, phone, custom prompt/greeting).
2. Simultaneously the CRM writes an audit note on the account, creates an
   `IN_PROGRESS` call record (visible in Call Logs) and upserts a
   `queued_calls` row in `IN_PROGRESS`.
3. The agent worker validates the metadata (`CallContext`), builds provider
   engines, calls `create_sip_participant` with `wait_until_answered=True`
   (45s ringing timeout, 900s max duration). Only an answered call proceeds.
4. It starts the `AgentSession` with the “Sarah” system prompt, greets,
   verifies identity, states the balance/mini-Miranda, and negotiates.
   Tools mutate the CRM mid-call (Section: Voice agent tools).
5. On disconnect the agent flushes the transcript/disposition to
   `POST /api/calls`, deletes the room, and shuts down. The CRM reconciles
   the queue: resolved dispositions close the queue row; unresolved ones are
   rescheduled or exhausted (Section: Queue & reattempt lifecycle), and a
   post-call summary email is sent to the debtor if SMTP is configured.

**In-browser voice session:**

1. `POST /api/token` (session required) either creates a phone-mode dispatch
   (`mode: "phone"`, the default) or a browser-mode room
   (`mode: "browser"`) and returns a 5-minute LiveKit JWT.
2. The browser hook `useVoiceSession` (`crm/lib/useVoiceSession.ts`) joins
   the room with `livekit-client`, publishes a microphone track, renders the
   live transcript/speaking state, and revalidates SWR caches
   (`/api/accounts`, `/api/calls`, `/api/dashboard/stats`, `/api/queue`)
   when the session stops.

**Debtor ingestion (webhook):**

External systems `POST` debtor payloads to `/api/webhooks/incoming` with a
per-user webhook key; records are created/updated/deleted in `accounts`
(zero-balance records delete/skip) and queued for outreach. See
[Webhook ingestion](#webhook-ingestion).

## Features

- **Marketing landing page** at `/` (`crm/components/landing/*`) — hero,
  integrations strip, feature bento, interactive `VoiceDemoSimulator`,
  how-it-works, compliance, pricing, FAQ, early-access modal.
- **Dashboard** (`/dashboard`) — portfolio summary (accounts, total/overdue
  balance, promised amount, queued calls), 30-day daily interaction trend,
  voice/message/email channel breakdown, outreach outcomes, an AI-voice
  negotiation card, master account table, and domain tab bar (Promise to
  Pay / Hardship Hold / Disputed / Settled, …).
- **Debtor accounts** (`/accounts`) — searchable/filterable ledger (status,
  DPD bucket, free text on name/id/phone/creditor), “AI propensity” risk
  score, account detail modal, dossier drawer (notes, plans, PTP), new
  account modal, and per-account call triggers on the due amount.
- **Dialer & queue** (`/queue`) — queued calls with attempt progress,
  next-attempt times, manual reattempt/cancel/reschedule/dismiss, and
  one-click dispatch. Queue rows are auto-healed when stale.
- **Call logs** (`/logs`) — dispositions filter, call audit/detail drawers
  with transcripts, duration, sentiment, and compliance score.
- **Agent controls** (`/agent`) — outreach cadence (`reattemptIntervalMinutes`,
  `maxReattempts`, `autoReattemptEnabled`), company/brand name, spoken
  greeting preview. Settings are stored per user in MongoDB
  (`settings` collection) and injected into dispatch metadata.
- **Prompt editor** (`/agent/prompt`) — edit the system prompt and greeting
  template with variable chips (`PROMPT_VARIABLES` in
  `crm/lib/promptDefaults.ts`), reset-to-default, save to `/api/settings`.
- **Settings** (`/settings`) — agent controls summary, prompt shortcut, and
  billing-per-minute accrued usage computed from call records.
- **Inbound webhook gateway** (`/webhooks`) — per-user webhook URL + secret
  key (reveal/copy/regenerate), test-webhook runner, and ingestion log.
- **Database page & settings/prompt redirects** — `/database` redirects to
  `/queue` and `/settings/prompt` redirects to `/agent/prompt` (both are
  5-line redirect stubs kept for old links).
- **Auth** — email/password sign-up/sign-in (Better Auth), session-gated
  app shell with redirect logic in `crm/proxy.ts`.
- **Email** — Nodemailer over SMTP; test mail and an HTML post-call debtor
  summary (`sendPostCallDebtorEmail`) fired after `POST /api/calls`.
- **Call simulation** — `POST /api/simulate-call` is a keyword-heuristic
  simulator used by the landing demo (no LLM, no LiveKit).
- **MCP server** — 6 read tools over the CRM ledger for AI clients.

## Tech stack

Versions are pinned in `crm/package.json`, `voice_agent/pyproject.toml` /
`requirements.txt`, and `crm/mcp_server/package.json`.

| Layer | Technology |
| --- | --- |
| CRM framework | Next.js 16.3 (App Router), React 19.3, TypeScript 5.9 |
| Styling/UI | Tailwind CSS 3.4, `class-variance-authority`, `clsx`, `tailwind-merge`, Lucide icons, Framer Motion 13 / Motion, `@number-flow/react` |
| Charts | Custom Visx (`@visx/*`, alpha) + `d3-array` components in `crm/components/charts` |
| Data fetching | SWR 2.5 with `crm/lib/fetcher.ts` |
| Auth | Better Auth 1.7 (`better-auth` + MongoDB adapter), client in `crm/lib/auth-client.ts` |
| Database | MongoDB via native `mongodb` 7.6 driver; Mongoose 9 only for the legacy `Debtor`/`User` schemas in `crm/lib/mongo.ts` / `mongo-user.ts` |
| Real-time voice (browser) | `livekit-client` 2.22, `@livekit/components-react` 2.9, `@livekit/components-styles` |
| Real-time voice (server) | `livekit-server-sdk` 2.18 (`AgentDispatchClient`, `RoomServiceClient`, `AccessToken`) |
| Voice agent | Python ≥3.10,<3.13 (3.11 in Docker), `livekit-agents[openai,silero,deepgram]==1.8.2`, `livekit-plugins-groq/sarvam/cartesia==1.8.2`, `aiohttp`, `pydantic` 2, `python-dotenv`, Silero VAD |
| LLM (fallback) | Gemini (`gemini-3.5-flash-lite` via OpenAI-compatible endpoint) → Groq (`qwen/qwen3.8-27b`, backup `openai/gpt-oss-120b`, optional second key) → LiveKit Cloud Inference (`google/gemini-2.5-flash`) → OpenAI (`gpt-4o-mini`) |
| STT / TTS (fallback) | Deepgram (`nova-3` STT, `aura-2-asteria-en` TTS) → Sarvam (`saaras:v3` / `bulbul:v3`, `en-IN`) → Cartesia TTS (`sonic-3`) / OpenAI (plugin-default STT, `nova` voice TTS) |
| Telephony | LiveKit SIP outbound trunk (e.g. Twilio Elastic SIP Trunk), `wait_until_answered`, encrypted media required |
| Email | Nodemailer 10 over SMTP (default Gmail `smtp.gmail.com:465`) |
| MCP | `@modelcontextprotocol/sdk` 1.6 (stdio JSON-RPC), `mongodb` 6, `dotenv` |
| Packaging | Docker multi-stage builds, Docker Compose, `uv` for the Python agent |

## Repository layout

```
.
├── crm/                        # Next.js CRM (UI + API + MCP)
│   ├── app/
│   │   ├── page.tsx            # public landing page
│   │   ├── layout.tsx          # root layout: ThemeProvider + AppShell, metadata
│   │   ├── dashboard/ accounts/ queue/ logs/ agent/ settings/ webhooks/
│   │   ├── database/page.tsx   # redirect → /queue
│   │   ├── settings/prompt/    # redirect → /agent/prompt
│   │   ├── auth/sign-in|sign-up/
│   │   └── api/                # route handlers (see API reference)
│   ├── components/
│   │   ├── layout/             # AppShell, Sidebar, Header, PageHeader
│   │   ├── ui/                 # button, card, dialog, input, table, tabs, badge, avatar, separator, MetricCard
│   │   ├── dashboard/          # MasterAccountTable, AINegotiationCard, charts…
│   │   ├── accounts/           # AccountsTable, AccountDetailModal, AccountDossierDrawer, NewAccountModal
│   │   ├── dialer/             # DialerCallStatus, DialerNegotiationPanel, LiveTranscriptView
│   │   ├── history/            # CallAuditModal, CallDetailDrawer
│   │   ├── charts/             # custom Visx bar/pie/ring charts + tooltips
│   │   ├── landing/            # HeroSection, VoiceDemoSimulator, PricingSection, …
│   │   └── theme/ThemeProvider.tsx
│   ├── lib/
│   │   ├── db.ts               # data-access layer over Mongo collections (1000+ lines)
│   │   ├── mongodb.ts          # MongoClient pool, db name `collection_crm`
│   │   ├── mongo.ts / mongo-user.ts  # legacy Mongoose Debtor / User schemas
│   │   ├── types.ts            # Account, CallRecord, QueuedCall, DashboardStats, …
│   │   ├── auth.ts / auth-client.ts  # Better Auth server + client
│   │   ├── tenant.ts           # session → TenantContext helpers
│   │   ├── agent-auth.ts       # Bearer CRM_AGENT_API_KEY (timing-safe) or session
│   │   ├── livekit-server.ts   # AgentDispatchClient / RoomServiceClient factory
│   │   ├── useVoiceSession.ts  # browser voice-session hook (livekit-client)
│   │   ├── email.ts            # SMTP transport, test mail, post-call debtor email
│   │   ├── promptDefaults.ts   # DEFAULT_AGENT_PROMPT, greeting, PROMPT_VARIABLES
│   │   └── fetcher.ts / utils.ts
│   ├── mcp_server/server.js    # MCP stdio server (see MCP server)
│   ├── proxy.ts                # route-protection middleware (Next proxy)
│   ├── Dockerfile              # node:20-alpine deps → builder → runner (non-root)
│   ├── next.config.mjs         # reactStrictMode
│   ├── vercel.json             # Vercel: framework nextjs, `next build`
│   └── package.json            # scripts: dev/build/start/lint(tsc)/doctor
├── voice_agent/                # LiveKit Python worker
│   ├── agent.py                # entrypoint, provider chains, tools, CallLogger (722 lines)
│   ├── prompts.py              # COLLECTION_AGENT_SYSTEM_PROMPT, GREETING_TEMPLATE
│   ├── test_agent.py           # CallContextTests / AssistantTests / EntrypointTests
│   ├── pyproject.toml          # uv project; Python >=3.10,<3.13; [tool.uv] package=false
│   ├── requirements.txt        # pip equivalent of pyproject deps
│   ├── .env.example            # minimal local-dev env (see root .env.example for all keys)
│   ├── Dockerfile              # python:3.11-slim, download-files, `agent.py start`
│   └── README.md               # SIP/Twilio trunk + dispatch walkthrough
├── scripts/                    # start/stop/logs/status/redeploy/docker-up/docker-down/dev
├── docker-compose.yml          # crm + agent, recovra-network, healthchecks
├── .env.example                # root env template (Docker Compose reads ./.env)
├── start.sh                    # top-level dispatcher (docker | dev | agent | build | help)
├── stop.sh logs.sh status.sh redeploy.sh   # thin wrappers over scripts/*.sh
└── package.json                # root: dev/build/start → crm, agent → uv run
```

## UI routes

All authenticated pages live inside the app shell (sidebar sections:
**Discover** → Dashboard, Debtor Accounts · **Activity** → Call Logs,
Queued Calls · **Agent Controls** → Agent Cadence & Rules, Agent Prompt ·
**Integrations** → Inbound Webhook; **Settings**/sign-out in the sidebar
footer).

| Route | Page | Data source |
| --- | --- | --- |
| `/` | Landing page (public) | static components; demo uses `/api/simulate-call` |
| `/auth/sign-in`, `/auth/sign-up` | Better Auth forms | `authClient` (`crm/lib/auth-client.ts`) |
| `/dashboard` | KPIs, trend/channel/outcome charts, master table, AI negotiation card | `/api/dashboard/stats`, `/api/accounts` (SWR) |
| `/accounts` | Debtor ledger, dossier drawer, new-account modal, call triggers | `/api/accounts` (+ `[id]`, `[id]/flag`, `[id]/plan`) |
| `/queue` | Retry queue, attempt progress, dispatch & queue actions | `/api/queue`, `/api/calls/dispatch` |
| `/logs` | Call history, disposition filter, audit modal | `/api/calls` |
| `/agent` | Cadence & rules, greeting preview, auto-reattempt toggle | `/api/settings`, `/api/queue` (SWR + mutate) |
| `/agent/prompt` | System-prompt & greeting editor with variable chips | `/api/settings` |
| `/settings` | Agent controls summary, per-minute billing from calls | `/api/calls`, links to prompt editor |
| `/settings/prompt` | Redirect → `/agent/prompt` | — |
| `/webhooks` | Webhook URL/key management, test runner, ingestion log | `/api/webhooks` |
| `/database` | Redirect → `/queue` | — |
| `/api/*` | JSON APIs (below) | MongoDB `collection_crm` |

## Frontend architecture

- **Root layout** (`crm/app/layout.tsx`): metadata
  (“Recovra | Collections that run themselves”), favicon `/icon_logo.png`,
  a `beforeInteractive` inline script that reads `localStorage['recovra-theme']`
  (default dark) to avoid FOUC, `ThemeProvider`, then `AppShell`.
- **Route protection** (`crm/proxy.ts`, matched on everything except
  `_next/static|image` and `favicon.ico`): public = `/`, `/auth*`,
  `/api*`, `/_next*`, and any path containing a `.` (static files). Signed-in
  users hitting `/auth/*` are redirected to `/dashboard`; unauthenticated
  users hitting protected pages are redirected to `/auth/sign-in?callbackUrl=…`.
  It checks the `better-auth.session_token` /
  `__Secure-better-auth.session_token` cookies only — per-route authorization
  still happens in handlers via `tenant.ts`.
- **Data fetching:** SWR with a shared `fetcher` (`crm/lib/fetcher.ts`);
  pages revalidate by `mutate(key)` after mutations (e.g. settings save
  mutates `/api/settings` + `/api/queue`; the voice hook mutates accounts,
  calls, stats, and queue when a browser call ends).
- **Browser voice:** `useVoiceSession(selectedAccount)` (329 lines) owns the
  `Room`, microphone track, remote audio tracks, duration/agent timers, and
  state `{callActive, isConnecting, agentConnected, callDuration, isMuted,
  isSpeaking: agent|debtor|idle, liveTranscript, error, audioBlocked}`.
  Cleanup on stop/unmount removes listeners, stops the mic, detaches tracks,
  and disconnects the room. `formatCallTime(secs)` renders `mm:ss`.
- **Components:** `components/ui` (shadcn-style primitives built on CVA),
  `components/charts` (hand-rolled Visx bar/pie/ring charts with context +
  tooltips), `components/dashboard` (master table, account pane, AI
  negotiation card, channel/daily/outcome charts), `components/dialer`
  (call status, negotiation panel, live transcript), `components/history`
  (call audit modal/detail drawer), `components/landing` (marketing sections
  incl. the `VoiceDemoSimulator`), `components/theme` (dark/light provider).

## Data model & persistence

- **Database:** `collection_crm` (hard-coded in `crm/lib/mongodb.ts` via
  `defaultClient.db('collection_crm')` / `getDb()`), reached through
  `MONGODB_URI` (required — the module throws at startup if unset).
  Connection options: IPv4-first DNS (`dns.setDefaultResultOrder('ipv4first')`,
  `family: 4`), 15s server-selection/connect timeouts, 30s socket timeout,
  pool `minPoolSize: 2`, `maxPoolSize: 20`. In development the client promise
  is cached on `global` to survive HMR.
- **Access layer:** `crm/lib/db.ts` exports a `db` object plus standalone
  debtor helpers. Every query is optionally scoped by `userId` (tenant).
  `_id` is stripped by `cleanDoc` so documents serialize with their string
  `id` fields. IDs are generated app-side: accounts `ACC-#####`, calls
  `CALL-####`, queue rows `Q-####`, notes `n-<timestamp>`, webhook-created
  accounts `CLI-######` (test payloads).

### Collections

| Collection | Type (`crm/lib/types.ts`) | Key fields / notes |
| --- | --- | --- |
| `accounts` | `Account` | `id`, `userId` (tenant), `name`, `phone`, `email`, `country`, `overdueAmount`, `predueAmount`, `externalUserId`, `metadata`, `originalCreditor`, `accountNumber`, `originalBalance`, `currentBalance`, `daysPastDue`, `bucket`, `status`, `riskScore`, `maxDiscountPercent`, `assignedCampaign`, `lastContactDate`, `nextActionDate`, `notes[]`, `paymentPlan?`, `promiseToPay?` |
| `calls` | `CallRecord` | `accountId`, `debtorName`, `startTime`, `durationSeconds`, `status`, `disposition`, `sentiment`, `complianceScore`, `miniMirandaPassed`, `transcript[]`, `summary`, `amountPromised?`, `promisedDate?` |
| `queued_calls` | `QueuedCall` | `accountId`, `phoneNumber`, `lastAttemptAt`, `lastDisposition`, `attemptCount`, `maxAttempts`, `nextAttemptAt`, `status`, `notes` |
| `campaigns` | `Campaign` | `name`, `targetBucket`, totals/rates/recovered amount, `status` — data-layer only (`getCampaigns`/`updateCampaign`), no dedicated page/route |
| `settings` | `QueueSettings` | one doc per tenant (`id: user_<userId>`, fallback `global` template): `brandName`/`companyName`, `reattemptIntervalMinutes` (default **60**), `maxReattempts` (default **3**), `autoReattemptEnabled` (default `true`), `customPrompt`, `greetingTemplate`, `webhookKey` |
| `webhook_logs` | `WebhookLog` | ingestion audit: status/code, action, client fields, raw payload + response, `sourceIp` |
| `debtors` | Mongoose `DebtorDocument` (`crm/lib/mongo.ts`) | legacy snake_case schema: `account_number` (unique), `full_name`, nested `contact{phone_e164, preferred_channel, language_pref, timezone}`, `financial{amount_due, currency, due_date, original_amount, age_days}`, `status`, `sequence_stage`, `do_not_contact_until`, `promise_to_pay`, `max_daily_attempts`/`attempts_today`, `interaction_history[]`. Used by the standalone helpers at the bottom of `db.ts` and as the first write target of `POST /api/calls/promise-to-pay` |
| Better Auth collections | adapter-managed | `mongoDb` handle passed to `mongodbAdapter`; user docs carry extra fields `role` (default “Recovery Officer”) and `organization` (default “Recovra”) — see `crm/lib/mongo-user.ts` for the Mongoose mirror |

### Enumerations & nested types (`crm/lib/types.ts`)

- `DpdBucket`: `30_DPD | 60_DPD | 90_DPD | 120_PLUS_CHARGE_OFF`
- `AccountStatus`: `ACTIVE | PROMISE_TO_PAY | INSTALLMENT_PLAN | SETTLED |
  DISPUTED | HARDSHIP_HOLD | UNREACHABLE`
- `PromiseToPay`: `{amount, date, method, status: PENDING|KEPT|BROKEN}`
- `PaymentPlan`: `{monthlyAmount, months, startDate, remainingBalance}`
- `Note`: `{id, text, date (YYYY-MM-DD), author}`
- `CallDisposition`: `PROMISE_TO_PAY | SETTLEMENT_OFFERED | PAYMENT_PLAN |
  DISPUTE_RAISED | HARDSHIP | CALL_BACK | REFUSAL | NO_ANSWER | VOICEMAIL`
- `CallRecord.status`: `COMPLETED | IN_PROGRESS | FAILED | VOICEMAIL`;
  `sentiment`: `POSITIVE|NEUTRAL|DEFENSIVE|ANXIOUS|ANGRY`;
  transcript entries `{id, speaker: agent|debtor|system, text, timestamp,
  sentiment?}`.
- `QueuedCallStatus`: `QUEUED | DUE | IN_PROGRESS | COMPLETED | CANCELLED |
  EXHAUSTED`
- `DashboardStats`: `{dailyTrend[30], trendSummary{total, avgPerDay, peak,
  daysCount}, channelBreakdown{voice, message, email, total},
  outreachOutcome{completed, responded, notResponded, totalSessions},
  portfolioSummary{totalAccounts, totalBalance, totalOverdue (≥30 DPD &
  not SETTLED), promisedAmount, queuedCallsCount}}`. Note the channel
  breakdown is heuristic: “message”/“email” counts are derived from
  dispositions, PTPs, and keyword matches (`sms`/`message`/`email`) in
  account notes.
- Webhooks: `InboundClientPayload`, `WebhookLog`
  (`action: CREATED|UPDATED|DELETED|SKIPPED`), `WebhookConfig`.

### Data-access layer (`crm/lib/db.ts`)

Grouped functions on the exported `db` object: accounts
(`getAccounts/getAccountById/updateAccount/addAccount/addNote/
recordPromiseToPay`), calls (`getCalls/getCallById/addCall/
finishInProgressCall`), campaigns, metrics (`getMetrics`: outstanding,
PTP total, avg compliance, recovery rate = recovered ÷ original),
database explorer listing (`getDatabaseCollections`, allow-listed domain
collections), queue settings + queued calls CRUD, dashboard stats,
webhook key/log/ingestion (`getWebhookKey/regenerateWebhookKey/
getUserIdByWebhookKey/addWebhookLog/getWebhookLogs/ingestClientFromWebhook`),
plus legacy debtor helpers (`getDebtorByAccountNumber`,
`updateDebtorByAccountNumber`, `incrementAttemptsToday`,
`resetAttemptsToday`, `pushInteractionHistory`).

`addCall` is more than an insert: if an `IN_PROGRESS` call exists for the
account it updates that record instead of duplicating, stamps
`lastContactDate` on the account, then reconciles `queued_calls` — resolved
dispositions (`PROMISE_TO_PAY`, `PAYMENT_PLAN`, `SETTLEMENT_OFFERED` with
`COMPLETED` status) complete all queue rows for the account; otherwise the
row is rescheduled at `now + reattemptIntervalMinutes` (if auto-reattempt
is on and attempts remain) or marked `EXHAUSTED`.

## Auth, tenancy & route protection

- **Better Auth** (`crm/lib/auth.ts`): email+password enabled; MongoDB
  adapter over the shared `mongoDb` handle; base URL from `BETTER_AUTH_URL`
  (falls back to `VERCEL_URL` / `http://localhost:3000`); sessions expire in
  7 days with a 1-day update age; extra user fields `role` and
  `organization`. Trusted origins include localhost (any port), `*.vercel.app`,
  the production CRM origin, `NEXT_PUBLIC_APP_URL`, plus the request’s own
  `Origin`/`Referer` at runtime.
- **Tenant context** (`crm/lib/tenant.ts`): `getTenantFromRequest` resolves
  the session user to `{userId, email, name, organization, role}`;
  `getTenantFromRequest`-gated routes return `401` via
  `unauthorizedResponse()` and cross-tenant misses return `404` via
  `notFoundOrForbiddenResponse()` (existence is not leaked).
- **Agent authorization** (`crm/lib/agent-auth.ts`):
  `isAgentOrSessionAuthorized` accepts either a signed-in session **or**
  `Authorization: Bearer <CRM_AGENT_API_KEY>`, compared with
  `crypto.timingSafeEqual` over SHA-256 digests. Used by the agent-facing
  write routes (`/api/calls`, `/api/calls/promise-to-pay`,
  `/api/accounts/[id]/flag|plan`).
- **Webhook authorization:** per-user `webhookKey` stored on the tenant’s
  `settings` doc; accepted via `Authorization: Bearer`, `x-webhook-secret`,
  `x-api-key`, or `?key=`/`?secret=` query param (Section:
  Webhook ingestion).

## API reference

All routes live under `crm/app/api/`. “Session” = Better Auth session cookie;
“Agent” = session **or** Bearer `CRM_AGENT_API_KEY`
(`agent-auth.ts`); “Tenant” = session, with every query scoped to the
tenant’s `userId`.

### Health & auth

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | public | `{status:"healthy", service:"recovra-crm", timestamp, uptime}` — used by the Docker healthcheck (`wget --spider`) |
| `*` | `/api/auth/[...all]` | — | Better Auth handler (sign-in/up, session, sign-out) |

### Accounts

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/accounts?status=&bucket=&q=` | Tenant | Tenant’s accounts filtered by status (`ALL` = no filter), DPD bucket, and free text (name/id/phone/creditor); returns `{accounts, metrics}` |
| `POST` | `/api/accounts` | Tenant | Create account; server assigns `ACC-#####`, `userId`, defaults `riskScore: 50`, `maxDiscountPercent: 20`; `201` |
| `GET` | `/api/accounts/[id]` | Tenant | One account or `404` |
| `PATCH` | `/api/accounts/[id]` | Tenant | Partial update; `userId` is stripped from the body before applying |
| `POST` | `/api/accounts/[id]/flag` | Agent | Body `{category, notes}` → status `HARDSHIP_HOLD` if `category` contains `HARDSHIP`, else `DISPUTED`; adds an “AI Voice Agent” note; returns `{success, account}` |
| `POST` | `/api/accounts/[id]/plan` | Agent | Body `{monthlyAmount, months, startDate, total}` → status `INSTALLMENT_PLAN`, `paymentPlan.remainingBalance = total ?? currentBalance`, audit note; returns `{success, account}` |

### Calls & dispatch

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/calls` | Tenant | Tenant’s call records, newest first (`{calls}`) |
| `POST` | `/api/calls` | Agent | Persist a finished call (agent `CallLogger` posts here). Defaults: `durationSeconds: 120`, `disposition: PROMISE_TO_PAY`, `sentiment: POSITIVE`, `complianceScore: 99`, `miniMirandaPassed: true`. Owner tenant resolved from the account. If disposition is `PROMISE_TO_PAY` with amount+date, also records the PTP. Sends the post-call debtor email when the account has an email. `201` |
| `POST` | `/api/calls/promise-to-pay` | Agent | Body `{accountId, amount, date, method}` (all required). Writes **first** to the legacy `debtors` collection by `account_number` (`status: PROMISE_TO_PAY`, `sequence_stage: reminder_4`), else to `accounts` (status, `nextActionDate`, `promiseToPay{P…ENDING}`, note). Returns `{success, message, account}` |
| `POST` | `/api/calls/dispatch` | Session | Start an outbound SIP call — see Caller workflows. Body `{accountId, phoneNumber?, dueAmount?}`; returns `{success, roomName, dispatchId, phoneNumber, debtorName, dueAmount, updatedAccount}` |
| `GET` | `/api/calls/dispatch/status?roomName=` | Session | LiveKit room probe → `DIALING` (no/agents-only participants), `RINGING`, `CONNECTED` (+`agentConnected`, `joinedAt`), or `ENDED` when the room is gone |
| `POST` | `/api/calls/dispatch/hangup` | Session | Body `{roomName?, accountId?}` (either) → deletes the LiveKit room and/or `finishInProgressCall(accountId, COMPLETED)`; returns `{success, status:"TERMINATED"}` |
| `POST` | `/api/token` | Session | Mint a browser/phone voice session — see below |
| `POST` | `/api/simulate-call` | Tenant if present | Rule-based landing-demo simulator. Body `{accountId, debtorName, creditor, balance, userMessage, history[]}` → `{agentResponse, sentiment, actionTriggered, actionData}` (keyword heuristics: PTP on “pay/next week”, hardship on “lost my job/hospital”, dispute on “not mine/fraud”, refusal of discounts/installments, …). No LLM/LiveKit involved |

**`POST /api/token` details.** Body `{accountId, mode?: "phone"|"browser"
(default "phone"), phoneNumber?, dueAmount?}`. Validates the account’s
fields (balance ≥ 0 finite, DPD safe integer ≥ 0, discount cap 0–100,
name/creditor ≤ 200 chars) → `422` if not voice-ready; invalid LiveKit
config → `503`. Phone mode sanitizes the number to E.164
(`/^\+[1-9]\d{7,14}$/`, `400` on failure) and puts `phone_number` +
`participantIdentity: borrower-<accountId>` in the dispatch metadata;
browser mode makes the operator the expected participant. Issues a 5-minute
`AccessToken` with a `RoomConfiguration` dispatching
`LIVEKIT_AGENT_NAME`, grants: join room, publish microphone only, subscribe;
no data publishing. Returns `{token, url, roomName, participantName}` with
`Cache-Control: no-store`. Room names: `collection-<uuid>`; operator
identity: `operator-<uuid>`.

### Queue, dashboard, settings, database

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/queue` | Tenant | `{settings, queuedCalls}` with live status healing: stale `IN_PROGRESS` (>30s with no active call) → `QUEUED`/`EXHAUSTED`; due `QUEUED` rows surface as `DUE` |
| `POST` | `/api/queue` | Tenant | Body `{action, id, nextAttemptAt?}` — `reattempt_now` (increment attempt, schedule next / exhaust), `cancel` → `CANCELLED`, `dismiss` → delete row, `reschedule` → `QUEUED` at given/default +1h time |
| `GET` | `/api/dashboard/stats` | Tenant | `{stats: DashboardStats}` — 30-day trend, channel breakdown, outreach outcomes, portfolio summary (computed in `db.getDashboardStats`) |
| `GET` | `/api/settings` | Tenant | Tenant’s `QueueSettings` (auto-created with defaults on first read) |
| `POST` | `/api/settings` | Tenant | Partial update; validates `reattemptIntervalMinutes`/`maxReattempts` > 0 (rounded), `companyName`/`brandName` sync to each other, `autoReattemptEnabled`, `customPrompt`, `greetingTemplate` |
| `GET` | `/api/settings/mcp` | — (diagnostic) | `{serverPath, serverExists, isGlobalConfigured, globalConfigPath, tools[6], configs{antigravity, claudeDesktop, cursor}}` — checks `mcp_server/server.js` exists and whether `~/.gemini/config/mcp_config.json` already registers `recovra-crm`; returns copy-paste client configs |
| `POST` | `/api/settings/mcp` | Tenant | Live MCP diagnostic: runs dashboard/accounts/calls queries and returns `{status, serverProtocol, databaseStatus, userId, toolsCount, sampleLiveQuery{…}}` |
| `GET` | `/api/database` | Tenant | `{dbType:"MongoDB Atlas Cluster", connected:true, collections, tables}` from `getDatabaseCollections` |
| `POST` | `/api/database` | Tenant | Ad-hoc explorer query `{collection}` or `{query}` (JSON filter or leading collection word). Allow-list only: `accounts, calls, queued_calls, campaigns, settings` (else `403`); always tenant-scoped (`settings` by `id: user_<id>`), `limit(25)`, `_id` cleaned |

### Webhooks

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/webhooks` | Tenant | `{webhookUrl, webhookKey, logs (latest 50), totalReceived, lastReceivedAt}`; URL built from `x-forwarded-host/proto` |
| `POST` | `/api/webhooks` | Tenant | `{action:"regenerate_key"}` rotates the key; `{action:"test_webhook", payload?}` ingests a sample client (defaults: Jane Doe, +1-555-891-2345, overdue 1420 / pre-due 350) and logs it |
| `OPTIONS` | `/api/webhooks/incoming` | public | CORS preflight (`204`, allows `Authorization`, `x-webhook-secret`, `x-api-key`) |
| `POST` | `/api/webhooks/incoming` | Webhook key | Ingest debtor record(s) — see Webhook ingestion |

## Voice agent

`voice_agent/agent.py` (722 lines) is a LiveKit Agents 1.x worker:
`AgentServer(num_idle_processes=1, setup_fnc=prewarm_process)` with one
`@server.rtc_session(agent_name=LIVEKIT_AGENT_NAME)` entrypoint. Silero VAD
is prewarmed per idle process (`proc.userdata["vad"]`) and reused, with a
lazy `_get_vad()` singleton fallback. CLI modes come from LiveKit:
`python agent.py dev` (local), `python agent.py start` (production/Docker),
`python agent.py download-files` (fetch VAD/plugin files).

### Call context (dispatch metadata)

Account context arrives **only** as job metadata JSON and is validated by
the Pydantic `CallContext` model; invalid metadata (or a phone number
without a SIP trunk) shuts the job down without dialing:

| Field | Rules |
| --- | --- |
| `accountId` | required, 1–100 chars |
| `debtorName` | required, 1–200 chars |
| `companyName` | default `"Recovra"`; alias `brandName` |
| `originalCreditor` | required, 1–200 chars |
| `currentBalance` | required, ≥ 0, finite; alias `balance` |
| `daysPastDue` | required, integer ≥ 0 |
| `maxDiscountPercent` | required, 0–100, finite; alias `maxDiscount` |
| `phone_number` | optional; E.164 pattern `^\+[1-9]\d{7,14}$` — presence means “dial out over SIP” |
| `participantIdentity` | default `"borrower"`, 1–100 chars |
| `customPrompt`, `greetingTemplate` | optional overrides from CRM settings |

Special case: LiveKit **Console/playground rooms** (room name containing
`console`) with no metadata get demo context
(`ACC-CONSOLE-001`, Alex Mercer, $1450.00, 45 DPD, 25% cap) and their call
logs are **not** flushed to the CRM.

### Provider selection & fallback chains

Keys are read per job; the worker refuses to start a session if no LLM key
(`GEMINI_API_KEY`/`GOOGLE_API_KEY`, `GROQ_API_KEY`, `GROQ_API_KEY_BACKUP`/
`GROQ_BACKUP_API_KEY`, or `OPENAI_API_KEY`) or no voice key (Deepgram,
Sarvam/`SARVAM_API`, Cartesia, or OpenAI) is present. Multiple candidates
are wrapped in LiveKit `FallbackAdapter`s:

- **STT:** Deepgram → Sarvam (`language="en-IN"`, `SARVAM_STT_MODEL`,
  default `saaras:v3`) → OpenAI (only if neither configured). Adapter:
  `attempt_timeout=3.0`, `max_retry_per_stt=1`.
- **LLM:** Gemini via OpenAI-compatible endpoint
  (`GEMINI_BASE_URL`, default Google’s `…/v1beta/openai/`;
  `GEMINI_MODEL`, default `gemini-3.5-flash-lite`) → Groq primary model
  (`GROQ_MODEL`, default `qwen/qwen3.8-27b`) **and** Groq backup model
  (`GROQ_BACKUP_MODEL`, default `openai/gpt-oss-120b`) on the same key →
  same pair on the backup key if distinct → LiveKit Cloud Inference
  (`google/gemini-2.5-flash`, needs LiveKit key+secret, failures only logged)
  → OpenAI (`OPENAI_MODEL`, default `gpt-4o-mini`).
- **TTS:** Deepgram (`DEEPGRAM_TTS_MODEL`, default `aura-2-asteria-en`) →
  Sarvam (`bulbul:v3`, `en-IN`, `SARVAM_TTS_SPEAKER`, default `kavya`) →
  Cartesia (`CARTESIA_TTS_MODEL`/`CARTESIA_MODEL`, default `sonic-3`;
  `CARTESIA_TTS_VOICE`/`CARTESIA_VOICE`) → OpenAI `"nova"` voice if nothing
  else. Adapter: `max_retry_per_tts=1`.

### Session & turn handling

- Connects `AUDIO_ONLY` (`AutoSubscribe.AUDIO_ONLY`); waits up to 30s for
  the expected participant identity (any participant in console rooms).
- For outbound: `create_sip_participant(..., wait_until_answered=True,
  ringing_timeout=45s, max_call_duration=900s, hide_phone_number=True,
  media_encryption=SIP_MEDIA_ENCRYPT_REQUIRE, timeout=60)`. The greeting is
  only spoken **after** the call is answered; SIP/participant failures clean
  up without greeting.
- `AgentSession` turn handling: fixed endpointing (`min_delay=0.35`,
  `max_delay=1.0`), `preemptive_generation.enabled=False` (avoids speculative
  tokens), `min_consecutive_speech_delay=0.0`, `record=False` (no recording).
- `room_io.RoomOptions(text_input=False,
  delete_room_on_close=<phone call>)`; `finished` is set by the matching
  participant disconnecting or the room disconnecting; the wait is capped
  at 900s.
- Session events are wired for: `conversation_item_added` (transcript
  capture), `agent/user_state_changed`, `speech_created`, `error`, and
  `function_tools_executed` (records tool usage; extracts PTP amount/date
  from `record_promise_to_pay` arguments into the call log).
- Cleanup always: drain remaining `session.history` messages into the
  transcript, close the session, flush the call log to the CRM, delete the
  room for phone calls, then `ctx.shutdown(...)`.

### Agent tools

All mutations go through `CollectionAssistant.sync_crm(path, payload)`:
requires `CRM_AGENT_API_KEY` (no key ⇒ returns `False` **without opening a
client**), `POST {CRM_API_BASE}/{path}` with `Authorization: Bearer …`,
10s timeout, no redirects, and success requires a JSON body with
`success === true` **and** a truthy `account`. Tools only tell the borrower
an action succeeded when the CRM confirms it.

| Tool | Validation | CRM effect |
| --- | --- | --- |
| `record_promise_to_pay(amount, payment_date, payment_method="Online Portal")` | finite, `0 < amount ≤ currentBalance`; ISO date, not in the past | `POST /api/calls/promise-to-pay {accountId, amount, date, method}` |
| `calculate_settlement_discount(discount_percent)` | `0 ≤ pct ≤ maxDiscountPercent` (the account cap) | **No CRM write** — returns the authorized payoff amount computed locally |
| `setup_installment_plan(monthly_amount, number_of_months, start_date)` | positive amount; `1 ≤ months ≤ 12`; `monthly × months` must equal balance within $0.01; future start date | `POST /api/accounts/{accountId}/plan {monthlyAmount, months, startDate, total}` |
| `log_dispute_or_hardship(category, notes)` | `category ∈ {HARDSHIP_MEDICAL, HARDSHIP_UNEMPLOYMENT, DISPUTE_AMOUNT, DISPUTE_IDENTITY}` | `POST /api/accounts/{accountId}/flag {category, notes}` |
| `end_call` | — | waits for playout, then deletes the room |

> Prompt vs. tools: the **default prompt** (`prompts.py` /
> `promptDefaults.ts`) instructs “Sarah” to **never offer discounts or
> installment plans** (redirecting those requests to an email follow-up) and
> to only accept full payment or a 7–14 day promise-to-pay. The settlement
> and installment tools/endpoints still exist and are validated as above —
> they become reachable if you replace the prompt from the Prompt Editor
> (`customPrompt` in settings is passed through dispatch metadata).

### Prompt & greeting customization

- Defaults live in `voice_agent/prompts.py`
  (`COLLECTION_AGENT_SYSTEM_PROMPT`, `GREETING_TEMPLATE`) and are mirrored
  for the UI in `crm/lib/promptDefaults.ts` (`DEFAULT_AGENT_PROMPT`,
  `DEFAULT_GREETING_TEMPLATE`, `PROMPT_VARIABLES`).
- Per-tenant overrides (`settings.customPrompt` / `greetingTemplate`) are
  copied into dispatch metadata by `/api/calls/dispatch` and `/api/token`
  and take precedence when non-empty.
- Placeholders substituted before the session starts: `{current_date}`,
  `{current_time}`, `{company_name}`, `{debtor_name}`, `{account_id}`,
  `{original_creditor}`, `{outstanding_balance}` (formatted `#,##0.00`),
  `{days_past_due}`, `{max_discount_percent}`. If a custom prompt omits the
  live date, a `TEMPORAL CONTEXT` block is appended automatically.
  Greeting: formatted with debtor + company when `{company_name}` is
  present, otherwise debtor-only.
- Default persona rules: identify as “Sarah”, a live resolution
  representative (never claim to be an AI), never ask for DOB/SSN/bank
  credentials, confirm identity (“Am I speaking with …?”), give the
  statutory attempt-to-collect notice, state balance + creditor + DPD,
  keep replies to 1–2 sentences ending with a question, deflect off-topic
  questions to email, end the call on wrong number / stop requests.

### Call logging & dispositions

`CallLogger` dedupes transcript messages by id, timestamps them relative to
call start (`mm:ss`), tracks tools used, and on flush `POST`s to
`{CRM_API_BASE}/calls` (15s timeout, Bearer key) with `{accountId,
debtorName, startTime, durationSeconds, status, disposition, sentiment:
"NEUTRAL", complianceScore: 98, miniMirandaPassed: true, transcript,
summary, amountPromised, promisedDate}` — note sentiment/compliance/
mini-Miranda are currently hard-coded in the flush payload. Disposition is
derived from the **last** tool used via `_TOOL_DISPOSITION_MAP`:
`record_promise_to_pay→PROMISE_TO_PAY`,
`calculate_settlement_discount→SETTLEMENT_OFFERED`,
`setup_installment_plan→PAYMENT_PLAN`,
`log_dispute_or_hardship→DISPUTE_RAISED`; otherwise `CALL_BACK`.
`TwirpError`/timeout/any exception sets status `FAILED` (still flushed).

## Caller workflows

(See “Call flows” under Overview for the narrative; this section is the
operational reference.)

### Outbound SIP call (CRM-triggered)

```http
POST /api/calls/dispatch            (session cookie)
{ "accountId": "ACC-12345", "phoneNumber": "+19897474190", "dueAmount": 250 }
→ 200 { success, roomName: "call-<uuid12>", dispatchId, phoneNumber,
        debtorName, dueAmount, updatedAccount }
→ 400 invalid E.164 / missing phone · 404 unknown account · 401 no session
```

Side effects: account note (“Autonomous collection call dispatched to …”),
`lastContactDate`, `IN_PROGRESS` call row, `queued_calls` upsert
(`status: IN_PROGRESS`, `attemptCount+1`, `maxAttempts` from settings).
Poll `GET /api/calls/dispatch/status?roomName=…` for `DIALING | RINGING |
CONNECTED | ENDED`; hang up with `POST /api/calls/dispatch/hangup`.

### Manual dispatch (LiveKit CLI — billable!)

Only trusted server-side callers should dispatch. This places a **real,
billable** call — use your own authorized test number and a real CRM account:

```bash
lk dispatch create --new-room --agent-name recovra-collection-agent \
  --metadata '{"phone_number":"+12025550123","accountId":"test-account","debtorName":"Test Borrower","originalCreditor":"Test Creditor","currentBalance":1000,"daysPastDue":30,"maxDiscountPercent":20}'
```

Omit `phone_number` for a browser-only room and join as participant
`borrower` (or set `participantIdentity`). Full Twilio/LiveKit SIP trunk
setup is in [`voice_agent/README.md`](voice_agent/README.md).

### Browser session (CRM-triggered)

```http
POST /api/token                     (session cookie)
{ "accountId": "ACC-12345", "mode": "browser" }
→ 200 { token, url, roomName, participantName }   (Cache-Control: no-store)
```

The client (`useVoiceSession`) connects to `url`/`roomName` with the token;
the agent is dispatched into the room by the token’s `RoomConfiguration`.

## Webhook ingestion

`POST /api/webhooks/incoming` (CORS-enabled, `OPTIONS` → `204`):

- **Auth:** webhook key via `Authorization: Bearer <key>`, `x-webhook-secret`,
  `x-api-key`, or `?key=`/`?secret=`. The key maps to a tenant via
  `settings.webhookKey`; missing key → `401 UNAUTHORIZED`, unknown key →
  `401 INVALID_CREDENTIALS`. Every attempt (including bad JSON) is written
  to `webhook_logs`.
- **Payload shapes:** a single object, a bare array, `{clients: […]}`, or
  `{data: […]}`. Per-record fields (`InboundClientPayload`):
  `name` (aliases: `clientName`, `debtorName`, `fullName`), `email`
  (`clientEmail`), `phoneNumber`/`phone` (`mobile`, `cell`), `country`
  (`countryCode`), `overdueAmount`, `predueAmount`, `accountNumber`
  (`account_number`), `originalCreditor` (`creditor`), `externalUserId` /
  `metadata.userId`, `metadata`, `notes`. At least one identifier (name,
  external user id, account number, phone, or email) is required per record.
- **Dedupe/upsert** (`db.ingestClientFromWebhook`, tenant-scoped): matches
  existing accounts by `externalUserId`, `metadata.userId`, `accountNumber`,
  phone, or email.
- **Zero balances:** if `overdueAmount ≤ 0 && predueAmount ≤ 0`, an existing
  account (and its queued calls) is **deleted** (`DELETED`), otherwise the
  record is `SKIPPED`.
- **Create/update:** `currentBalance = overdueAmount > 0 ? overdueAmount :
  overdue+predue`, creditor falls back to tenant company name, an audit note
  is prepended, and the debtor is queued for outreach when applicable.
- **Response:** `{success, count, processed[{id, name, phone, email,
  country, overdueAmount, predueAmount, currentBalance, status, action,
  isNew, queuedForOutreach, message}], errors?, executionTimeMs}` with
  `201` if any record was created, else `200`; `400` if nothing processed.

```bash
curl -X POST http://localhost:3000/api/webhooks/incoming \
  -H "Authorization: Bearer $WEBHOOK_KEY" -H 'Content-Type: application/json' \
  -d '{"name":"Jane Doe","email":"jane@example.com","phoneNumber":"+15558912345",
       "country":"United States","overdueAmount":1420.00,"predueAmount":350.00,
       "originalCreditor":"Acme Bank","accountNumber":"CLI-100001"}'
```

## Queue & reattempt lifecycle

Queue behavior is driven by the tenant’s `QueueSettings`
(`reattemptIntervalMinutes` default 60, `maxReattempts` default 3,
`autoReattemptEnabled` default true — editable at `/agent`):

1. **Enqueue:** webhook ingestion and outbound dispatch create/upsert
   `queued_calls` rows (`QUEUED`, or `IN_PROGRESS` when dialing).
2. **Due:** `GET /api/queue` presents `QUEUED` rows whose `nextAttemptAt`
   has passed as `DUE` (computed, not persisted).
3. **Dialing:** dispatch sets `IN_PROGRESS`, bumps `attemptCount`.
4. **Outcome reconciliation** (`addCall` in `db.ts`):
   - `COMPLETED` + `PROMISE_TO_PAY | PAYMENT_PLAN | SETTLEMENT_OFFERED`
     → all queue rows for the account become `COMPLETED`.
   - Anything else → if auto-reattempt is on and `attemptCount <
     maxAttempts`, reschedule (`QUEUED`, `nextAttemptAt = now + interval`);
     otherwise `EXHAUSTED`.
5. **Self-healing reads:** `GET /api/queue` checks `IN_PROGRESS` rows older
   than 30s; if no active call exists for the account it heals the row to
   `QUEUED` (next interval) or `EXHAUSTED`.
6. **Manual actions** (`POST /api/queue`): `reattempt_now` (attempt+1,
   schedule-or-exhaust bookkeeping), `cancel`, `reschedule` (custom or
   +1h), `dismiss` (delete). Actual dialing always goes through
   `POST /api/calls/dispatch` (or the CLI) — the worker itself never retries
   automatically.

## MCP server

`crm/mcp_server/server.js` is a stdio MCP server (`recovra-crm-mcp`,
package `recovra-crm-mcp`) that queries MongoDB directly. It **throws at
startup if `MONGODB_URI` is unset**. Tenant scoping: each tool accepts an
optional `userId` argument, falling back to the `RECOVRA_USER_ID` env var
(unscoped if neither is set — set it for multi-tenant safety).

| Tool | Parameters | Returns |
| --- | --- | --- |
| `get_dashboard_summary` | `days?` (default 30) | Portfolio KPIs: accounts, total/overdue/pre-due balances, PTP total, calls made, recovery rate, compliance, trends |
| `get_customers` | `query?, status?, bucket?, minDaysPastDue?, limit?` | Matching debtor accounts |
| `get_customer_detail` | `identifier` (required: id, name, or phone) | Profile, notes, PTP, full call logs + transcripts |
| `get_delinquency_and_aging` | none | Overdue vs pre-due across Current/30/60/90/120+ DPD buckets |
| `get_calls_and_telemetry` | `accountId?, disposition?, status?, limit?, includeTranscripts?` | Call records, durations, dispositions, compliance scores, transcripts |
| `get_recovery_queue` | `status?` | Retry queue rows (voicemail/no-answer/callback) with attempt counts |

Run it / register it (adjust the path; full guide in
[`crm/mcp_server/README.md`](crm/mcp_server/README.md)):

```bash
cd crm/mcp_server && npm install && npm start   # MONGODB_URI must be in env
```

```json
{
  "mcpServers": {
    "recovra-crm": {
      "command": "node",
      "args": ["/path/to/Recovra-AI/crm/mcp_server/server.js"],
      "env": { "MONGODB_URI": "mongodb+srv://…", "RECOVRA_USER_ID": "your-user-id" }
    }
  }
}
```

The CRM’s `/settings/mcp` endpoints (`GET`/`POST /api/settings/mcp`) surface
the same tool list, server path, copy-paste configs (Antigravity / Claude
Desktop / Cursor), global-config detection
(`~/.gemini/config/mcp_config.json`), and a live DB diagnostic test.

## Prerequisites

- **Docker Engine + Compose v2** (recommended path), *or*:
- **Node.js ≥ 20 + npm** for the CRM, and **Python 3.10–3.12** (3.11
  recommended; `pyproject.toml` pins `>=3.10,<3.13`) plus
  [`uv`](https://docs.astral.sh/uv/) for the voice agent.
- A **MongoDB** instance (Atlas or local) — `MONGODB_URI` is required; there
  is no hardcoded fallback, and the app always uses database `collection_crm`.
- A **LiveKit project** (Cloud or self-hosted): `LIVEKIT_URL`,
  `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`. Self-hosted telephony additionally
  needs the LiveKit SIP service.
- AI provider keys for the agent: at least **one LLM key** (Gemini, Groq, or
  OpenAI) **and** at least **one voice key** (Deepgram, Sarvam, Cartesia, or
  OpenAI) — the worker exits with a clear `ValueError` otherwise.
- Optional: **SIP outbound trunk** (`LIVEKIT_SIP_OUTBOUND_TRUNK_ID`, a
  LiveKit trunk id `ST_…`, plus E.164 `LIVEKIT_SIP_CALLER_NUMBER`) for real
  phone calls; **SMTP** credentials for post-call emails; the **LiveKit CLI**
  (`lk`) for manual dispatches.

## Quick start (Docker, recommended)

```bash
git clone https://github.com/mohitjoer/Recovra-AI.git
cd Recovra-AI

cp .env.example .env   # then fill in every placeholder (see Configuration)
./start.sh             # docker compose up -d, waits for /api/health
```

1. Fill `.env` (root): LiveKit credentials + public URL, `MONGODB_URI`,
   `BETTER_AUTH_SECRET` (≥32 chars), `CRM_AGENT_API_KEY` (generate with
   `python -c 'import secrets; print(secrets.token_urlsafe(32))'` — the same
   value is shared by both containers via Compose), SMTP, and at least one
   LLM + one voice provider key for the agent.
2. `./start.sh` auto-copies `.env.example` → `.env` if missing, builds both
   images, starts `crm`, waits up to ~30s for `GET /api/health`, then starts
   `agent` (Compose `depends_on: service_healthy` enforces the ordering).
3. Open http://localhost:3000 → sign up at `/auth/sign-up` → you’re in a
   fresh tenant workspace. Health: http://localhost:3000/api/health →
   `{"status":"healthy","service":"recovra-crm",…}`.
4. Operate with `./logs.sh`, `./status.sh`, `./redeploy.sh`, `./stop.sh`
   (or `docker compose logs -f crm|agent`, `docker compose ps`).

> ⚠️ Placeholders in `.env.example` will not work against real services.
> `NEXT_PUBLIC_LIVEKIT_URL` defaults to `LIVEKIT_URL` in Compose if unset.

## Local development (without Docker)

CRM and agent run as two separate processes; both need MongoDB + LiveKit
reachable. There are three env files — don’t mix them up:

| File | Read by | Template |
| --- | --- | --- |
| `.env` (root) | Docker Compose (both containers) | [`.env.example`](.env.example) |
| `crm/.env.local` | Next.js dev server | [`crm/.env.local.example`](crm/.env.local.example) (local Mongo `mongodb://localhost:27017/collection_crm`, demo LiveKit) |
| `voice_agent/.env` | Python agent (`load_dotenv` next to `agent.py`) | [`voice_agent/.env.example`](voice_agent/.env.example) (minimal set) |

```bash
cp .env.example .env
cp crm/.env.local.example crm/.env.local       # set real values + same CRM_AGENT_API_KEY
cp voice_agent/.env.example voice_agent/.env   # CRM_API_BASE=http://localhost:3000/api
```

**Terminal 1 — CRM**

```bash
npm --prefix crm install
./start.sh dev        # or: npm run dev   (next dev on :3000)
```

**Terminal 2 — voice agent**

```bash
cd voice_agent && python agent.py download-files   # Silero VAD etc. (once)
cd .. && ./start.sh agent     # uv run python agent.py dev
# alternatives: npm run agent · (venv) pip install -r requirements.txt && python agent.py dev
```

Notes: `./start.sh agent` prefers `uv` (`~/.local/bin/uv` fallback), else an
existing `voice_agent/.venv`, else system `python3`. CRM-only development
(dashboard, simulator, webhooks) works without the agent; live calls need
both processes sharing the same LiveKit project and `CRM_AGENT_API_KEY`.

## Configuration

### Environment files

| Variable group | Root `.env` (Compose) | `crm/.env.local` (dev) | `voice_agent/.env` (dev) |
| --- | --- | --- | --- |
| LiveKit (`LIVEKIT_URL/API_KEY/API_SECRET`, `NEXT_PUBLIC_LIVEKIT_URL`, `LIVEKIT_AGENT_NAME`) | ✅ | ✅ | ✅ (no `NEXT_PUBLIC_*`) |
| SIP (`LIVEKIT_SIP_OUTBOUND_TRUNK_ID`, `LIVEKIT_SIP_CALLER_NUMBER`) | ✅ | trunk only (dispatch) | ✅ |
| `MONGODB_URI`, `BETTER_AUTH_SECRET/URL` | ✅ | ✅ | — |
| `CRM_AGENT_API_KEY` | ✅ shared | ✅ must match agent | ✅ must match CRM |
| `CRM_API_BASE` | forced `http://crm:3000/api` in Compose | display/CRM-side only | `http://localhost:3000/api` |
| SMTP (`SMTP_HOST/PORT/SECURE/USER/PASS/FROM`) | ✅ (CRM container) | ✅ | — |
| AI keys (Gemini/Groq/Deepgram/Sarvam/Cartesia/OpenAI + models) | ✅ (agent container) | — | ✅ |
| `PORT/HOSTNAME/NODE_ENV` | ✅ (Compose-set) | Next defaults | — |

### Variables (template: [`.env.example`](.env.example))

| Group | Variables (default · notes) |
| --- | --- |
| LiveKit | `LIVEKIT_URL` (required, `wss://…`), `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `NEXT_PUBLIC_LIVEKIT_URL` (browser-facing; Compose falls back to `LIVEKIT_URL`), `LIVEKIT_AGENT_NAME` (`recovra-collection-agent`) |
| SIP | `LIVEKIT_SIP_OUTBOUND_TRUNK_ID` (empty = browser-only), `LIVEKIT_SIP_CALLER_NUMBER` (`+19897474190`) |
| CRM core | `MONGODB_URI` (**required**), `BETTER_AUTH_SECRET` (required), `BETTER_AUTH_URL` (`http://localhost:3000`), `PORT` (3000), `HOSTNAME` (`0.0.0.0`), `NODE_ENV` |
| Agent↔CRM | `CRM_AGENT_API_KEY` (required for agent writes), `CRM_API_BASE` (`http://localhost:3000/api` locally) |
| SMTP | `SMTP_HOST` (`smtp.gmail.com`), `SMTP_PORT` (`465`), `SMTP_SECURE` (`true`; also auto-true on port 465), `SMTP_USER`, `SMTP_PASS` (app password; whitespace stripped), `SMTP_FROM` (`Recovra <recovraai@gmail.com>`) — email silently no-ops/fails-soft when user/pass are unset; `verifySmtpConnection()` exists for checks |
| LLM | `GEMINI_API_KEY` (+ alias `GOOGLE_API_KEY`), `GEMINI_MODEL` (`gemini-3.5-flash-lite`), `GEMINI_BASE_URL` (OpenAI-compatible Gemini endpoint); `GROQ_API_KEY`, `GROQ_API_KEY_BACKUP` (alias `GROQ_BACKUP_API_KEY`), `GROQ_MODEL` (`qwen/qwen3.8-27b`), `GROQ_BACKUP_MODEL` (`openai/gpt-oss-120b`); `OPENAI_API_KEY`, `OPENAI_MODEL` (`gpt-4o-mini`) |
| Speech | `DEEPGRAM_API_KEY`, `DEEPGRAM_MODEL` (`nova-3`), `DEEPGRAM_TTS_MODEL` (`aura-2-asteria-en`); `SARVAM_API_KEY` (alias `SARVAM_API`), `SARVAM_STT_MODEL` (`saaras:v3`), `SARVAM_TTS_MODEL` (`bulbul:v3`), `SARVAM_TTS_SPEAKER` (`kavya`); `CARTESIA_API_KEY`, `CARTESIA_TTS_MODEL` (alias `CARTESIA_MODEL`, `sonic-3`), `CARTESIA_TTS_VOICE` (alias `CARTESIA_VOICE`, default voice id in template) |
| MCP server | `MONGODB_URI` (required, throws if unset), `RECOVRA_USER_ID` (optional tenant scope) |

## Scripts

Top-level `./start.sh` is the dispatcher; `stop.sh`, `logs.sh`, `status.sh`,
`redeploy.sh` at the root are one-line wrappers that `exec scripts/*.sh`.
All scripts `cd` to the project root regardless of invocation directory.

| Command | What it does |
| --- | --- |
| `./start.sh` (no args) | Docker stack up; auto-creates root `.env` from the example; waits on `/api/health`; prints endpoints + `docker compose ps` |
| `./start.sh up\|start\|docker:up …args` | Same, forwarding args to `docker compose up -d` |
| `./start.sh dev` | `npm --prefix crm run dev` (banner + Next dev server) |
| `./start.sh agent` | Agent in dev mode: `uv run python agent.py dev`, else venv/system python |
| `./start.sh build` | `npm --prefix crm run build` (production-build validation) |
| `./start.sh docker:build\|build:docker` | `docker compose build` only |
| `./start.sh down\|stop\|docker:down` | `docker compose down` (via `scripts/stop.sh`) |
| `./start.sh redeploy\|reload\|restart` | Rebuild + `up -d --force-recreate`, then health-wait (`scripts/redeploy.sh`) |
| `./start.sh logs\|docker:logs` | `docker compose logs -f --tail=100` |
| `./start.sh status\|ps` | `docker compose ps` + `curl /api/health` probe |
| `./start.sh help` | Banner + usage text |
| `./stop.sh` / `./logs.sh` / `./status.sh` / `./redeploy.sh` | Root wrappers over `scripts/{stop,logs,status,redeploy}.sh`; extra args forward to compose |
| `scripts/dev.sh` | Dev server with a Bun-vs-npm notice (still runs npm) |
| `scripts/docker-up.sh` / `docker-down.sh` | Bare `docker compose up -d` (with `.env` bootstrap) / `down` |
| `npm run dev\|build\|start` (root) | Delegate to `crm/` scripts |
| `npm run agent` (root) | `uv run --directory voice_agent python agent.py dev` |
| `npm run lint` (in `crm/`) | `tsc --noEmit` typecheck |
| `npm run doctor` (in `crm/`) | `npx react-doctor@latest` |
| `npm start` (in `crm/mcp_server/`) | `node server.js` |

## Docker & deployment

`docker-compose.yml` runs exactly two services on the bridge network
`recovra-network`; both containers disable IPv6 via sysctls (the CRM also
pins IPv4-first DNS in `mongodb.ts`):

| Service | Container | Build | Ports | Depends on | Healthcheck |
| --- | --- | --- | --- | --- | --- |
| `crm` | `recovra-crm` | `crm/Dockerfile` | `3000:3000` | — | `wget --spider http://localhost:3000/api/health` (15s/5s/5 retries, 20s start) |
| `agent` | `recovra-voice-agent` | `voice_agent/Dockerfile` | — (worker, no inbound port) | `crm: service_healthy` | — |

- **CRM image** (`crm/Dockerfile`): `node:20-alpine` three-stage build
  (`deps` → `builder` runs `next build` → `runner` copies `node_modules`,
  `.next`, `public`, `next.config.mjs`), non-root `nextjs` (uid 1001),
  `PORT=3000`, `CMD npm run start`, built-in `HEALTHCHECK` on `/api/health`.
- **Agent image** (`voice_agent/Dockerfile`): `python:3.11-slim` + build
  tools/ffmpeg/ALSA, `pip install -r requirements.txt`, non-root
  `agentuser` (uid 1001), `python -m livekit.agents download-files` at build
  time, `CMD ["python", "agent.py", "start"]`. In Compose it receives
  `CRM_API_BASE=http://crm:3000/api` and all provider keys from the root
  `.env` (with the defaults listed in Configuration).
- **Restart policy:** `unless-stopped` for both.
- **Vercel:** `crm/vercel.json` (`framework: nextjs`, `buildCommand: next build`)
  covers deploying the CRM alone; the Python voice worker cannot run on
  Vercel and must be deployed separately (Compose/other host) pointing
  `CRM_API_BASE` at the public CRM URL over HTTPS.
- **Redeploy:** `./redeploy.sh` rebuilds both images, force-recreates
  containers, and waits for health. Day-2 single-service ops:
  `docker compose logs -f agent`, `docker compose up -d --build crm`, etc.

## Verification & testing

```bash
# CRM typecheck + production build
npm --prefix crm run lint          # tsc --noEmit
npm --prefix crm run build         # next build
npm --prefix crm run doctor        # optional react-doctor pass

# Voice-agent unit tests (providers/CRM mocked; never place calls; needs deps
# installed and Python >=3.10,<3.13 — run via uv from voice_agent/)
cd voice_agent && PYTHON_DOTENV_DISABLED=1 uv run python -m unittest discover -s . -p 'test_*.py'
# or with an activated venv:
# PYTHON_DOTENV_DISABLED=1 python -m unittest discover -s . -p 'test_*.py'

# Docker stack health
./status.sh                        # or: curl http://localhost:3000/api/health
docker compose ps
```

Agent test coverage (`voice_agent/test_agent.py`, stdlib `unittest`):

- `CallContextTests` — defaults/boundaries (0/100 discount), legacy field
  aliases, canonical-over-alias precedence, required-field and invalid
  metadata rejection.
- `AssistantTests` — discount cap + rounding, zero-cap, `sync_crm` request
  shape (Bearer header, no redirects), missing key never opens a client,
  unsuccessful/incomplete/HTTP-error/timeout/invalid-JSON responses all
  return `False`, failed writes are never confirmed to the borrower, and
  successful tools send the expected payloads.
- `EntrypointTests` — greeting only after answer, outbound SIP request
  shape/order/identity/timeouts, SIP failure & timeout cleanup without
  greeting, participant timeout, disconnect handling, 900s duration
  timeout, room-cleanup failures still shutting down, missing trunk /
  provider key / metadata never dialing, browser path never using SIP,
  and provider selection (e.g. Deepgram when configured).

There are **no automated tests for the CRM** beyond the TypeScript check —
API/UI changes should be exercised manually (sign-up → create account →
webhook ingest → queue → dispatch/simulate → logs). A live, authorized test
call is still required to verify carrier routing, audio, and credentials.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| `MONGODB_URI is required` at CRM/MCP startup | Set it in the file the process actually reads (root `.env` for Compose, `crm/.env.local` for `next dev`, exported env for the MCP server). The app always uses DB `collection_crm` |
| CRM container unhealthy / exits | `docker compose logs crm`; confirm `BETTER_AUTH_SECRET`, LiveKit vars, and `MONGODB_URI` in root `.env` (Compose does **not** read `crm/.env.local`); probe `curl localhost:3000/api/health` |
| Agent won’t start: “GEMINI_API_KEY, GROQ_API_KEY (or OPENAI_API_KEY) is required” | At least one LLM key is required; also at least one of Deepgram/Sarvam/Cartesia/OpenAI for STT/TTS (`agent.py` raises `ValueError` → job shutdown) |
| “LIVEKIT_SIP_OUTBOUND_TRUNK_ID is required” | You dispatched with `phone_number` but no trunk is configured — set the **LiveKit** trunk id (`ST_…`, not Twilio SID/token) or dispatch browser-only |
| Agent starts but CRM writes fail `401`/never confirm | `CRM_AGENT_API_KEY` mismatch between CRM and agent, or the CRM response lacks `{success:true, account}` — the agent intentionally doesn’t confirm unconfirmed actions. Use HTTPS for `CRM_API_BASE` off trusted local networks |
| Calls never dial / immediately end | Missing/invalid dispatch metadata blocks dialing by design (check the worker logs); browser participants must join with the expected identity within 30s |
| No browser audio | `NEXT_PUBLIC_LIVEKIT_URL`/`LIVEKIT_URL` must match the LiveKit project the agent joined; grant is mic-publish + subscribe only — allow microphone permission; token TTL is 5 minutes |
| Outbound call fails / wrong caller | Trunk credentials are the SIP credential-list user/pass (not Twilio API keys); caller number must be E.164 and owned by the trunk; trial Twilio accounts restrict destinations to verified numbers — see `voice_agent/README.md` |
| Queue row stuck `IN_PROGRESS` | `GET /api/queue` auto-heals after 30s when no active call exists; manual fixes: `POST /api/queue` `reschedule`/`cancel`/`dismiss` |
| Webhook `401 UNAUTHORIZED` / `INVALID_CREDENTIALS` | Pass the tenant key via `Authorization: Bearer`, `x-webhook-secret`, `x-api-key`, or `?key=`; regenerate it at `/webhooks` if lost. Every attempt is logged in `webhook_logs` |
| Database explorer `403` | Only `accounts, calls, queued_calls, campaigns, settings` are queryable (auth collections are blocked) and results are tenant-scoped, `limit 25` |
| Port 3000 in use | Stop the other process or change the Compose port mapping / `PORT` |
| IPv6 `ENETUNREACH` to Mongo/LiveKit | Containers disable IPv6 (sysctls) and the CRM forces IPv4-first DNS; on the host prefer IPv4-reachable endpoints |
| Post-call email not sent | SMTP needs both `SMTP_USER` and `SMTP_PASS`; failures are logged (`[PostCallEmail]`) and don’t fail the call-log request |
| `python agent.py download-files` needed? | Run it once locally (and it runs in the Docker build) so Silero VAD/plugin files exist before `dev`/`start` |

## Notes, limitations & compliance

- **Development/demo codebase**, not a compliance-certified collections
  product. Before calling real borrowers verify consent, calling hours,
  suppression/do-not-call rules, identity verification, and applicable
  collection disclosures (e.g. FDCPA/state law). The integration does not
  implement those policy checks; recording is **disabled**
  (`record=False`), and voicemail/wrong-number handling is prompt-guided
  (no carrier-level answering-machine detection).
- The **default prompt** instructs the agent to present as a live human
  representative and never disclose being an AI, and to refuse discount/
  installment discussions. Review identity-disclosure obligations in your
  jurisdiction, and change the prompt deliberately via `/agent/prompt` if
  you enable the settlement/installment tools operationally.
- Only trusted server-side callers should create dispatches; account context
  must come from dispatch metadata, never browser-controlled participant
  metadata. There are no automatic retries in the worker (queue reattempts
  are CRM-side scheduling).
- Call records flushed by the agent hard-code `sentiment: NEUTRAL`,
  `complianceScore: 98`, `miniMirandaPassed: true`; dashboard channel
  breakdowns are heuristic (note-keyword counting). Treat these metrics as
  operational signals, not audited compliance evidence.
- Tenant isolation is implemented per-route (`userId` scoping, webhook-key
  tenancy, database-explorer allow-list), but the legacy `debtors`
  collection helpers key off `account_number` alone — do a full security
  review before multi-tenant production use.
- The MCP server is read-only by design (6 query tools) but connects with
  full Mongo credentials; scope it with `RECOVRA_USER_ID` and keep
  `MONGODB_URI` least-privilege.
- Licensing: the root `package.json` files are `private`; `crm/mcp_server`
  declares `ISC`. See the respective files before redistributing.
- `voice_agent/README.md` has the authoritative SIP/trunk walkthrough and
  dispatch examples; `/api/simulate-call` is a demo heuristic, not the real
  agent.

---

*Recovra — autonomous voice agents for financial recovery.*
