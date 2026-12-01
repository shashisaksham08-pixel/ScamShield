#!/usr/bin/env bash
set -e

cd frontend
npm ci --include=dev
VITE_API_URL="" npm run build
cd ..

cd mcp-server
npm ci --include=dev
npm run build:app
cd ..

cd api-server
npm ci --include=dev
