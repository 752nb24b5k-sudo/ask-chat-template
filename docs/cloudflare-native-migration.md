# Cloudflare-native backend migration

Status: staging scaffold — not deployed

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
- `cloudflare-agent/src/auth.ts`: short-lived bearer-token validation.
- `cloudflare-agent/src/index.ts`: health endpoint, origin gate, auth gate, and agent routing.
- `cloudflare-agent/wrangler.jsonc`: staging Worker name, AI binding, SQLite Durable Object.
- `apps/web/app/api/agent-token/route.ts`: server-side token issuer for an authenticated viewer.

## Required before Preview deployment

1. Generate and synchronize a random `AGENT_AUTH_SECRET` (at least 32 characters) in the
   Next.js Preview environment and the new Worker Preview secret store. Do not reuse a password.
2. Set the exact Next.js Preview origin as `WEB_ORIGIN` on the Worker.
3. Install dependencies in `cloudflare-agent/` and generate/commit its npm lockfile.
4. Run typecheck and Wrangler dry-run; resolve any SDK/API type mismatch.
5. Deploy only the staging Worker to its `workers.dev` preview URL.
6. Adapt the chat client to `useAgent` / `useAgentChat` with the short-lived bearer token.
   Keep the current Eve client path behind a temporary feature flag until parity is verified.
7. Verify sign-in, chat send/stream/resume, message persistence, rate limits, CORS, and mobile UI.

## Known migration boundaries

- Existing chat persistence types import Eve client event/session types. They must be replaced by
  provider-neutral application types before the old Eve runtime can be removed.
- Existing chat UI uses `useEveAgent`, Eve events/interactions, and Eve-specific message types.
  This is a separate client migration; replacing the server package alone is not sufficient.
- Existing auth and database setup contains Vercel-specific modes and provisioning assumptions.
  Those must be migrated independently; current Neon tables and migrations are preserved.
- The current Eve connections (Linear, Notion, Sentry), skills, and sample weather tool are not
  silently carried over. Each needs an explicit Cloudflare MCP/tool adapter and integration test.
- User-code execution and sandbox features are excluded from this first chat-runtime slice.

## Rollback

The current Eve application files and deployment configuration are left in place. The new Worker
has a separate name and isolated directory. Rollback consists of disabling the new Preview route
and keeping the existing application path; no Production routing switch is part of this change.
