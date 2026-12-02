// api-server/observability.js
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

// 1. Express Middleware — attaches to all real app routes
function observabilityMiddleware(req, res, next) {
  // Ignore dashboard polling, favicon, and CORS preflights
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
      path: req.originalUrl || req.path,
      status: res.statusCode,
      latencyMs: Number(durationMs.toFixed(1)),
      isError: res.statusCode >= 400,
      device: deviceKey.length > 36 ? deviceKey.slice(0, 36) + '…' : deviceKey,
    });

    if (requestHistory.length > MAX_HISTORY) {
      requestHistory.shift();
    }
  });

  next();
}

// 2. Live Metrics Aggregator (GET /metrics)
function getMetricsHandler(req, res) {
  const now = Date.now();

  // Prune stale devices older than 5 mins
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

  // Build 12 live 10-second traffic buckets (last 2 minutes)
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

  // Last 20 requests for latency chart & live log table
  const recentLogs = requestHistory.slice(-20).reverse();

  res.json({
    uptimeSec: Math.floor((now - serverStartTime) / 1000),
    totalRequests,
    rpm,
    failedRequests,
    errorRate,
    avgLatencyMs,
    p95LatencyMs,
    activeUsers: activeDevices.size,
    trafficSeries: buckets,
    latencySeries: requestHistory.slice(-20).map((r) => ({
      label: r.timeLabel,
      latencyMs: r.latencyMs,
      isError: r.isError,
    })),
    recentLogs,
  });
}

// 3. Real-Time Dashboard UI (GET /dashboard)
function getDashboardHandler(req, res) {
  res.type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ScamShield • Live Observability</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.6.2/dist/chart.umd.min.js"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen p-4 md:p-6 font-sans">
  <div class="max-w-6xl mx-auto space-y-5">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
      <div>
        <h1 class="text-2xl font-bold tracking-tight text-white">ScamShield Observability</h1>
        <p class="text-xs text-slate-400">Real-Time MCP + Express Application Telemetry</p>
      </div>
      <div class="flex items-center gap-3 text-xs">
        <span class="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> LIVE (1.5s)
        </span>
        <span id="uptime" class="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">Uptime: 0s</span>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <p class="text-xs text-slate-400 uppercase tracking-wider">Request Traffic</p>
        <p class="text-3xl font-bold text-cyan-400 mt-1"><span id="rpm">0</span> <span class="text-sm font-normal text-slate-400">req/min</span></p>
        <p class="text-xs text-slate-400 mt-1">Total Captured: <span id="totalReq" class="text-slate-200 font-semibold">0</span></p>
      </div>
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <p class="text-xs text-slate-400 uppercase tracking-wider">Error Monitoring</p>
        <p class="text-3xl font-bold text-rose-400 mt-1"><span id="errorRate">0</span>%</p>
        <p class="text-xs text-slate-400 mt-1">Failed Requests: <span id="failedReq" class="text-rose-300 font-semibold">0</span></p>
      </div>
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <p class="text-xs text-slate-400 uppercase tracking-wider">Response Latency</p>
        <p class="text-3xl font-bold text-amber-400 mt-1"><span id="avgLat">0</span> <span class="text-sm font-normal text-slate-400">ms</span></p>
        <p class="text-xs text-slate-400 mt-1">P95 Latency: <span id="p95Lat" class="text-amber-300 font-semibold">0 ms</span></p>
      </div>
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <p class="text-xs text-slate-400 uppercase tracking-wider">Active Users / Devices</p>
        <p class="text-3xl font-bold text-emerald-400 mt-1" id="activeUsers">0</p>
        <p class="text-xs text-slate-400 mt-1">Unique devices (5m window)</p>
      </div>
    </div>

    <!-- Live Charts -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <h2 class="text-sm font-semibold text-slate-200 mb-3">Live Traffic (Requests / 10s Bucket)</h2>
        <canvas id="trafficChart" height="130"></canvas>
      </div>
      <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4">
        <h2 class="text-sm font-semibold text-slate-200 mb-3">Live Response Latency (Last 20 Requests, ms)</h2>
        <canvas id="latencyChart" height="130"></canvas>
      </div>
    </div>

    <!-- Live Activity Log Table -->
    <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-4 overflow-x-auto">
      <h2 class="text-sm font-semibold text-slate-200 mb-3">Live Request Stream</h2>
      <table class="w-full text-left text-xs">
        <thead class="text-slate-400 border-b border-slate-800">
          <tr>
            <th class="py-2 pr-3">Time</th>
            <th class="py-2 pr-3">Method</th>
            <th class="py-2 pr-3">Endpoint</th>
            <th class="py-2 pr-3">Status</th>
            <th class="py-2 pr-3">Latency</th>
            <th class="py-2">Device / Client</th>
          </tr>
        </thead>
        <tbody id="logsBody" class="divide-y divide-slate-800/70 font-mono"></tbody>
      </table>
    </div>
  </div>

  <script>
    const trafficChart = new Chart(document.getElementById('trafficChart'), {
      type: 'line',
      data: { labels: [], datasets: [{ label: 'Requests', data: [], borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,0.15)', fill: true, tension: 0.3 }] },
      options: { animation: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1, color: '#94a3b8' }, grid: { color: '#1e293b' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } }, plugins: { legend: { display: false } } }
    });

    const latencyChart = new Chart(document.getElementById('latencyChart'), {
      type: 'bar',
      data: { labels: [], datasets: [{ label: 'Latency (ms)', data: [], backgroundColor: [] }] },
      options: { animation: false, scales: { y: { beginAtZero: true, ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } }, x: { ticks: { color: '#94a3b8' }, grid: { display: false } } }, plugins: { legend: { display: false } } }
    });

    async function refresh() {
      try {
        const res = await fetch('/metrics');
        const d = await res.json();

        document.getElementById('uptime').textContent = 'Uptime: ' + d.uptimeSec + 's';
        document.getElementById('rpm').textContent = d.rpm;
        document.getElementById('totalReq').textContent = d.totalRequests;
        document.getElementById('errorRate').textContent = d.errorRate;
        document.getElementById('failedReq').textContent = d.failedRequests;
        document.getElementById('avgLat').textContent = d.avgLatencyMs;
        document.getElementById('p95Lat').textContent = d.p95LatencyMs + ' ms';
        document.getElementById('activeUsers').textContent = d.activeUsers;

        trafficChart.data.labels = d.trafficSeries.map(b => b.label);
        trafficChart.data.datasets[0].data = d.trafficSeries.map(b => b.count);
        trafficChart.update();

        latencyChart.data.labels = d.latencySeries.map(l => l.label);
        latencyChart.data.datasets[0].data = d.latencySeries.map(l => l.latencyMs);
        latencyChart.data.datasets[0].backgroundColor = d.latencySeries.map(l => l.isError ? '#fb7185' : '#fbbf24');
        latencyChart.update();

        const tbody = document.getElementById('logsBody');
        if (d.recentLogs.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="py-4 text-center text-slate-500">Waiting for live application requests...</td></tr>';
        } else {
          tbody.innerHTML = d.recentLogs.map(r => \`
            <tr>
              <td class="py-2 pr-3 text-slate-400">\${r.timeLabel}</td>
              <td class="py-2 pr-3 font-bold text-cyan-300">\${r.method}</td>
              <td class="py-2 pr-3 text-slate-100">\${r.path}</td>
              <td class="py-2 pr-3"><span class="px-2 py-0.5 rounded \${r.isError ? 'bg-rose-500/20 text-rose-300' : 'bg-emerald-500/20 text-emerald-300'}">\${r.status}</span></td>
              <td class="py-2 pr-3 text-amber-300">\${r.latencyMs} ms</td>
              <td class="py-2 text-slate-400">\${r.device}</td>
            </tr>
          \`).join('');
        }
      } catch (err) {
        console.error('Metrics fetch error:', err);
      }
    }

    refresh();
    setInterval(refresh, 1500);
  </script>
</body>
</html>`);
}

module.exports = {
  observabilityMiddleware,
  getMetricsHandler,
  getDashboardHandler,
};
