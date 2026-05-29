import {
  completion,
  loadModel,
  unloadModel,
  close,
  LLAMA_3_2_1B_INST_Q4_0,
  QWEN3_600M_INST_Q4,
} from "@qvac/sdk";
import { createAuditRun, printLogPath } from "./lib/audit.js";

const models = {
  "llama-3.2-1b": LLAMA_3_2_1B_INST_Q4_0,
  "qwen3-600m": QWEN3_600M_INST_Q4,
};

const modelName = process.env.QVAC_QUICKSTART_MODEL || "llama-3.2-1b";
const modelSrc = models[modelName];
const prompt =
  process.argv.slice(2).join(" ") ||
  "Explain local-first edge AI in two concise sentences.";

if (!modelSrc) {
  throw new Error(`Unknown QVAC_QUICKSTART_MODEL: ${modelName}`);
}

const audit = createAuditRun("quickstart");
printLogPath(audit);

let modelId;
let lastProgress = -10;
try {
  const loaded = await audit.time(
    "model.load",
    () =>
      loadModel({
        modelSrc,
        modelType: "llamacpp-completion",
        modelConfig: {
          ctx_size: 2048,
          device: "cpu",
        },
        onProgress: (progress) => {
          if (
            progress.percentage >= lastProgress + 5 ||
            (progress.percentage === 100 && lastProgress !== 100)
          ) {
            lastProgress = progress.percentage;
            audit.write("model.load.progress", {
              modelName,
              percentage: progress.percentage,
            });
          }
        },
      }),
    { modelName, modelType: "llamacpp-completion" },
  );
  modelId = loaded.result;

  console.log(`Model loaded: ${modelId}`);
  console.log(`Prompt: ${prompt}`);
  console.log("Answer:");

  const run = completion({
    modelId,
    history: [{ role: "user", content: prompt }],
    stream: true,
    captureThinking: true,
    emitRawDeltas: false,
    generationParams: {
      predict: 96,
      temp: 0.2,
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
        modelName,
        stats: event.stats,
      });
    } else if (event.type === "completionDone") {
      audit.write("completion.done", {
        modelName,
        stopReason: event.stopReason,
      });
    }
  }

  const final = await run.final;
  const durationMs = Math.round(performance.now() - inferenceStart);
  audit.write("completion.final", {
    modelName,
    durationMs,
    prompt,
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
  if (modelId) {
    await audit.time("model.unload", () =>
      unloadModel({ modelId, clearStorage: false }),
    );
  }
  audit.write("run.end");
  await close();
}
