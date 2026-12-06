import { AlertCircleIcon, ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

const SETUP_DOCS_URL =
  "https://github.com/752nb24b5k-sudo/ask-chat-template#setup";
const GITHUB_OAUTH_DOCS_URL = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps";

export default function AuthErrorPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-black px-4 py-10 font-mono text-white">
      <Suspense fallback={<AuthErrorCard message={getAuthErrorMessage()} />}>
        <AuthErrorContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AuthErrorContent({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const error = getParam(params.error);
  const description = getParam(params.error_description);
  return <AuthErrorCard error={error} message={getAuthErrorMessage(error, description)} />;
}

function AuthErrorCard({
  error,
  message,
}: {
  readonly error?: string;
  readonly message: ReturnType<typeof getAuthErrorMessage>;
}) {
  return (
    <section className="w-full max-w-xl border border-[#262626] bg-black p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <AlertCircleIcon className="mt-1 size-5 shrink-0 text-red-400" />
        <div className="min-w-0 space-y-3">
          <p className="text-xs uppercase tracking-[.2em] text-white/45">OKK authentication</p>
          <h1 className="text-xl font-semibold">{message.title}</h1>
          <p className="text-sm leading-7 text-white/60">{message.body}</p>
          {error ? <p className="border border-[#262626] px-3 py-2 text-xs text-white/50">{error}</p> : null}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild className="rounded-none" variant="outline">
          <Link href="/auth"><ArrowLeftIcon className="size-4" />Back to sign in</Link>
        </Button>
        <Button asChild className="rounded-none" variant="outline">
          <a href={error === "auth_env_missing" ? GITHUB_OAUTH_DOCS_URL : SETUP_DOCS_URL} rel="noreferrer" target="_blank">
            Setup guide <ExternalLinkIcon className="size-4" />
          </a>
        </Button>
      </div>
    </section>
  );
}

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getAuthErrorMessage(error?: string, description?: string) {
  if (error === "database_not_configured") {
    return {
      title: "Preview database is not configured",
      body: "The staging Worker needs its approved DATABASE_URL environment variable before GitHub sign-in can create a session. No database migration has been run.",
    };
  }
  if (error === "database_migrations_missing") {
    return {
      title: "Database schema is not ready",
      body: "The staging database is missing one or more Better Auth tables. Review the staging database configuration before applying any migration.",
    };
  }
  if (error === "auth_env_missing") {
    return {
      title: "GitHub OAuth is not configured",
      body: "Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET for this Preview, together with BETTER_AUTH_SECRET. Keep these values in Cloudflare secrets; never paste them into chat.",
    };
  }
  if (description?.toLowerCase().includes("callback")) {
    return {
      title: "GitHub callback URL was rejected",
      body: "The GitHub OAuth App must allow the exact callback URL for this Preview: /api/auth/callback/github.",
    };
  }
  return {
    title: "GitHub sign-in could not finish",
    body: "Check the Preview OAuth credentials, callback URL, database connection and schema. The underlying provider response is intentionally not exposed here.",
  };
}
