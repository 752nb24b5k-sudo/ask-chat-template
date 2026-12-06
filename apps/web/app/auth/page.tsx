import Image from "next/image";
import Link from "next/link";
import { ArrowLeftIcon, LockKeyholeIcon, MailIcon } from "lucide-react";
import { SignInButton } from "@/components/auth/sign-in-button";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Sign in | OKK",
  description: "Sign in to your OKK workspace.",
};

export default function AuthPage() {
  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-[#08090b] px-5 py-12 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage: "radial-gradient(ellipse at center, black, transparent 78%)",
        }}
      />
      <section className="relative z-10 w-full max-w-[420px] border border-white/12 bg-[#0d0f12] p-7 shadow-2xl sm:p-9">
        <Link
          className="mb-10 inline-flex items-center gap-2 text-xs text-white/55 transition hover:text-white"
          href="/"
        >
          <ArrowLeftIcon className="size-3.5" />
          Back to OKK
        </Link>

        <div className="mb-8">
          <Image
            alt="OKK Developer Platform"
            className="mb-7 h-auto w-[190px]"
            height={88}
            priority
            src="/okk-logo.svg"
            unoptimized
            width={360}
          />
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.24em] text-white/40">
            OKK / ACCOUNT
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm leading-6 text-white/55">
            Sign in to continue to your OKK workspace.
          </p>
        </div>

        <div className="space-y-3">
          <SignInButton
            callbackPath="/"
            className="h-12 w-full justify-center border-white/20 bg-white text-sm font-medium text-black hover:bg-white/90"
          >
            Continue with GitHub
          </SignInButton>

          <Button
            className="h-12 w-full justify-center gap-2 border-white/10 bg-transparent text-sm text-white/55"
            disabled
            variant="outline"
          >
            <MailIcon className="size-4" />
            Google sign-in · coming soon
          </Button>

          <Button
            className="h-12 w-full justify-center gap-2 border-white/10 bg-transparent text-sm text-white/55"
            disabled
            variant="outline"
          >
            <LockKeyholeIcon className="size-4" />
            Email and password · coming soon
          </Button>
        </div>

        <p className="mt-7 border-t border-white/10 pt-5 text-center text-[11px] leading-5 text-white/35">
          By continuing, you agree to use OKK in accordance with its terms and privacy policy.
        </p>
      </section>
    </main>
  );
}
