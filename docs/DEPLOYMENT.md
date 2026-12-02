# Deployment Architecture

## Cloud Hosting

Samarthan is deployed on Render as a Node.js web service.

The Express server serves both the compiled React frontend
and the API through a single HTTPS origin.

## Build Configuration

The deployment build installs dependencies, builds the
frontend and builds the native MCP application.

[Build Script](../render-build.sh)

## Environment Configuration

Cloud configuration uses environment variables including:

- CLOUD_MODE
- DEMO_USERNAME
- DEMO_PASSWORD
- GEMINI_API_KEY
- TELEGRAM_ALERTS_ENABLED

Actual credentials must never be committed to GitHub.

## Live Services

- [Application](https://samarthan.onrender.com/)
- [Observability Dashboard](https://samarthan.onrender.com/dashboard)

## Limitations

The free hosting service can experience cold starts.
Local database and in-memory metrics are not durable.

Cloud access is intended for a restricted demonstration,
not unrestricted production use.

[Documentation index](README.md)