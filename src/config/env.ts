import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

export type AiProviderName = "openai" | "none";

function readInt(name: string, fallback: number): number {
  const raw = process.env[name];

  if (!raw) {
    return fallback;
  }

  const parsed = Number.parseInt(raw, 10);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
}

function readAiProvider(): AiProviderName {
  const configured = process.env.AI_PROVIDER?.trim().toLowerCase();

  if (configured === "none") {
    return "none";
  }

  if (configured === "openai") {
    return "openai";
  }

  return process.env.OPENAI_API_KEY ? "openai" : "none";
}

const dataDir = path.resolve(process.cwd(), process.env.DATA_DIR ?? "data");

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: readInt("PORT", 8787),
  aiProvider: readAiProvider(),
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL ?? "gpt-5.4-mini"
  },
  discord: {
    webhookUrl: process.env.DISCORD_WEBHOOK_URL
  },
  webhook: {
    secret: process.env.WEBHOOK_SECRET?.trim() || undefined,
    dedupeWindowMs: readInt("WEBHOOK_DEDUPE_MS", 10 * 60 * 1000)
  },
  storage: {
    dataDir,
    alertsPath: path.join(dataDir, "alerts.jsonl"),
    reviewsPath: path.join(dataDir, "reviews.jsonl")
  }
} as const;
