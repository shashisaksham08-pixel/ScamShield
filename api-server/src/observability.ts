// @ts-nocheck
// api-server/src/observability.ts

const serverStartTime = Date.now();
const requestHistory = []; // Rolling window of real requests
const activeDevices = new Map(); // deviceKey -> lastSeenTimestamp

const MAX_HISTORY = 500;
const ACTIVE_WINDOW_MS = 5 * 60 * 1000; // Active if seen in last 5 minutes

function getClientDeviceKey(req) {
  const customId = req.headers['x-device-id'];
  const ip =
    req.headers['cf-connecting-ip'] ||
    (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    'local';
  const ua = (req.headers['user-agent'] || 'unknown').slice(0, 45);
  return customId ? String(customId) : `${ip} | ${ua}`;
}

function calculateP95(latencies) {
  if (latencies.length === 0) return 0;
  const sorted = [...latencies].sort((a, b) => a - b);
  const idx = Math.max(0, Math.ceil(sorted.length * 0.95) - 1);
  return Number(sorted[idx].toFixed(1));
}

// 1. Express Middleware — tracks every real app request
export function observabilityMiddleware(req, res, next) {
  if (
    req.path === '/metrics' ||
    req.path === '/dashboard' ||
    req.path === '/favicon.ico' ||
    req.method === 'OPTIONS'
  ) {
    return next();
  }

  const startNs = process.hrtime.bigint();
  const deviceKey = getClientDeviceKey(req);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const now = Date.now();

    activeDevices.set(deviceKey, now);

    requestHistory.push({
      timestamp: now,
      timeLabel: new Date(now).toLocaleTimeString('en-IN', { hour12: false }),
      method: req.method,
      path: req.route?.path || "[unmatched route]",
      status: res.statusCode,
      latencyMs: Number(durationMs.toFixed(1)),
      isError: res.statusCode >= 400,
      device: "Anonymous client",
    });

    if (requestHistory.length > MAX_HISTORY) {
      requestHistory.shift();
    }
  });

  next();
}

// 2. Live Metrics JSON Endpoint (GET /metrics)
export function getMetricsHandler(req, res) {
  const now = Date.now();

  for (const [key, lastSeen] of activeDevices.entries()) {
    if (now - lastSeen > ACTIVE_WINDOW_MS) activeDevices.delete(key);
  }

  const totalRequests = requestHistory.length;
  const oneMinAgo = now - 60 * 1000;
  const rpm = requestHistory.filter((r) => r.timestamp >= oneMinAgo).length;

  const failedRequests = requestHistory.filter((r) => r.isError).length;
  const errorRate =
    totalRequests > 0 ? Number(((failedRequests / totalRequests) * 100).toFixed(1)) : 0;

  const latencies = requestHistory.map((r) => r.latencyMs);
  const avgLatencyMs =
    latencies.length > 0
      ? Number((latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1))
      : 0;
  const p95LatencyMs = calculateP95(latencies);

  const buckets = [];
  for (let i = 11; i >= 0; i--) {
    const bucketEnd = now - i * 10000;
    const bucketStart = bucketEnd - 10000;
    const count = requestHistory.filter(
      (r) => r.timestamp >= bucketStart && r.timestamp < bucketEnd
    ).length;
    buckets.push({
      label: new Date(bucketEnd).toLocaleTimeString('en-IN', {
        hour12: false,
        minute: '2-digit',
        second: '2-digit',
      }),
      count,
    });
  }

  const recentLogs = requestHistory.slice(-20).reverse();

  res.json({
    uptimeSec: Math.floor((now - serverStartTime) / 1000),
    totalRequests,
    requestsPerMinute: rpm,
    failedRequests,
    errorRate,
    avgLatencyMs,
    p95LatencyMs,
    activeDevices: activeDevices.size,
    trafficHistory: buckets,
    recentLogs,
    memoryUsageMB: Number(
      (process.memoryUsage().rss / 1024 / 1024).toFixed(1)
    ),
    historyLimit: MAX_HISTORY,
    timestamp: new Date(now).toISOString(),
  });
}