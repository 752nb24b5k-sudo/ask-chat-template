"use client";

import type { ComponentProps, ReactNode } from "react";
import { useState } from "react";
import { Code2Icon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function SignInButton({
  callbackPath,
  children,
  className,
  disabled,
  onBeforeSignIn,
  variant = "default",
}: {
  readonly callbackPath?: string;
  readonly children?: ReactNode;
  readonly className?: string;
  readonly disabled?: boolean;
  readonly onBeforeSignIn?: () => void;
  readonly variant?: ComponentProps<typeof Button>["variant"];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="w-full">
      <Button
        aria-busy={pending}
        className={cn("gap-2", className)}
        disabled={disabled || pending}
        onClick={async () => {
          setPending(true);
          setError(null);

          try {
            onBeforeSignIn?.();
            const result = await authClient.signIn.social({
              provider: "github",
              callbackURL: resolveCallbackPath(callbackPath),
            });

            if (result?.error) {
              setError("GitHub sign-in is unavailable. Check the Preview OAuth configuration and try again.");
              setPending(false);
            }
          } catch {
            setError("Could not start GitHub sign-in. Check the Preview configuration and retry.");
            setPending(false);
          }
        }}
        type="button"
        variant={variant}
      >
        {pending ? <Loader2Icon className="size-3.5 animate-spin" /> : <Code2Icon className="size-4" />}
        {pending ? "Connecting..." : (children ?? "Continue with GitHub")}
      </Button>
      {error ? (
        <p className="mt-4 text-left font-mono text-xs leading-6 text-red-400" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function resolveCallbackPath(path: string | undefined) {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return "/";
  return path;
}
