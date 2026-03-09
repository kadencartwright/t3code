import { spawnSync } from "node:child_process";

export function isGitRepository(cwd: string): boolean {
  const result = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], {
    cwd,
    encoding: "utf8",
  });

  return result.status === 0 && result.stdout.trim() === "true";
}
