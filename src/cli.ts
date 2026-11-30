import { runElevated } from "./ops.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === "run") {
    const script = args.slice(1).join(" ");
    const { exitCode } = await runElevated(script);
    process.stdout.write(`winsudo: elevated run finished, exitCode=${exitCode}\n`);
  } else {
    console.error("usage: winsudo run <powershell-script>");
    process.exit(2);
  }
}

main().catch((err) => {
  console.error("winsudo:", err);
  process.exit(1);
});
