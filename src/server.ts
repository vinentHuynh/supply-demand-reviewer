import express, { type ErrorRequestHandler } from "express";
import { env } from "./config/env.js";
import { getReviewProviderName } from "./ai/reviewSetup.js";
import { createTradingViewWebhookRouter } from "./routes/tradingviewWebhook.js";

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "1mb" }));

  app.get("/", (_req, res) => {
    res.json({
      ok: true,
      service: "supply-demand-reviewer",
      message: "SND Reviewer API is running",
      endpoints: {
        health: "/health",
        tradingViewWebhook: "/webhooks/tradingview"
      }
    });
  });

  app.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "supply-demand-reviewer",
      reviewProvider: getReviewProviderName()
    });
  });

  app.use("/webhooks", createTradingViewWebhookRouter());

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    const message = error instanceof Error ? error.message : "Unhandled server error";

    res.status(500).json({
      ok: false,
      error: message
    });
  };

  app.use(errorHandler);

  return app;
}

if (process.env.NODE_ENV !== "test") {
  const app = createApp();

  app.listen(env.port, () => {
    console.log(`SND reviewer listening on http://localhost:${env.port}`);
    console.log(`Review provider: ${getReviewProviderName()}`);
  });
}
