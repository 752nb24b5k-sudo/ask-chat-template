import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon, ShieldCheckIcon } from "lucide-react";
import { SignInButton } from "@/components/auth/sign-in-button";

export const metadata = {
  title: "Sign in to OKK",
  description: "Access your OKK developer workspace with GitHub.",
};

function GitHubMark() {
  return (
    <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.2 3.3 1.56.1-.72.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.02.75 2.06v3.04c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
    </svg>
  );
}

export default function AuthPage() {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-[#08090c] px-5 py-12 text-[#e8eaef]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 42rem 27rem at 50% 42%, rgba(77,141,255,.13), transparent 68%), radial-gradient(ellipse 30rem 22rem at 54% 58%, rgba(155,123,255,.09), transparent 72%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[.12]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, black, transparent 76%)",
        }}
      />

      <section className="w-full max-w-[440px]">
        <div className="mb-7 flex justify-center">
          <Link href="/" aria-label="OKK home" className="inline-flex items-center transition-opacity hover:opacity-80">
            <Image
              alt="OKK Developer Platform"
              className="h-auto w-[164px]"
              height={88}
              priority
              src="/okk-logo.svg"
              unoptimized
              width={360}
            />
          </Link>
        </div>

        <div className="border border-white/[.11] bg-[#0c0e13]/95 px-6 py-8 shadow-[0_24px_100px_rgba(0,0,0,.42)] sm:px-10 sm:py-10">
          <div className="mb-8 text-center">
            <div className="mb-3 font-mono text-[10px] font-medium uppercase tracking-[.28em] text-[#7ea8ff]">
              Developer workspace
            </div>
            <h1 className="text-[27px] font-semibold tracking-[-.045em] text-[#f5f7fb] sm:text-[30px]">
              Build. Ship. Create.
            </h1>
            <p className="mx-auto mt-3 max-w-[290px] text-[13px] leading-6 text-[#8d95a5]">
              Sign in to continue to your OKK workspace.
            </p>
          </div>

          <SignInButton
            callbackPath="/"
            className="h-[50px] w-full justify-center gap-3 border border-white/10 bg-[#f4f6fb] text-[13px] font-semibold text-[#10131a] shadow-[0_4px_20px_rgba(0,0,0,.2)] transition hover:bg-white"
          >
            <GitHubMark />
            Continue with GitHub
          </SignInButton>

          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[#747d8d]">
            <ShieldCheckIcon className="size-3.5 text-[#6f9cff]" />
            Secure authentication powered by GitHub
          </div>

          <div className="mt-8 border-t border-white/[.08] pt-5 text-center">
            <p className="text-[11px] leading-5 text-[#687181]">
              By continuing, you agree to OKK&apos;s{" "}
              <Link className="text-[#aab6ca] underline decoration-white/20 underline-offset-4 hover:text-white" href="/terms">
                Terms
              </Link>{" "}
              and{" "}
              <Link className="text-[#aab6ca] underline decoration-white/20 underline-offset-4 hover:text-white" href="/privacy">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center">
          <Link href="/" className="inline-flex items-center gap-1 text-[11px] text-[#697384] transition hover:text-[#c7d0df]">
            Back to OKK <ArrowUpRightIcon className="size-3" />
          </Link>
        </div>
      </section>
    </main>
  );
}
