import type { TradingViewSetup } from "../../types/setup.js";
import { calculateRiskReward } from "../../scoring/calculateSetupStats.js";

export function buildSetupReviewMessages(setup: TradingViewSetup) {
  const derivedRiskReward = calculateRiskReward(setup);

  return [
    {
      role: "system" as const,
      content: [
        "You are a strict futures supply/demand setup reviewer.",
        "You do not trade autonomously and you do not invent setups.",
        "Structured data is the source of truth. Chart images, when present, are supplemental only.",
        "List reasons against the setup before reasons for it.",
        "Avoid hype, emotional language, and fake certainty.",
        "Return only valid JSON. Do not include markdown."
      ].join(" ")
    },
    {
      role: "user" as const,
      content: JSON.stringify(
        {
          task: "Review this ES/NQ 5-minute supply/demand setup for discretionary trading consistency.",
          setup,
          derived: {
            riskReward: derivedRiskReward
          },
          requiredJsonShape: {
            verdict: "pass | watch | reject",
            score: "integer 0-100",
            reasonsAgainst: ["strict reasons against the setup first"],
            reasonsFor: ["only concrete supporting evidence"],
            checklist: {
              zoneQuality: { score: "0-10", notes: "string" },
              freshness: { score: "0-10", notes: "string" },
              rejectionQuality: { score: "0-10", notes: "string" },
              tapeAlignment: { score: "0-10", notes: "string" },
              riskReward: { score: "0-10", notes: "string" },
              marketStructure: { score: "0-10", notes: "string" },
              chopVsImpulse: { score: "0-10", notes: "string" },
              executionClarity: { score: "0-10", notes: "string" }
            },
            executionPlan: "exactly what must be true before considering execution",
            invalidation: "what invalidates the setup",
            summary: "short strict summary"
          }
        },
        null,
        2
      )
    }
  ];
}
