import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { runElevated } from "./ops.js";

export function registerElevationTools(server: McpServer): void {
  server.tool(
    "run_elevated",
    "Run a PowerShell script elevated via a scheduled task, without showing a UAC prompt. Requires an elevated-capable task registration.",
    { script: z.string() },
    async ({ script }) => {
      const { exitCode } = await runElevated(script);
      return { content: [{ type: "text", text: `winsudo: elevated run finished, exitCode=${exitCode}` }] };
    },
  );
}
