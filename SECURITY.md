# Security policy

## Reporting a vulnerability

Report security issues privately. Email mohitjoe.r@gmail.com, or open a private security advisory on [mohitjoer/Recovra-AI](https://github.com/mohitjoer/Recovra-AI). Describe the impact and how to reproduce it. Do not open a public issue that includes exploit details, live credentials, or debtor data.

## Webhook secret

`POST /api/webhooks/incoming` accepts the webhook secret only in a header: `Authorization: Bearer <secret>`, `x-webhook-secret`, or `x-api-key`. Do not put the secret in a query string. The dashboard webhook URL does not include it.

## Fail closed

The CRM refuses to start when `MONGODB_URI` is missing. It also refuses to start when `BETTER_AUTH_SECRET` is missing or shorter than 32 characters. Those failures do not echo the secret. The MCP server throws before it connects when `MONGODB_URI` is missing or blank.

`CRM_AGENT_API_KEY` is a single key that can act on any account it can address. Keep it private. When the variable is empty, agent-key authentication fails.

Signup is open and email is not verified. A demo that other people can reach should not hold real borrower data.

## Credentials still in history

An Atlas password was committed in an earlier revision and remains in git history. Rotate that database user before publishing. Do not copy the old connection string into new files.
