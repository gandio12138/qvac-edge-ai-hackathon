import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import process from "node:process";

export function createAuditRun(name) {
  const runId = `${name}-${new Date().toISOString().replace(/[:.]/g, "-")}`;
  const logDir = path.resolve("logs");
  fs.mkdirSync(logDir, { recursive: true });
  const logPath = path.join(logDir, `${runId}.ndjson`);

  function write(event, data = {}) {
    const record = {
      schema: "qvac-hackathon-audit/v0",
      ts: new Date().toISOString(),
      runId,
      event,
      ...data,
    };
    fs.appendFileSync(logPath, `${JSON.stringify(record)}\n`);
    return record;
  }

  async function time(event, fn, data = {}) {
    const startedAt = performance.now();
    write(`${event}.start`, data);
    try {
      const result = await fn();
      const durationMs = Math.round(performance.now() - startedAt);
      write(`${event}.end`, { ...data, durationMs });
      return { result, durationMs };
    } catch (error) {
      const durationMs = Math.round(performance.now() - startedAt);
      write(`${event}.error`, {
        ...data,
        durationMs,
        errorName: error?.name,
        errorMessage: error?.message,
      });
      throw error;
    }
  }

  write("run.start", {
    name,
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    cpus: os.cpus().map((cpu) => cpu.model),
    cpuCount: os.cpus().length,
    totalMemBytes: os.totalmem(),
    freeMemBytes: os.freemem(),
  });

  return { runId, logPath, write, time };
}

export function printLogPath(audit) {
  console.log(`Audit log: ${audit.logPath}`);
}

