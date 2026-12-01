import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(
  fileURLToPath(import.meta.url)
);

const mcpDirectory = path.resolve(
  currentDir,
  "../../mcp-server"
);

const client = new Client({
  name: "scamshield-api-client",
  version: "1.0.0",
});

let connection: Promise<void> | undefined;

export async function connectMCP() {
  if (!connection) {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [
        "--import",
        "tsx",
        "src/index.ts",
      ],
      cwd: mcpDirectory,
      stderr: "inherit",
      env: Object.fromEntries(
        Object.entries({
          GEMINI_API_KEY: process.env.GEMINI_API_KEY,
          DATABASE_DIR: process.env.DATABASE_DIR,
          TELEGRAM_ALERTS_ENABLED: process.env.CLOUD_MODE === "true"
            ? "false"
            : process.env.TELEGRAM_ALERTS_ENABLED,
          TELEGRAM_BOT_TOKEN: process.env.CLOUD_MODE === "true"
            ? undefined
            : process.env.TELEGRAM_BOT_TOKEN,
          TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
        }).filter(
          (entry): entry is [string, string] =>
            typeof entry[1] === "string"
        )
      ),
    });

    connection = client.connect(transport).catch((error) => {
      connection = undefined;
      throw error;
    });
  }

  await connection;
  return client;
}

export async function listTools() {
  const mcp = await connectMCP();
  const response = await mcp.listTools();
  return response.tools;
}

export async function callTool(
  name: string,
  args: Record<string, unknown>
) {
  const mcp = await connectMCP();

  return await mcp.callTool({
    name,
    arguments: args,
  });
}

export async function disconnectMCP() {
  await client.close();
  connection = undefined;
}