import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  buildCommand: "pnpm --dir ../.. build:web",
  appPath: ".",
  buildOutputPath: ".",
  packageJsonPath: "../../package.json",
});
