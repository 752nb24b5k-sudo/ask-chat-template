import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  buildCommand: "pnpm build:web",
  appPath: "apps/web",
  buildOutputPath: "apps/web",
  packageJsonPath: "package.json",
});
