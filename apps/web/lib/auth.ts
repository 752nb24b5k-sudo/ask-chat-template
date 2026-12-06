import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getAppUrlHost } from "./auth-url";
import { db } from "./db/client";

const githubClientId = process.env.GITHUB_CLIENT_ID?.trim() ?? "";
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET?.trim() ?? "";
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
const betterAuthSecret = process.env.BETTER_AUTH_SECRET?.trim();

const githubProviderConfigured = Boolean(
  betterAuthSecret && githubClientId && githubClientSecret,
);
const googleProviderConfigured = Boolean(
  betterAuthSecret && googleClientId && googleClientSecret,
);
const configuredBaseUrl =
  process.env.BETTER_AUTH_URL?.trim() ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
  process.env.VERCEL_URL?.trim();
const allowedHosts = [
  "localhost:3000",
  "localhost:3001",
  "127.0.0.1:3000",
  "127.0.0.1:3001",
  "*.vercel.app",
  "*.workers.dev",
  getAppUrlHost(process.env.BETTER_AUTH_URL),
  getAppUrlHost(process.env.VERCEL_PROJECT_PRODUCTION_URL),
  getAppUrlHost(process.env.VERCEL_URL),
].filter((host): host is string => Boolean(host));

export const auth = betterAuth({
  baseURL: {
    allowedHosts,
    ...(configuredBaseUrl ? { fallback: configuredBaseUrl } : {}),
    protocol: process.env.NODE_ENV === "development" ? "http" : "https",
  },
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  account: {
    encryptOAuthTokens: true,
    accountLinking: {
      enabled: true,
      trustedProviders: ["github", "google"],
      allowDifferentEmails: false,
    },
  },
  secret: betterAuthSecret ?? "okk-staging-auth-not-configured",
  advanced: {
    database: {
      generateId: () => randomUUID(),
    },
  },
  onAPIError: {
    errorURL: "/auth/error",
  },
  socialProviders: {
    ...(githubProviderConfigured
      ? {
          github: {
            clientId: githubClientId,
            clientSecret: githubClientSecret,
            scope: ["read:user", "user:email"],
          },
        }
      : {}),
    ...(googleProviderConfigured
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            scope: ["openid", "email", "profile"],
          },
        }
      : {}),
  },
  plugins: [nextCookies()],
});
