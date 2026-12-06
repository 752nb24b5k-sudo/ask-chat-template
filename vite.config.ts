import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import vinext from "vinext";

const publicEnv = {
  NEXT_PUBLIC_CHAT_BACKEND: process.env.NEXT_PUBLIC_CHAT_BACKEND ?? "cloudflare",
  NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST:
    process.env.NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST ??
    "staging-cloudflare-build-audit-ask-chat-template.ocodejs-auth-staging.workers.dev",
};

export default defineConfig({
  define: {
    "process.env.NEXT_PUBLIC_CHAT_BACKEND": JSON.stringify(publicEnv.NEXT_PUBLIC_CHAT_BACKEND),
    "process.env.NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST": JSON.stringify(
      publicEnv.NEXT_PUBLIC_CLOUDFLARE_AGENT_HOST,
    ),
  },
  plugins: [
    vinext({ appDir: "apps/web" }),
    cloudflare({
      viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
    }),
  ],
});
