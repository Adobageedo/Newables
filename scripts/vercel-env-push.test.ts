import { spawnSync } from "node:child_process";
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = join(__dirname, "vercel-env-push.sh");
let dir: string;

/**
 * Runs the script in a temporary linked project, with a fake `vercel` CLI on
 * the PATH that records its arguments and stdin instead of calling Vercel.
 */
function run(env: string, args: string[] = [], options = { linked: true }) {
  dir = mkdtempSync(join(tmpdir(), "env-push-"));
  const bin = join(dir, "bin");
  mkdirSync(bin);
  writeFileSync(
    join(bin, "vercel"),
    `#!/usr/bin/env bash\nprintf '%s|%s\\n' "$*" "$(cat)" >> "${dir}/calls.log"\n`,
  );
  chmodSync(join(bin, "vercel"), 0o755);
  if (options.linked) {
    mkdirSync(join(dir, ".vercel"));
    writeFileSync(join(dir, ".vercel", "project.json"), "{}");
  }
  writeFileSync(join(dir, ".env.local"), env);
  const result = spawnSync("bash", [SCRIPT, ...args], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  let calls: string[] = [];
  try {
    calls = readFileSync(join(dir, "calls.log"), "utf8").trim().split("\n");
  } catch {}
  return { ...result, calls };
}

afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("vercel-env-push.sh", () => {
  it("pushes each variable to production and preview, value on stdin", () => {
    const { status, calls, stdout } = run(
      'ANTHROPIC_API_KEY="sk-secret"\nNEXT_PUBLIC_SUPABASE_URL=https://x.supabase.co\n',
    );
    expect(status).toBe(0);
    expect(calls).toEqual([
      "env add ANTHROPIC_API_KEY production --force --yes --sensitive|sk-secret",
      "env add ANTHROPIC_API_KEY preview --force --yes --sensitive|sk-secret",
      "env add NEXT_PUBLIC_SUPABASE_URL production --force --yes|https://x.supabase.co",
      "env add NEXT_PUBLIC_SUPABASE_URL preview --force --yes|https://x.supabase.co",
    ]);
    // The value never shows in the output.
    expect(stdout).not.toContain("sk-secret");
  });

  it("skips comments, blanks and empty values; reads export, quotes and CRLF", () => {
    const { status, calls, stdout } = run(
      "# comment\n\nexport A='one=two'\r\nEMPTY=\nB=3",
      [".env.local", "development"],
    );
    expect(status).toBe(0);
    expect(calls).toEqual([
      "env add A development --force --yes|one=two",
      "env add B development --force --yes|3",
    ]);
    expect(stdout).toContain("skip EMPTY (empty)");
  });

  it("refuses a malformed line before pushing it", () => {
    const { status, stderr, calls } = run("A=1\nnot a variable\n");
    expect(status).toBe(1);
    expect(stderr).toContain(".env.local:2: not NAME=value");
    expect(calls).toHaveLength(2); // A only
  });

  it("refuses an unknown target and an unlinked project", () => {
    expect(run("A=1", [".env.local", "prod"]).stderr).toContain(
      "unknown target 'prod'",
    );
    expect(run("A=1", [], { linked: false }).stderr).toContain(
      "project not linked",
    );
  });
});
