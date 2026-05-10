import crypto from "node:crypto";
import { Router } from "express";
import { env } from "../config/env.js";
import { reviewSetupWithFallback } from "../ai/reviewSetup.js";
import { sendDiscordAlert } from "../discord/sendDiscordAlert.js";
import { saveReceivedSetup, saveReview } from "../storage/saveReview.js";
import { TradingViewSetupSchema, type ReceivedSetupEvent } from "../types/setup.js";

export function createTradingViewWebhookRouter(): Router {
  const router = Router();

  router.post("/tradingview", async (req, res) => {
    const parsed = TradingViewSetupSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: "Invalid TradingView setup payload",
        details: parsed.error.flatten()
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
