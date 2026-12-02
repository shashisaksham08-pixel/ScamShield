# System Architecture

Samarthan is a cyber-fraud prevention and incident-response
prototype built around the Model Context Protocol.

## Architecture

```mermaid
flowchart TD
    U[User] --> F[React PWA]
    F --> A[Express REST API]
    A --> M[MCP Client]
    M --> S[MCP Server]
    S --> R[Rule-Based Risk Engine]
    S --> G[Gemini AI]
    S --> J[Simple Jev Classifier]
    S --> D[SQLite Database]
    S --> T[Telegram Integration]
    A --> O[Observability Middleware]
    O --> P[Samarthan Pulse]
```

## Data Flow

1. The user submits suspicious content.
2. The frontend sends a structured REST request.
3. Express forwards the request to an MCP tool.
4. Input validation and security checks are performed.
5. Relevant risk engines evaluate the input.
6. Structured results return to the frontend.
7. The interface presents risk indicators and recommendations.

The browser communicates with Express rather than directly
accessing the MCP STDIO transport.

Telegram notifications are disabled in the cloud demo.

## Source Modules

- [Frontend](../frontend/)
- [API Server](../api-server/)
- [MCP Server](../mcp-server/)

[Documentation index](README.md)