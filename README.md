# forgemcp-core

[![CI](https://github.com/oppo2357/forgemcp-core/actions/workflows/ci.yml/badge.svg)](https://github.com/oppo2357/forgemcp-core/actions/workflows/ci.yml)

Zero-dependency TypeScript core for **Model Context Protocol (MCP `2026-07-28`)** stateless Streamable HTTP servers.

- **Interactive Browser Studio (Try Live):** [ForgeMCP Interactive Studio](https://oppo2357.github.io/neon-forge-arcade/forgemcp/?ref=github-forgemcp-core)
- **Zero Runtime Dependencies:** Pure Node.js 20+ TypeScript (`node:http` only)
- **License:** MIT

## Quick Start (1 Command)
```bash
npm install
npm test
npm run demo
```

## What's Included in `forgemcp-core` (Free MIT)
- Stateless `/mcp` Streamable HTTP JSON-RPC 2.0 handler (`initialize`, `tools/list`, `tools/call`)
- Strict `Origin` allowlist guard (defends against DNS-rebinding & browser CSRF)
- Prototype-pollution (`__proto__`, `constructor`, `prototype`) JSON parser guard & bounded request body limits

## Need the Full Hardened Production Kit? (`ForgeMCP Pro` — $39 Indie / $99 Team)
- Dual **Streamable HTTP + Stdio** transports + Bearer auth + sliding-window rate limiter
- **16-vector adversarial MCP security eval harness** (prompt injection boundaries, oversized payload DoS, origin spoofing, schema bypasses)
- Tamper-evident **SHA-256 hash-chained tool audit ledger**
- Production `Dockerfile`, `docker-compose.yml`, and white-label Browser Inspector source

👉 **[Try the Live Studio & Buy ForgeMCP Pro Instantly with Base USDC ($39)](https://oppo2357.github.io/neon-forge-arcade/forgemcp/?ref=github-forgemcp-core#pricing)**
