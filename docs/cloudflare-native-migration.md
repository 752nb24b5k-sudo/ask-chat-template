# Cloudflare-native backend migration

Status: Cloudflare Agent backend deployed to Preview; existing chat UI is still Eve-backed.

## Current verified staging state

- Repository: `752nb24b5k-sudo/ask-chat-template`
- Branch: `staging/cloudflare-build-audit`
- Latest source commit at this checkpoint: `2215602378082e1eba33db36c05ee05c8dae493b`
- Preview Worker: `ask-chat-template`
- Stable Preview URL: https://staging-cloudflare-build-audit-ask-chat-template.ocodejs-auth-staging.workers.dev
- Latest Preview deployment: `d86117a9-eed3-4b5b-b6a7-c5bbe3bbb5da`
- Latest successful build: `743b8f79-a6db-487d-83e3-8f360ce2fd7a`
- TypeScript check: passed
- Wrangler Preview deployment: passed
- Durable Object SQLite class: `Assistant`
- Worker bindings present: `AI`, `Assistant`

The Worker script's workers.dev production endpoint remains disabled; Preview URLs alone are enabled. No Production deployment, DNS change, or existing database migration was performed.

## Scope

The existing Next.js application remains the user interface. The new backend is isolated in
`cloudflare-agent/` so the current Eve-powered application can remain available while the
Cloudflare implementation is validated. No Production Worker, DNS record, existing database,
or secret is changed by this source-only migration.

## Target architecture

- **UI:** retain the existing Next.js App Router components and design.
- **Agent runtime:** Cloudflare Agents SDK (`agents`) on a SQLite-backed Durable Object.
- **Chat protocol:** `@cloudflare/ai-chat` for persisted messages and resumable streaming.
- **Inference:** Workers AI through `createAI` from `agents/models/ai-sdk`; the initial model is
  `@cf/zai-org/glm-4.7-flash`. Availability and free-tier quotas must be checked in the account.
- **Authentication:** the Next.js server issues a short-lived HS256 token only after resolving the
  existing viewer session. The Worker validates the token and enforces an exact allowed Origin.
  The shared `AGENT_AUTH_SECRET` is intentionally not configured in source.
- **Storage:** Durable Object SQLite for agent messages/state. Existing Neon/Drizzle chat history
  remains untouched during the first compatibility phase; no migration or data copy is performed.

## Files introduced

- `cloudflare-agent/src/assistant.ts`: Cloudflare chat agent and Workers AI model adapter.
- `cloudflare-agent/src/auth.ts`: short-lived bearer-token validation and per-user instance prefix.
- `cloudflare-agent/src/index.ts`: health endpoint, origin gate, auth gate, and agent routing.
- `cloudflare-agent/wrangler.jsonc`: staging Worker name, AI binding, SQLite Durable Object.
- `apps/web/app/api/agent-token/route.ts`: server-side token issuer for an authenticated viewer.

## Remaining work before enabling chat traffic

1. Generate a random `AGENT_AUTH_SECRET` (at least 32 characters) and configure the same value
   only in the Next.js Preview environment and the Agent Preview secret store. Do not reuse a password.
2. Set the exact Next.js Preview origin as `WEB_ORIGIN` on the Agent Preview Worker.
3. Commit the generated `cloudflare-agent/package-lock.json`; until then the Preview build uses
   `npm install`, not a frozen install.
4. Replace Eve-specific client state and message types with provider-neutral chat types.
5. Adapt the chat client to `useAgentChat` with the short-lived bearer token. Keep the current Eve
   client path behind a temporary feature flag until parity is verified.
6. Verify sign-in, chat send/stream/resume, message persistence, rate limits, CORS, and mobile UI.
7. Only after parity, remove Eve/Vercel runtime dependencies from the Cloudflare deployment path.

## Known migration boundaries

- Existing chat UI still uses `useEveAgent`, Eve events/interactions, and Eve-specific message types.
  The new Worker is deployed but is not yet wired to the browser chat client.
- Existing chat persistence types import Eve client event/session types. They must be replaced by
  provider-neutral application types before the old Eve runtime can be removed.
- Existing auth and database setup contains Vercel-specific modes and provisioning assumptions.
  Those must be migrated independently; current Neon tables and migrations are preserved.
- Existing Eve connections (Linear, Notion, Sentry), skills, and sample weather tool are not silently
  carried over. Each needs an explicit Cloudflare MCP/tool adapter and integration test.
- User-code execution and sandbox features are excluded from this first chat-runtime slice.

## Rollback

The current Eve application files and deployment configuration are left in place. The new Worker
uses the isolated Preview route. Rollback consists of disabling the new Preview route and keeping
the existing application path; no Production routing switch is part of this change.
