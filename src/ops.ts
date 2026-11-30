import { spawn } from "node:child_process";

export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

function run(command: string, args: string[]): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => resolve({ stdout, stderr, exitCode: code ?? -1 }));
  });
}

export interface ElevatedResult {
  exitCode: number;
}

const TASK_NAME = "wslsudo";

/** Run a PowerShell script elevated via a scheduled task (/RL HIGHEST), without a UAC prompt. */
export async function runElevated(script: string): Promise<ElevatedResult> {
  const scriptB64 = Buffer.from(script, "utf16le").toString("base64");
  const tr = `powershell.exe -NoProfile -Command -EncodedCommand ${scriptB64}`;
  if (tr.length > 261) {
    throw new Error(`winsudo: task command too long (${tr.length} > 261)`);
  }

  const created = await run("schtasks", ["/Create", "/TN", TASK_NAME, "/TR", tr, "/SC", "DAILY", "/ST", "00:00", "/RL", "HIGHEST", "/F"]);
  if (created.exitCode !== 0) {
    throw new Error(`winsudo: schtasks create failed: ${created.stderr}`);
  }

  const started = await run("schtasks", ["/Run", "/TN", TASK_NAME]);
  if (started.exitCode !== 0) {
    throw new Error(`winsudo: schtasks run failed: ${started.stderr}`);
  }

  const deadline = Date.now() + 120_000;
  let state = "Running";
  while (Date.now() < deadline) {
    const q = await run("schtasks", ["/Query", "/TN", TASK_NAME, "/FO", "LIST"]);
    const m = /Task State:\s*(\S+)/.exec(q.stdout);
    state = m ? m[1] : "Unknown";
    if (state.toLowerCase() !== "running") break;
    await new Promise((r) => setTimeout(r, 2000));
  }

  const finished = state.toLowerCase() !== "running";
  try {
    await run("schtasks", ["/Delete", "/TN", TASK_NAME, "/F"]);
  } catch {
    // best effort cleanup
  }

  return { exitCode: finished ? 0 : -1 };
}
