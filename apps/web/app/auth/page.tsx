import Image from "next/image";
import Link from "next/link";
import { SignInButton } from "@/components/auth/sign-in-button";

export const metadata = {
  title: "Log in to OKK",
  description: "Access your OKK developer workspace with GitHub.",
};

export default function AuthPage() {
  return (
    <main className="min-h-svh bg-black px-5 pb-16 pt-8 font-mono text-white sm:px-10">
      <div className="mx-auto w-full max-w-[760px]">
        <Link href="/" className="inline-flex items-center gap-2 text-[13px] tracking-wide text-white/55 transition hover:text-white">
          <span aria-hidden="true">‹</span>
          Home
        </Link>

        <section className="mx-auto flex w-full flex-col items-center pt-16 text-center sm:pt-20">
          <div className="flex size-[116px] items-center justify-center border border-[#262626]">
            <Image src="/okk-mark.svg" alt="OKK mark" width={58} height={58} priority />
          </div>
          <p className="mt-5 text-[18px] tracking-[.04em]">OKK</p>

          <h1 className="mt-16 text-[28px] font-semibold tracking-[-.035em] sm:text-[34px]">
            Log in to OKK
          </h1>
          <p className="mt-5 text-[14px] text-white/55 sm:text-[16px]">
            Don’t have an account?{" "}
            <button
              className="font-semibold text-white underline underline-offset-4"
              onClick={() => document.getElementById("okk-github-signin")?.querySelector("button")?.click()}
              type="button"
            >
              Sign up
            </button>.
          </p>

          <div className="mt-14 w-full">
            <div id="okk-github-signin">
              <SignInButton
                callbackPath="/"
                className="h-[78px] w-full justify-center gap-5 rounded-none border border-[#262626] bg-transparent font-mono text-[18px] font-medium text-white shadow-none hover:bg-white/[.06] sm:text-[20px]"
                variant="outline"
              >
                <svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.5-1.28-1.24-1.62-1.24-1.62-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.2 3.3 1.56.1-.72.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.02.75 2.06v3.04c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
                </svg>
                Log in with GitHub
              </SignInButton>
            </div>
          </div>

          <p className="mt-14 px-2 text-center text-[12px] leading-7 text-white/55 sm:text-[14px]">
            By signing in, you agree to our Terms and Privacy Policy.
          </p>
        </section>
      </div>
    </main>
  );
}
