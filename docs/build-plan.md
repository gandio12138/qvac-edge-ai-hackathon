# Build plan

## Pre-build validation, May 29-31

- Create GitHub repository.
- Install `@qvac/sdk`.
- Run a text-generation quickstart.
- Run a minimal RAG flow with local embeddings, vector ingest/search, and a grounded answer.
- Confirm the audit log format captures model load time, inference stats, tokens/sec, RAG ingest/search timing, and hardware snapshot.

## Official build period, June 1-21

- Start feature implementation on June 1, 2026.
- Target track: General Purpose devices.
- Candidate project: local-first support/code intelligence agent using QVAC RAG, local tool calls, and reproducible hardware/performance evidence.
- Keep all AI inference inside QVAC SDK.
- Maintain Apache-2.0 public repository, setup instructions, demo script, audit logs, and a remote API disclosure file.

