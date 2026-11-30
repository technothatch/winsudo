import { execFileSync } from "node:child_process";

// End-to-end: run an elevated script via the scheduled task and verify completion.
// Skips when the process is not running with administrator rights (task /RL HIGHEST requires them).
const adminCheck = execFileSync(
  "powershell.exe",
  [
    "-NoProfile",
    "-Command",
    "[System.Security.Principal.WindowsPrincipal][System.Security.Principal.WindowsIdentity]::GetCurrent() | " +
      "ForEach-Object { $_.IsInRole([System.Security.Principal.WindowsBuiltInRole]::Administrator) }",
  ],
  { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
).trim();

if (adminCheck !== "True") {
  console.log("E2E SKIPPED: not running with administrator rights (required for /RL HIGHEST)");
  process.exit(0);
}

const out = execFileSync(
  "node",
  ["dist/cli.js", "run", "Set-Content -Path C:\\Users\\Public\\wslsudo-marker.txt -Value ok -Force"],
  { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);
if (!out.includes("winsudo: elevated run finished")) {
  throw new Error(`unexpected output: ${out}`);
}

const marker = execFileSync(
  "powershell.exe",
  ["-NoProfile", "-Command", "Get-Content -Raw C:\\Users\\Public\\wslsudo-marker.txt"],
  { encoding: "utf8" },
).trim();
if (marker !== "ok") {
  throw new Error(`elevated marker missing: ${marker}`);
}

console.log("E2E OK: winsudo elevated scheduled-task run completed");
