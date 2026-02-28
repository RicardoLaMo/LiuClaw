#!/usr/bin/env bash
set -euo pipefail

echo "[LiuClaw] macOS M4 bootstrap"

if ! command -v brew >/dev/null 2>&1; then
  echo "Homebrew is required: https://brew.sh"
  exit 1
fi

brew install node pnpm git

echo "Node: $(node -v)"
echo "pnpm: $(pnpm -v)"

echo "Installing dependencies..."
pnpm install

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

echo "Running typecheck + tests..."
pnpm typecheck
pnpm test

echo "Bootstrap complete. Start gateway with: pnpm dev"
