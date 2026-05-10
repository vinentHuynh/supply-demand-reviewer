import crypto from "node:crypto";
import { Router } from "express";
import { env } from "../config/env.js";
import { reviewSetupWithFallback } from "../ai/reviewSetup.js";
import { sendDiscordAlert } from "../discord/sendDiscordAlert.js";
import { saveReceivedSetup, saveReview } from "../storage/saveReview.js";
import { TradingViewSetupSchema, type ReceivedSetupEvent } from "../types/setup.js";

const recentEventIds = new Map<string, number>();

function pruneExpired(now: number): void {
  for (const [key, timestamp] of recentEventIds) {
    if (now - timestamp > env.webhook.dedupeWindowMs) {
      recentEventIds.delete(key);
    }
  }
}

function markSeen(id: string): boolean {
  const now = Date.now();
  pruneExpired(now);

  if (recentEventIds.has(id)) {
    return true;
  }

  recentEventIds.set(id, now);
  return false;
}

function payloadHash(payload: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

function authorize(token: unknown): boolean {
  if (!env.webhook.secret) {
    return true;
  }

  if (typeof token !== "string") {
    return false;
  }

  const expected = Buffer.from(env.webhook.secret);
  const provided = Buffer.from(token);

  if (expected.length !== provided.length) {
    return false;
  }

  return crypto.timingSafeEqual(expected, provided);
}

export function createTradingViewWebhookRouter(): Router {
  const router = Router();

  router.post("/tradingview", async (req, res) => {
    if (!authorize(req.query.token)) {
      return res.status(401).json({ ok: false, error: "Invalid or missing webhook token" });
    }

    const parsed = TradingViewSetupSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: "Invalid TradingView setup payload",
        details: parsed.error.flatten()
      });
    }

    const dedupeKey = parsed.data.alertId ?? payloadHash(parsed.data);

    if (markSeen(dedupeKey)) {
      return res.status(200).json({
        ok: true,
        id: dedupeKey,
        duplicate: true,
        review: null,
        warnings: ["Duplicate alert within dedupe window; skipped review."]
      });
    }

    const event: ReceivedSetupEvent = {
      id: parsed.data.alertId ?? crypto.randomUUID(),
      receivedAt: new Date().toISOString(),
      setup: parsed.data
    };

    await saveReceivedSetup(event);

    const warnings: string[] = [];
    let reviewSummary: { verdict: string; score: number; provider: string; model: string } | undefined;

    try {
      const { review, warnings: reviewWarnings } = await reviewSetupWithFallback(event.setup);
      warnings.push(...reviewWarnings);
      await saveReview(event, review);
      reviewSummary = {
        verdict: review.verdict,
        score: review.score,
        provider: review.provider,
        model: review.model
      };

      try {
        await sendDiscordAlert(env.discord.webhookUrl, event, review);
      } catch (error) {
        warnings.push(error instanceof Error ? error.message : "Discord notification failed");
      }
    } catch (error) {
      warnings.push(error instanceof Error ? error.message : "Setup review failed");
    }

    return res.status(202).json({
      ok: true,
      id: event.id,
      review: reviewSummary ?? null,
      warnings
    });
  });

  return router;
}
