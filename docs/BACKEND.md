# Backend Engineering

## Technology Stack

- Node.js
- TypeScript
- Express
- MCP SDK
- Zod

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Backend and MCP connectivity |
| GET | /api/tools | Discover registered MCP tools |
| POST | /api/tools/:name | Invoke an MCP tool |
| GET | /metrics | Runtime observability metrics |
| GET | /dashboard | Samarthan Pulse interface |

## MCP Communication

The API server launches the MCP server as a subprocess
and communicates through STDIO using the MCP client SDK.

Tool discovery and invocation are handled by the backend.

## Request Handling

The API validates tool names and argument structure,
invokes the selected tool and returns structured results.

Cloud mode includes HTTP Basic authentication and
rate limiting on the tools API.

## Source Files

- [Express Server](../api-server/src/index.ts)
- [MCP Client](../api-server/src/mcp-client.ts)
- [Observability](../api-server/src/observability.ts)

[Documentation index](README.md)