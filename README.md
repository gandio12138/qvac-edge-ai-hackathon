# QVAC Edge AI Hackathon Prep

Pre-build repository for the QVAC Hackathon I - Unleash Edge AI.

The goal of this repo is to validate the QVAC SDK before the official build
period starts on June 1, 2026:

- Run a text-generation quickstart with `@qvac/sdk`.
- Run a minimal local RAG demo with QVAC embeddings, QVAC RAG storage/search,
  and QVAC local text generation.
- Generate an audit log format suitable for later hackathon evidence.

## Environment

Current validation host:

- macOS 26.5
- Intel x86_64 MacBook Pro
- 16 GB RAM
- Node.js v25.9.0
- npm v11.12.1

QVAC supports macOS x64 CPU inference only, so these initial numbers are a
baseline. A later Apple Silicon or Vulkan GPU host should perform better.

## Setup

```bash
npm install
```

## Quickstart

Official-style quickstart, using the QVAC Llama 3.2 1B Q4 model:

```bash
npm run quickstart
```

Faster CPU smoke test, using Qwen3 600M Q4:

```bash
npm run quickstart:qwen
```

## Minimal RAG demo

```bash
npm run rag
```

Pass a custom query:

```bash
npm run rag -- "What artifacts do we need for submission?"
```

## Audit logs

Each run writes NDJSON logs to `logs/`. The schema is documented in
`docs/audit-log-schema.md`.

Generated logs are ignored by default because they are machine-specific. Commit
selected sanitized logs only when they are useful as evidence.

## Validation results

Current validation numbers are recorded in `docs/validation-results.md`.
