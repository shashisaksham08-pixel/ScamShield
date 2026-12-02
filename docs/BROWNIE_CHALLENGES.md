# Brownie Challenges | wHACKiest 2026

## Challenge 1 - AI-Powered README Generator

### Solution

An automated repository documentation system using
Git history, Gemini AI and GitHub Actions.

### Capabilities

- Commit classification
- Contribution statistics
- AI-assisted impact analysis
- Automated README generation
- Downloadable workflow artifacts

### Evidence

- [Implementation](../brownie-readme-agent/)
- [GitHub Workflow](../.github/workflows/brownie-readme.yml)
- [Generated README](../README.generated.md)
- [Workflow Runs](https://github.com/shashisaksham08-pixel/ScamShield/actions)

The workflow was successfully executed during development.

---

## Challenge 3 - Application Observability Dashboard

### Solution: Samarthan Pulse

Real-time monitoring integrated into the Express backend.

### Metrics

- Recent HTTP requests
- Requests per minute
- Average latency
- P95 latency
- HTTP error rate
- Estimated active clients
- Server uptime
- Memory usage
- Traffic history
- Recent request activity

The dashboard refreshes every five seconds and uses
real measurements rather than fabricated demonstration data.

### Evidence

- [Observability Engine](../api-server/src/observability.ts)
- [Dashboard Interface](../api-server/src/dashboard.html)
- [Live Dashboard](https://samarthan.onrender.com/dashboard)

### Limitations

The metrics engine retains up to 500 recent requests.
Metrics reset on restart and client counts are estimates.

The dashboard has been demonstrated locally and on Render.

Official challenge acceptance and judging results are
not claimed by this document.

[Documentation index](README.md)