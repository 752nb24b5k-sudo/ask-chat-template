import { lstat, mkdir, readlink, rm, symlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rootModules = path.join(root, "node_modules");
const agentModules = path.join(root, "cloudflare-agent", "node_modules");

for (const packagePath of ["agents", "@cloudflare/ai-chat"]) {
  const linkPath = path.join(rootModules, packagePath);
  const targetPath = path.join(agentModules, packagePath);
  await mkdir(path.dirname(linkPath), { recursive: true });

  try {
    const stat = await lstat(linkPath);
    if (stat.isSymbolicLink()) {
      const currentTarget = path.resolve(path.dirname(linkPath), await readlink(linkPath));
      if (currentTarget === targetPath) continue;
    }
    await rm(linkPath, { recursive: true, force: true });
  } catch {
    // The package link does not exist yet.
  }

  await symlink(path.relative(path.dirname(linkPath), targetPath), linkPath, "junction");
}

process.stdout.write("Linked Cloudflare Agents SDK packages into the app dependency graph.\n");
