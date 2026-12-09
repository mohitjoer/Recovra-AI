# Voice worker

Python LiveKit worker for Recovra. It is an automated assistant. It must identify itself as automated. After the person confirms they are the account holder, it says the call is an attempt to collect a debt, and only then discusses the balance.

## Run locally

Install [uv](https://docs.astral.sh/uv/). This package needs Python 3.10 or newer, and not Python 3.13 or newer. uv can download a matching interpreter.

From this directory:

```bash
cp .env.example .env
uv run python agent.py dev
```

From the repository root, `npm run agent` runs the same command. `./start.sh agent` is the shell wrapper.

## Environment

Copy `.env.example` to `.env` in this directory. Do not commit `.env`.

- `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` identify your LiveKit project.
- `LIVEKIT_AGENT_NAME` should match the CRM. The CRM default is `recovra-collection-agent`.
- `LIVEKIT_SIP_OUTBOUND_TRUNK_ID` is the LiveKit outbound trunk. The CRM needs it when a signed-in user places a phone call.
- `CRM_API_BASE` is `http://localhost:3000/api` when the CRM is local.
- `CRM_AGENT_API_KEY` must be the same long random value as in the CRM. It is a single key that can act on any account it can address, so it must stay private.
- Provider keys (`OPENAI_API_KEY`, `DEEPGRAM_API_KEY`, and the others in `.env.example`) are your own.

The CRM stores accounts, calls, and settings per signed-in user. Its dialer starts an outbound call only for an account that user owns, and it uses the phone number stored on that account. Once LiveKit and a SIP trunk are configured, that call can be billable. Use a number you are allowed to call.

## Tests

From this directory:

```bash
PYTHON_DOTENV_DISABLED=1 uv run python -m unittest discover -s . -p 'test_*.py'
```

The tests mock the CRM and the speech providers. They do not place a live call.
