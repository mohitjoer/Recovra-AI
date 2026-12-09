# Recovra CRM MCP Server

Optional Model Context Protocol server for one tenant of the Recovra CRM. It can read that user's accounts, aging balances, and call records from the `collection_crm` database. You do not need it to run the CRM or the voice worker.

---

## Registered MCP Tools

| Tool Name | Purpose | Parameters |
| :--- | :--- | :--- |
| `get_dashboard_summary` | Fetch overall portfolio health, total accounts, total balance, total overdue (&ge;30 DPD), total pre-due (<30 DPD), promises-to-pay (PTP), total calls made, recovery rate, compliance score, and 30-day interaction trends. | `days` (optional, default 30) |
| `get_customers` | Search and query customer/client accounts with filters for status, aging buckets, or minimum days past due. | `query`, `status`, `bucket`, `minDaysPastDue`, `limit` |
| `get_customer_detail` | Deep-dive lookup for a specific debtor by account ID, name, or phone. Returns profile, notes, promise-to-pay status, and full voice call logs with verbatim transcripts. | `identifier` (required) |
| `get_delinquency_and_aging` | Comprehensive breakdown of overdue balances vs pre-due balances across all delinquency aging buckets (Current, 30 DPD, 60 DPD, 90 DPD, 120+ DPD). | None |
| `get_calls_and_telemetry` | Query voice call records, total calls made, call durations, dispositions (e.g. `CALL_BACK`, `PROMISE_TO_PAY`), compliance scores, and speech transcripts. | `accountId`, `disposition`, `status`, `limit`, `includeTranscripts` |
| `get_recovery_queue` | Inspect the automated retry queue for calls that went to voicemail, were unanswered, or requested callbacks. Shows retry attempt counts and intervals. | `status` |

---

## Configuration

The process needs two environment variables. It also loads `crm/.env.local` and then the current working directory's `.env` when those files exist.

- `MONGODB_URI` — connection string for the CRM database. The process throws before it connects when this variable is missing or blank.
- `RECOVRA_USER_ID` — tenant user id. Every tool returns an error and does not query when this variable is missing or blank. The tenant id always comes from this variable. Search text is matched as a literal string.

### MCP client

Point the client at `crm/mcp_server/server.js` and supply both variables in the server environment. Use your own connection string. Do not commit it.

```json
{
  "mcpServers": {
    "recovra-crm": {
      "command": "node",
      "args": ["crm/mcp_server/server.js"],
      "env": {
        "NODE_ENV": "production",
        "MONGODB_URI": "<mongodb-connection-string>",
        "RECOVRA_USER_ID": "<tenant-user-id>"
      }
    }
  }
}
```

### Manual CLI

From the repository root:

```bash
MONGODB_URI="<mongodb-connection-string>" RECOVRA_USER_ID="<tenant-user-id>" node crm/mcp_server/server.js
```
