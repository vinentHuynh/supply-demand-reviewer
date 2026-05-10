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
        "Be direct and concise. Prefer short concrete sentences over long caveats.",
        "Avoid hype, emotional language, and fake certainty.",
        "The score is trade setup quality and execution readiness, not a prediction probability.",
        "Penalize missing evidence. Do not treat unknown fields as confirmation.",
        "Do not score above 70 when tape is neutral or unknown and rejection is not strong.",
        "Do not score above 65 when zone quality cannot be validated from the structured data.",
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
          scoringRubric: {
            "80-100": "High-quality setup. Strong zone evidence, clean rejection, aligned tape, clear execution, and acceptable risk/reward.",
            "65-79": "Usable watchlist setup. Some useful evidence, but at least one important weakness remains.",
            "50-64": "Marginal. Needs more confirmation before it is worth considering.",
            "0-49": "Reject. Missing, contradictory, or low-quality evidence."
          },
          brevityRules: [
            "Use no more than 3 reasonsAgainst.",
            "Use no more than 2 reasonsFor.",
            "Each reason must be one short sentence.",
            "Checklist notes must be one short sentence each.",
            "executionPlan must be no more than 2 sentences.",
            "invalidation must be no more than 2 sentences.",
            "summary must be one sentence in this style: WATCH 62/100 - main reason."
          ],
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
