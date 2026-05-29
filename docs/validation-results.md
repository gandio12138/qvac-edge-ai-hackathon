# Validation results

Validation host:

- MacBook Pro, Intel Core i5 x86_64
- 16 GB RAM
- macOS 26.5
- Node.js v25.9.0
- QVAC SDK 0.11.0
- Backend device reported by QVAC: `cpu`

These are baseline CPU numbers on an Intel Mac. They are useful for confirming
the pipeline and log format, not for final competition performance.

## Quickstart

`npm run quickstart:qwen`

| Model | Cache state | Load duration | Completion duration | Generated tokens | Tokens/sec |
| --- | --- | ---: | ---: | ---: | ---: |
| Qwen3 600M Q4 | first run, includes download | 107.196s | 2.062s | 96 | 53.64 |
| Qwen3 600M Q4 | cached | 5.668s | 0.748s | 28 | 54.25 |

`npm run quickstart`

| Model | Cache state | Load duration | Completion duration | Generated tokens | Tokens/sec |
| --- | --- | ---: | ---: | ---: | ---: |
| Llama 3.2 1B Instruct Q4 | first run, includes download | 187.406s | 2.767s | 65 | 30.99 |
| Llama 3.2 1B Instruct Q4 | cached | 6.850s | 2.969s | 71 | 29.97 |

## Minimal RAG

`npm run rag`

| Component | Cache state | Duration |
| --- | --- | ---: |
| GTE Large FP16 embedding model load | first run, includes download | 140.602s |
| RAG ingest, 6 documents | first run | 1.354s |
| RAG search, topK 3 | first run | 0.165s |
| Qwen3 600M Q4 load | cached | 3.243s |
| Grounded completion | first RAG run | 1.845s, 40.17 tokens/sec |

Cached run:

| Component | Cache state | Duration |
| --- | --- | ---: |
| GTE Large FP16 embedding model load | cached | 5.046s |
| RAG ingest, 6 documents | cached | 1.259s |
| RAG search, topK 3 | cached | 0.125s |
| Qwen3 600M Q4 load | cached | 2.740s |
| Grounded completion | cached | 1.537s, 48.19 tokens/sec |

Retrieved documents for the default query:

1. QVAC hackathon workloads must use the QVAC SDK.
2. QVAC is a local AI SDK for consumer-device inference.
3. Local-first AI keeps private documents on the user's device and reduces latency, cloud dependency, and API costs.

Grounded answer:

> QVAC helps with privacy and edge AI by keeping private documents on the user's device and reducing latency, cloud dependency, and API costs.
