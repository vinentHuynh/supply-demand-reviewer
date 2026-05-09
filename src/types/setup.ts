import { z } from "zod";

const SideSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim().toLowerCase();

  if (["buy", "bull", "bullish"].includes(normalized)) {
    return "long";
  }

  if (["sell", "bear", "bearish"].includes(normalized)) {
    return "short";
  }

  return normalized;
}, z.enum(["long", "short"]));

const ZoneTypeSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const normalized = value.trim().toLowerCase();

  if (["demand", "support"].includes(normalized)) {
    return "demand";
  }

  if (["supply", "resistance"].includes(normalized)) {
    return "supply";
  }

  return normalized;
}, z.enum(["demand", "supply"]));

export const TradingViewSetupSchema = z
  .object({
    alertId: z.string().min(1).optional(),
    source: z.string().min(1).default("tradingview"),
    symbol: z.string().min(1).transform((value) => value.trim().toUpperCase()),
    timeframe: z.string().min(1).default("5m"),
    side: SideSchema,
    detectedAt: z.string().datetime().optional(),
    zone: z.object({
      type: ZoneTypeSchema.optional(),
      high: z.coerce.number().finite(),
      low: z.coerce.number().finite(),
      midpoint: z.coerce.number().finite().optional(),
      freshness: z.enum(["fresh", "tested", "stale"]).optional(),
      touchCount: z.coerce.number().int().nonnegative().optional(),
      qualityScore: z.coerce.number().min(0).max(10).optional(),
      notes: z.string().optional()
    }),
    entry: z.coerce.number().finite().optional(),
    stopLoss: z.coerce.number().finite().optional(),
    targets: z.array(z.coerce.number().finite()).default([]),
    rr: z.coerce.number().positive().optional(),
    rejection: z
      .object({
        strength: z.enum(["weak", "moderate", "strong"]).optional(),
        notes: z.string().optional()
      })
      .passthrough()
      .optional(),
    tape: z
      .object({
        alignment: z.enum(["aligned", "neutral", "against", "unknown"]).default("unknown"),
        notes: z.string().optional()
      })
      .passthrough()
      .optional(),
    marketStructure: z
      .object({
        trend: z.enum(["up", "down", "range", "unknown"]).default("unknown"),
        notes: z.string().optional()
      })
      .passthrough()
      .optional(),
    notes: z.string().optional(),
    imageUrl: z.string().url().optional(),
    metadata: z.record(z.unknown()).optional()
  })
  .passthrough()
  .superRefine((setup, ctx) => {
    if (setup.zone.high <= setup.zone.low) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["zone"],
        message: "zone.high must be greater than zone.low"
      });
    }

    if (setup.zone.type === "demand" && setup.side !== "long") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["side"],
        message: "demand zones should produce long setups"
      });
    }

    if (setup.zone.type === "supply" && setup.side !== "short") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["side"],
        message: "supply zones should produce short setups"
      });
    }
  });

export type TradingViewSetup = z.infer<typeof TradingViewSetupSchema>;

export interface ReceivedSetupEvent {
  id: string;
  receivedAt: string;
  setup: TradingViewSetup;
}
