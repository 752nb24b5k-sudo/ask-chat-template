# Cloudflare-native backend migration

Status: Cloudflare Agent backend deployed to Preview. The browser chat client is implemented behind a feature flag; it is not enabled for users yet.

## Current verified staging state

- Repository: `752nb24b5k-sudo/ask-chat-template`
- Branch: `staging/cloudflare-build-audit`
- Source commit: `487f78cd06edfaf74a53453b1c07e50d79b35fe4`
- Worker: `ask-chat-template`
- Preview URL: https://staging-cloudflare-build-audit-ask-chat-template.ocodejs-auth-staging.workers.dev
- Latest unique deployment: https://844056a8-ask-chat-template.ocodejs-auth-staging.workers.dev
- Deployment: `844056a8-fb1a-4d14-ac37-89a59eda01b8` (#18)
- Successful build: `88d31576-cb65-4c99-b4f9-60a2851fe1ad`
- Root Next.js TypeScript check: passed
- Cloudflare Agent TypeScript check: passed
- `npm ci --prefix cloudflare-agent`: passed against committed lockfile
- Worker startup time: 114 ms
- Runtime bindings: `AI`, `Assistant` (SQLite Durable Object)

The Workers Builds Preview command runs `pnpm typecheck && npm run typecheck --prefix cloudflare-agent`.
A separate Next.js production build was attempted after adding the missing AI SDK React package, but the build remained at
`Creating an optimized production build ...` without further logs and was cancelled. Do not treat the Next.js production build as verified yet.

The Worker is Preview-only. The workers.dev production endpoint remains disabled and Preview URLs are enabled. No Production deployment, DNS change, existing database migration, or runtime secret was performed.\n\nThe Next.js app passed `vinext check`: 96% compatible, 11 supported features, 1 partial item (`cacheComponents`), and 0 unsupported APIs. `vinext init` has not been run because its Cloudflare setup requires explicit cache and image-optimization choices.

## Architecture implemented

- **UI:** keep the existing Next.js App Router, composer, and chat shell.
- **Agent runtime:** Cloudflare Agents SDK (`agents@0.35.0`) on a SQLite-backed Durable Object.
- **Chat protocol:** `@cloudflare/ai-chat@0.12.4` with the AI SDK React integration.
- **Inference:** Workers AI via `createAI`; initial model `@cf/zai-org/glm-4.7-flash`.
- **Storage controls:** keep at most 200 persisted messages per chat and enable up to three durable turn-recovery attempts.
- **Persistence:** Durable Object SQLite stores agent messages. Existing Neon/Drizzle chat records remain as chat-list metadata. No schema migration or data copy is performed.
- **Authentication:** the Next.js server issues a 5-minute HS256 token after resolving the existing viewer session. The Worker validates the token and enforces the exact allowed Origin. WebSocket upgrades use the short-lived token in the query string because browser WebSocket APIs cannot set an Authorization header.
- **Isolation:** each chat's Agent instance name is prefixed with a base64url-encoded user ID; the Worker rejects instance names outside that user's prefix.

## Files added or changed

- `cloudflare-agent/src/assistant.ts`: Cloudflare chat agent and Workers AI adapter.
- `cloudflare-agent/src/auth.ts`: JWT validation and per-user instance prefix.
- `cloudflare-agent/src/index.ts`: health endpoint, origin gate, WebSocket/query-token authentication, and Agent routing.
- `cloudflare-agent/wrangler.jsonc`: staging Worker name, AI binding, SQLite Durable Object.
- `cloudflare-agent/package.json` and `package-lock.json`: pinned Agent SDK, AI Chat, AI SDK React dependencies.
- `apps/web/app/api/agent-token/route.ts`: short-lived server token issuer.
- `apps/web/app/_components/cloudflare-agent-chat.tsx`: browser chat client using `useAgent` and `useAgentChat`.
- `apps/web/app/_components/agent-chat.tsx`: backend switch and Preview label; Eve remains the fallback.
- `scripts/link-agent-sdk.mjs`: links the isolated SDK dependencies into the Next.js app build.

## Cloudflare UI migration status\n\nThe existing UI is still a Next.js app under `apps/web`. Its `next.config.ts` enables `cacheComponents`, which vinext currently reports as experimental/incomplete. The app also retains Vercel-specific auth configuration. Do not enable Cloudflare chat mode until the UI has its own Cloudflare Preview deployment and the auth mode is confirmed.\n\n## Feature flag and Preview configuration

The Cloudflare client is selected only when both values are present in the Next.js Preview build:

- `NEXT_PUBLIC_CHAT_BACKEND=cloudflare`
- `NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST=staging-cloudflare-build-audit-ask-chat-template.ocodejs-auth-staging.workers.dev`

Use the exact hostname from the active Worker Preview URL.

Before enabling the flag, configure the same random `AGENT_AUTH_SECRET` (at least 32 characters) in the Next.js Preview runtime and Cloudflare Worker Preview secrets. Set `WEB_ORIGIN` on the Worker to the exact Next.js Preview origin. These runtime secrets and variables are not configured yet.

## Remaining work before enabling chat traffic

1. Decide and deploy the Next.js UI to a Cloudflare-compatible Preview host; the backend Worker Preview is separate from the UI host.
2. Configure `AGENT_AUTH_SECRET` in both Preview runtimes and `WEB_ORIGIN` on the Worker Preview.
3. Configure the two public feature-flag variables only on the UI Preview.
4. Run the Next.js production build in the chosen UI deployment pipeline.
5. Verify sign-in, WebSocket authentication, chat send/stream/resume, Durable Object persistence, CORS/origin rejection, rate limits, and iPhone UI.
6. Implement deletion propagation so deleting a chat removes its Durable Object conversation as well as its Neon chat metadata.
7. Migrate or explicitly exclude Eve integrations (Linear, Notion, Sentry), skills, sample weather tool, and sandbox execution. Cloudflare Workers' Node compatibility does not make `child_process` or `vm` sandbox execution functional.
8. Remove Eve/Vercel runtime dependencies only after feature parity and Preview acceptance.

## Known migration boundaries

- The existing browser UI still defaults to Eve. Cloudflare mode is gated and not yet enabled.
- Chat list metadata remains in the existing database; Durable Object SQLite owns the new message history.
- Deleting a chat currently removes the chat-list/database record but does not yet delete its Durable Object history. Do not enable production traffic until this is fixed.
- Worker-side rate limiting has not yet been added. The existing Next.js send action has a rate limit, but direct Worker traffic needs its own enforcement.
- The API token endpoint uses the Next.js runtime environment; Cloudflare UI hosting must expose the Preview secret through the supported runtime binding mechanism.\n- Password mode currently maps every password-authenticated visitor to the same viewer ID (`eve-chat-user`) and uses browser storage. It is suitable only for a single-user staging check, not multi-user isolation.\n- Vercel OAuth mode requires Neon, Better Auth, Upstash, and Vercel OAuth credentials. Those are not migrated to Cloudflare yet; a multi-user deployment needs a Cloudflare-compatible identity provider or an approved GitHub OAuth setup.
- Existing Eve connections, tools, and user-code sandbox are not silently carried over.

## Rollback

The existing Eve application path remains intact. Keep the Cloudflare feature flag unset to use Eve. The new Worker is isolated to Preview; no Production routing switch or DNS change is part of this migration.


## Separate Cloudflare UI Worker Preview

A separate UI Worker project is configured on the staging branch:

- Worker: `ask-chat-template-web-staging`
- Vite root: `apps/web`
- Framework runtime: vinext + Cloudflare Vite plugin v2
- Cache: none
- Data cache: none
- Image optimization: none
- Prerender: disabled
- Preview-only build command: `pnpm install --no-frozen-lockfile`
- Preview deploy command: `pnpm exec vinext-cloudflare previews deploy --preview-name staging-cloudflare-build-audit --mode staging`

The existing Agent Worker remains a separate project. The UI Worker is not yet considered deployed until its first Workers Builds Preview completes successfully and its generated URL is verified. The Cloudflare build project's Production commands are intentionally no-op; no Production deploy is authorized.

The UI Worker declares `AGENT_AUTH_SECRET` as a runtime secret binding. Do not enable the chat feature flag until the same secret is configured on both Preview Workers and the exact UI Preview origin is configured as `WEB_ORIGIN` on the Agent Worker.

Preview build trigger is configured to watch the staging branch; its Preview-only command is separate from the Agent Worker build configuration.
