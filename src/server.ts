import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { env } from "./config/env.js";
import { getReviewProviderName } from "./ai/reviewSetup.js";
import { createTradingViewWebhookRouter } from "./routes/tradingviewWebhook.js";

const requestLogger: RequestHandler = (req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`);
  });
  next();
};

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "1mb" }));
  app.use(requestLogger);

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
      reviewProvider: getReviewProviderName(),
      webhookAuth: env.webhook.secret ? "enabled" : "disabled"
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

  const server = app.listen(env.port, () => {
    console.log(`SND reviewer listening on http://localhost:${env.port}`);
    console.log(`Review provider: ${getReviewProviderName()}`);

    if (!env.webhook.secret) {
      console.warn("WARNING: WEBHOOK_SECRET not set; /webhooks/tradingview is unauthenticated.");
    }

    if (!env.discord.webhookUrl) {
      console.warn("WARNING: DISCORD_WEBHOOK_URL not set; Discord notifications disabled.");
    }
  });

  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down gracefully`);
    server.close((error) => {
      if (error) {
        console.error("Error during shutdown", error);
        process.exit(1);
      }
      process.exit(0);
    });
    setTimeout(() => {
      console.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}
