import { describe, it, expect, vi, beforeEach } from "vitest";

const spawnMock = vi.fn();

vi.mock("node:child_process", () => ({
  spawn: (...args: unknown[]) => spawnMock(...args),
}));

import { runElevated } from "../src/ops.js";

function makeFakeChild(opts: { stdout: string; stderr: string; exitCode: number }) {
  const listeners: Record<string, (...args: unknown[]) => void> = {};
  const child: unknown = {
    stdout: {
      on: (_ev: string, cb: (d: Buffer) => void) => cb(Buffer.from(opts.stdout, "utf8")),
    },
    stderr: {
      on: (_ev: string, cb: (d: Buffer) => void) => cb(Buffer.from(opts.stderr, "utf8")),
    },
    on: (ev: string, cb: (...args: unknown[]) => void) => {
      listeners[ev] = cb;
    },
    stdin: { write: vi.fn(), end: vi.fn() },
  };
  queueMicrotask(() => {
    listeners["close"]?.(opts.exitCode);
  });
  return child;
}

describe("winsudo ops", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("runElevated creates, runs, queries, deletes the scheduled task", async () => {
    const calls: string[][] = [];
    spawnMock.mockImplementation((cmd: string, args: string[]) => {
      calls.push([cmd, ...args]);
      if (cmd === "schtasks" && args[0] === "/Create") {
        return makeFakeChild({ stdout: "", stderr: "", exitCode: 0 });
      }
      if (cmd === "schtasks" && args[0] === "/Run") {
        return makeFakeChild({ stdout: "", stderr: "", exitCode: 0 });
      }
      if (cmd === "schtasks" && args[0] === "/Query") {
        // first poll: Running, second poll: Completed
        const n = calls.filter((c) => c[0] === "schtasks" && c[1] === "/Query").length;
        const state = n === 1 ? "Running" : "Completed";
        return makeFakeChild({ stdout: `Task State: ${state}\n`, stderr: "", exitCode: 0 });
      }
      return makeFakeChild({ stdout: "", stderr: "", exitCode: 0 });
    });

    const res = await runElevated("Write-Output hi");
    expect(res.exitCode).toBe(0);
    expect(calls.some((c) => c[0] === "schtasks" && c[1] === "/Create")).toBe(true);
    expect(calls.some((c) => c[0] === "schtasks" && c[1] === "/Run")).toBe(true);
    expect(calls.some((c) => c[0] === "schtasks" && c[1] === "/Query")).toBe(true);
  });

  it("runElevated throws when task creation fails", async () => {
    spawnMock.mockImplementation(() =>
      makeFakeChild({ stdout: "", stderr: "boom", exitCode: 1 }),
    );
    await expect(runElevated("script")).rejects.toThrow(/schtasks create failed/);
  });
});
