import {
  completion,
  loadModel,
  unloadModel,
  close,
  ragCloseWorkspace,
  ragDeleteWorkspace,
  ragIngest,
  ragSearch,
  GTE_LARGE_FP16,
  QWEN3_600M_INST_Q4,
} from "@qvac/sdk";
import { createAuditRun, printLogPath } from "./lib/audit.js";

const audit = createAuditRun("rag-demo");
printLogPath(audit);

const query =
  process.argv.slice(2).join(" ") ||
  "How does QVAC help with privacy and edge AI?";
const workspace = `qvac-minimal-rag-${Date.now()}`;

const documents = [
  "QVAC is a local AI SDK from Tether for building cross-platform applications that run inference on consumer devices.",
  "The QVAC hackathon requires all inference, embeddings, RAG, multimodal, speech-to-text, and text-to-speech workloads to use the QVAC SDK.",
  "Local-first AI keeps private documents on the user's device and can reduce latency, cloud dependency, and API costs.",
  "A strong hackathon submission should include reproducible setup instructions, hardware proof, performance logs, and a concise demo video.",
  "RAG combines text embeddings, vector search, and generation so an answer can be grounded in retrieved local documents.",
  "The General Purpose devices track allows retail laptops, desktops, workstations, and mini PCs up to 32 GB RAM.",
];

let embeddingModelId;
let llmModelId;
let embeddingLoadProgress = -10;
let llmLoadProgress = -10;

try {
  const loadedEmbeddings = await audit.time(
    "model.load",
    () =>
      loadModel({
        modelSrc: GTE_LARGE_FP16,
        modelType: "llamacpp-embedding",
        modelConfig: {
          device: "cpu",
        },
        onProgress: (progress) => {
          if (
            progress.percentage >= embeddingLoadProgress + 5 ||
            (progress.percentage === 100 && embeddingLoadProgress !== 100)
          ) {
            embeddingLoadProgress = progress.percentage;
            audit.write("model.load.progress", {
              modelName: "gte-large",
              modelType: "llamacpp-embedding",
              percentage: progress.percentage,
            });
          }
        },
      }),
    { modelName: "gte-large", modelType: "llamacpp-embedding" },
  );
  embeddingModelId = loadedEmbeddings.result;

  await audit.time(
    "rag.ingest",
    () =>
      ragIngest({
        modelId: embeddingModelId,
        workspace,
        documents,
        chunk: true,
        chunkOpts: {
          chunkSize: 256,
          chunkOverlap: 32,
          splitStrategy: "sentence",
        },
        onProgress: (stage, current, total) => {
          audit.write("rag.ingest.progress", {
            workspace,
            stage,
            current,
            total,
          });
        },
      }),
    { workspace, documentCount: documents.length },
  );

  const searchRun = await audit.time(
    "rag.search",
    () =>
      ragSearch({
        modelId: embeddingModelId,
        workspace,
        query,
        topK: 3,
      }),
    { workspace, query, topK: 3 },
  );
  const results = searchRun.result;
  audit.write("rag.search.results", {
    workspace,
    query,
    results: results.map((item) => ({
      id: item.id,
      score: item.score,
      contentChars: item.content.length,
    })),
  });

  console.log(`Query: ${query}`);
  console.log("Top retrieved documents:");
  for (const [index, result] of results.entries()) {
    console.log(`${index + 1}. score=${result.score.toFixed(4)} ${result.content}`);
  }

  const context = results
    .map((result, index) => `[${index + 1}] ${result.content}`)
    .join("\n");

  const loadedLlm = await audit.time(
    "model.load",
    () =>
      loadModel({
        modelSrc: QWEN3_600M_INST_Q4,
        modelType: "llamacpp-completion",
        modelConfig: {
          ctx_size: 4096,
          device: "cpu",
        },
        onProgress: (progress) => {
          if (
            progress.percentage >= llmLoadProgress + 5 ||
            (progress.percentage === 100 && llmLoadProgress !== 100)
          ) {
            llmLoadProgress = progress.percentage;
            audit.write("model.load.progress", {
              modelName: "qwen3-600m",
              modelType: "llamacpp-completion",
              percentage: progress.percentage,
            });
          }
        },
      }),
    { modelName: "qwen3-600m", modelType: "llamacpp-completion" },
  );
  llmModelId = loadedLlm.result;

  const prompt = [
    "Answer using only the retrieved context.",
    "If the context is insufficient, say what is missing.",
    "",
    "Context:",
    context,
    "",
    `Question: ${query}`,
  ].join("\n");

  console.log("Grounded answer:");
  const run = completion({
    modelId: llmModelId,
    history: [{ role: "user", content: prompt }],
    stream: true,
    captureThinking: true,
    generationParams: {
      predict: 128,
      temp: 0.1,
      reasoning_budget: 0,
    },
  });

  const inferenceStart = performance.now();
  let streamedContentChars = 0;
  let streamedThinkingChars = 0;
  for await (const event of run.events) {
    if (event.type === "contentDelta") {
      streamedContentChars += event.text.length;
      process.stdout.write(event.text);
    } else if (event.type === "thinkingDelta") {
      streamedThinkingChars += event.text.length;
    } else if (event.type === "completionStats") {
      audit.write("completion.stats", {
        modelName: "qwen3-600m",
        stats: event.stats,
      });
    } else if (event.type === "completionDone") {
      audit.write("completion.done", {
        modelName: "qwen3-600m",
        stopReason: event.stopReason,
      });
    }
  }

  const final = await run.final;
  audit.write("completion.final", {
    modelName: "qwen3-600m",
    durationMs: Math.round(performance.now() - inferenceStart),
    query,
    contextDocumentCount: results.length,
    contentChars: final.contentText.length,
    streamedContentChars,
    streamedThinkingChars,
    tokensPerSecond: final.stats?.tokensPerSecond,
    stats: final.stats,
  });
  if (final.contentText.length === 0 && final.raw?.fullText) {
    console.log(final.raw.fullText);
  }
  console.log("");
  console.log(`Tokens/sec: ${final.stats?.tokensPerSecond ?? "n/a"}`);
} finally {
  if (llmModelId) {
    await audit.time("model.unload", () =>
      unloadModel({ modelId: llmModelId, clearStorage: false }),
    );
  }
  if (embeddingModelId) {
    await audit.time("model.unload", () =>
      unloadModel({ modelId: embeddingModelId, clearStorage: false }),
    );
  }
  await ragCloseWorkspace({ workspace, deleteOnClose: true }).catch(() => {});
  await ragDeleteWorkspace({ workspace }).catch(() => {});
  audit.write("run.end", { workspace });
  await close();
}
