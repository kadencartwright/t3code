import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { afterEach, assert, describe, it } from "vitest";

import { isGitRepository } from "./isRepo.ts";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runGit(cwd: string, args: string[]): void {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || `git ${args.join(" ")} failed`);
  }
}

function createCommittedRepository(cwd: string): void {
  runGit(cwd, ["init"]);
  fs.writeFileSync(path.join(cwd, "README.md"), "test\n", "utf8");
  runGit(cwd, ["add", "README.md"]);
  runGit(cwd, [
    "-c",
    "user.name=T3 Test",
    "-c",
    "user.email=t3@example.com",
    "commit",
    "-m",
    "Initial commit",
  ]);
}

describe("isGitRepository", () => {
  afterEach(() => {
    for (const dir of tempDirs.splice(0, tempDirs.length)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("returns true for a repository root", () => {
    const cwd = makeTempDir("t3code-is-repo-root-");
    createCommittedRepository(cwd);

    assert.isTrue(isGitRepository(cwd));
  });

  it("returns true for a nested directory inside a repository", () => {
    const cwd = makeTempDir("t3code-is-repo-nested-");
    createCommittedRepository(cwd);
    const nestedDir = path.join(cwd, "apps", "server");
    fs.mkdirSync(nestedDir, { recursive: true });

    assert.isTrue(isGitRepository(nestedDir));
  });

  it("returns true for a linked worktree root and nested directory", () => {
    const repoDir = makeTempDir("t3code-is-repo-worktree-main-");
    createCommittedRepository(repoDir);
    const worktreeDir = makeTempDir("t3code-is-repo-worktree-linked-");
    fs.rmSync(worktreeDir, { recursive: true, force: true });
    runGit(repoDir, ["worktree", "add", "-b", "feature/test-worktree", worktreeDir]);

    const nestedDir = path.join(worktreeDir, "src");
    fs.mkdirSync(nestedDir, { recursive: true });

    assert.isTrue(isGitRepository(worktreeDir));
    assert.isTrue(isGitRepository(nestedDir));
  });

  it("returns false outside a repository", () => {
    const cwd = makeTempDir("t3code-is-repo-none-");

    assert.isFalse(isGitRepository(cwd));
  });
});
