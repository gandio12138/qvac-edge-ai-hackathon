# Audit log schema

Generated logs are newline-delimited JSON files under `logs/`.

Each record has this base shape:

```json
{
  "schema": "qvac-hackathon-audit/v0",
  "ts": "2026-05-29T00:00:00.000Z",
  "runId": "quickstart-2026-05-29T00-00-00-000Z",
  "event": "completion.final"
}
```

Important event names:

- `run.start`: host snapshot, Node version, CPU count, memory.
- `model.load.start` / `model.load.end`: model type and load duration.
- `model.load.progress`: SDK download/load progress callback.
- `rag.ingest.start` / `rag.ingest.end`: document count and ingest duration.
- `rag.search.start` / `rag.search.end`: query, `topK`, and search duration.
- `rag.search.results`: retrieved document IDs, scores, and content lengths.
- `completion.stats`: QVAC streaming stats event.
- `completion.final`: total inference duration, final SDK stats, tokens/sec.
- `model.unload.start` / `model.unload.end`: cleanup timing.

For hackathon submission, keep raw logs reproducible and disclose any remote
API calls in a separate file. These scripts currently use QVAC local inference
only.

