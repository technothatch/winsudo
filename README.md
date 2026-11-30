# winsudo

**sudo for Windows** — run PowerShell scripts elevated through a scheduled task, without showing a UAC prompt.

When an AI agent or CLI tool on Windows needs to run something with elevated rights (service management, registry edits, system state), the usual `Start-Process -Verb RunAs` / shell `runas` path pops the UAC prompt. `winsudo` registers a scheduled task at `/RL HIGHEST` and fires it, so elevation happens silently in the background.

## Install

```bash
npm install -g @technothatch/winsudo
```

## MCP tools

- `run_elevated` — run a PowerShell script elevated via task, returns final exit code.

## CLI

```bash
winsudo run '<powershell script>'
```

## Development

```bash
npm install
npm run build
npm test
npm run test:e2e
```

## License

MIT
