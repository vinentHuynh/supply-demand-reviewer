import { z } from "zod";

const CriterionScoreSchema = z.object({
  score: z.coerce.number().int().min(0).max(10),
  notes: z.string().min(1)
});

export const ReviewPayloadSchema = z.object({
  verdict: z.enum(["pass", "watch", "reject"]),
  score: z.coerce.number().int().min(0).max(100),
  reasonsAgainst: z.array(z.string().min(1)).min(1),
  reasonsFor: z.array(z.string().min(1)).default([]),
  checklist: z.object({
    zoneQuality: CriterionScoreSchema,
    freshness: CriterionScoreSchema,
    rejectionQuality: CriterionScoreSchema,
    tapeAlignment: CriterionScoreSchema,
    riskReward: CriterionScoreSchema,
    marketStructure: CriterionScoreSchema,
    chopVsImpulse: CriterionScoreSchema,
    executionClarity: CriterionScoreSchema
  }),
  executionPlan: z.string().min(1),
  invalidation: z.string().min(1),
  summary: z.string().min(1)
});

export const SetupReviewSchema = ReviewPayloadSchema.extend({
  provider: z.string().min(1),
  model: z.string().min(1),
  reviewedAt: z.string().datetime()
});

export type ReviewPayload = z.infer<typeof ReviewPayloadSchema>;
export type SetupReview = z.infer<typeof SetupReviewSchema>;
