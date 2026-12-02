import {
  observabilityMiddleware,
  getMetricsHandler,
} from "./observability.js";
import { rateLimit } from "express-rate-limit";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { timingSafeEqual } from "node:crypto";
import express from "express";
import cors from "cors";
import {
  listTools,
  callTool,
  disconnectMCP,
} from "./mcp-client.js";

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
  ],
}));

const cloudMode = process.env.CLOUD_MODE === "true";
const demoPassword = process.env.DEMO_PASSWORD;
const demoUsername = process.env.DEMO_USERNAME || "samarthan";

if (cloudMode && (!demoPassword || demoPassword.length < 16)) {
  throw new Error("Cloud mode requires a strong DEMO_PASSWORD");
}

app.use((req, res, next) => {
  if (!cloudMode) {
    next();
    return;
  }

  res.setHeader("Cache-Control", "no-store");

  const expected = Buffer.from(
    "Basic " + Buffer.from(
      `${demoUsername}:${demoPassword}`
    ).toString("base64")
  );

  const supplied = Buffer.from(
    req.headers.authorization || ""
  );

  if (
    supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
  ) {
    next();
    return;
  }

  res.setHeader(
    "WWW-Authenticate",
    'Basic realm="Samarthan Private Demo"'
  );

  res.status(401).send("Authentication required");
});

app.use(observabilityMiddleware);
app.get("/metrics", getMetricsHandler);

app.get("/dashboard", (_req, res) => {
  res.sendFile(
    fileURLToPath(new URL("./dashboard.html", import.meta.url))
  );
});

if (cloudMode) {
  app.use("/api/tools", rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: "Too many requests. Try again shortly."
    }
  }));
}

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  try {
    const tools = await listTools();

    res.json({
      status: "online",
      product: "ScamShield",
      mcpConnected: true,
      totalTools: tools.length,
    });
  } catch {
    res.status(503).json({
      status: "offline",
      mcpConnected: false,
    });
  }
});

app.get("/api/tools", async (_req, res) => {
  try {
    res.json(await listTools());
  } catch {
    res.status(503).json({
      error: "Unable to discover MCP tools",
    });
  }
});

app.post("/api/tools/:name", async (req, res) => {
  try {
    const name = req.params.name;
    const tools = await listTools();

    if (!tools.some(tool => tool.name === name)) {
      return res.status(404).json({
        error: "Unknown MCP tool",
      });
    }

    const args = req.body;

    if (!args || typeof args !== "object" ||
        Array.isArray(args)) {
      return res.status(400).json({
        error: "Invalid arguments",
      });
    }

    const result = await callTool(name, args);

    res.status(result.isError ? 400 : 200).json({
      success: !result.isError,
      tool: name,
      result,
    });
  } catch {
    res.status(500).json({
      success: false,
      error: "Tool execution failed",
    });
  }
});

if (cloudMode) {
  const frontendDirectory = fileURLToPath(
    new URL("../../frontend/dist/", import.meta.url)
  );

  app.use(express.static(frontendDirectory));

  app.get("/", (_req, res) => {
    res.sendFile(path.join(frontendDirectory, "index.html"));
  });
}

app.listen(PORT, cloudMode ? "0.0.0.0" : "127.0.0.1", () => {
  console.log("SCAMSHIELD API ONLINE");
  console.log(`http://localhost:${PORT}`);
});

process.on("SIGINT", async () => {
  await disconnectMCP();
  process.exit(0);
});