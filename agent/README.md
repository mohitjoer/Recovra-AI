# AI Collection Voice Agent (LiveKit Worker)

Real-time voice agent built with LiveKit Agents for empathetic, compliant debt recovery, payment negotiation, and promise-to-pay logging.

## Setup & Running

1. Create a Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and fill in your keys:
   ```bash
   cp .env.example .env
   ```

3. Start the agent worker in development / console mode:
   ```bash
   # Connects to LiveKit room dynamically when dispatched
   python agent.py dev
   ```

## Agent Capabilities
- **FDCPA Compliance & Mini-Miranda Notice**
- **Dynamic Balance & Discount Settlement Calculator**
- **Promise-to-Pay (PTP) Automated CRM Sync**
- **Installment Plan Generator**
- **Hardship & Dispute Escalation Logging**
