# Recovra

Recovra is a collections workspace. The CRM is a Next.js app in `crm/`. A Python LiveKit worker in `voice_agent/` handles calls as an automated assistant. A small MongoDB MCP server in `crm/mcp_server/` can query one user's accounts and calls.

Accounts, calls, and settings are stored per signed-in user. The voice worker must identify itself as automated, and it must say the call is an attempt to collect a debt before it discusses a balance.

## Local CRM

You need Node.js 20 or newer, npm, and a MongoDB instance you control.

```bash
cd crm
cp .env.local.example .env.local
npm ci
npm run dev
```

The dev server listens on http://localhost:3000. From the repository root, `npm run dev` starts the same script.

Set these in `crm/.env.local` before the first start. Do not commit that file.

- `MONGODB_URI` is your own connection string. The app uses the database name `collection_crm`. The process throws and refuses to start when this variable is missing.
- `BETTER_AUTH_SECRET` must be at least 32 characters. The process throws at startup when it is missing or shorter. Generate it locally, for example with `openssl rand -base64 32`.
- `BETTER_AUTH_URL` is `http://localhost:3000` for a local demo.
- `CRM_AGENT_API_KEY` is a long random secret shared with the voice worker. It is a single key that can act on any account it can address, so it must stay private. Leave it unset if you are not running the voice worker. Agent-key requests are rejected when it is empty.

LiveKit and SMTP values are listed in `crm/.env.local.example` and the root `.env.example`. Fill those in only when you place calls or send mail, and use your own keys.

Signup is open and email is not verified, so a local demo account can be created at http://localhost:3000/auth/sign-up. Do not load real borrower data into a demo that other people can reach.

## Local voice worker

The worker is installed and run with [uv](https://docs.astral.sh/uv/). `voice_agent/pyproject.toml` requires Python 3.10 or newer, and not Python 3.13 or newer. uv can fetch an interpreter in that range.

```bash
cd voice_agent
cp .env.example .env
uv run python agent.py dev
```

From the repository root, `npm run agent` runs that same command. `./start.sh dev` starts the CRM, and `./start.sh agent` starts the worker.

Set `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` for your LiveKit project. Point `CRM_API_BASE` at `http://localhost:3000/api` when the CRM is local. Set `CRM_AGENT_API_KEY` to the same private value as the CRM. Speech-provider names are in `voice_agent/.env.example`.

The CRM dialer places an outbound call only for an account owned by the signed-in user, using the phone number stored on that account. A LiveKit SIP trunk can make that call billable. Details are in `voice_agent/README.md`.

## MCP server

The server under `crm/mcp_server/` is optional. Setup is in `crm/mcp_server/README.md`. It throws before connecting when `MONGODB_URI` is missing or blank, and it queries only the user id in `RECOVRA_USER_ID`.

## Before publication

An Atlas password used to be committed. It is still in git history and must be rotated before this repository is published. This tree does not reprint that password. History has not been rewritten.

This repository does not include a license file yet.
