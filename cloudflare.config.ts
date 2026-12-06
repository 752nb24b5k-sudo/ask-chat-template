import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "5228a2ae7cca745398490853c43eff13",
  worker: defineWorker({
    name: "ask-chat-template-web-staging",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-06",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      AGENT_AUTH_SECRET: bindings.secret("AGENT_AUTH_SECRET"),
    },
  }),
});
