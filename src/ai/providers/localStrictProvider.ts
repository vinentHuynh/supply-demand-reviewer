import { calculateRiskReward } from "../../scoring/calculateSetupStats.js";
import { SetupReviewSchema, type SetupReview } from "../../types/review.js";
import type { TradingViewSetup } from "../../types/setup.js";
import type { SetupReviewProvider } from "./provider.js";

export class LocalStrictProvider implements SetupReviewProvider {
  readonly name = "local";
  readonly model = "strict-rules-v0";

  async reviewSetup(setup: TradingViewSetup): Promise<SetupReview> {
    const reasonsAgainst: string[] = [];
    const reasonsFor: string[] = [];
    const rr = calculateRiskReward(setup);

    let score = 55;

    if (!setup.zone.freshness || setup.zone.freshness !== "fresh") {
      score -= 12;
      reasonsAgainst.push("Zone freshness is not confirmed as fresh.");
    } else {
      score += 8;
      reasonsFor.push("Zone is marked fresh.");
    }

    if (!setup.rejection?.strength || setup.rejection.strength === "weak") {
      score -= 15;
      reasonsAgainst.push("Rejection quality is weak or missing.");
    } else {
      score += setup.rejection.strength === "strong" ? 12 : 6;
      reasonsFor.push(`Rejection is marked ${setup.rejection.strength}.`);
    }

    if (setup.tape?.alignment === "against") {
      score -= 18;
      reasonsAgainst.push("Tape alignment is against the setup.");
    } else if (setup.tape?.alignment === "aligned") {
      score += 10;
      reasonsFor.push("Tape alignment supports the setup.");
    } else {
      reasonsAgainst.push("Tape alignment is neutral or unknown.");
    }

    if (!rr) {
      score -= 15;
      reasonsAgainst.push("Risk/reward cannot be validated from the payload.");
    } else if (rr < 1.5) {
      score -= 18;
      reasonsAgainst.push(`Risk/reward is below threshold at ${rr}:1.`);
    } else {
      score += rr >= 2 ? 10 : 5;
      reasonsFor.push(`Risk/reward is ${rr}:1.`);
    }

    if (!setup.entry || !setup.stopLoss || setup.targets.length === 0) {
      score -= 15;
      reasonsAgainst.push("Entry, stop, or target is missing, so execution clarity is incomplete.");
    }

    const boundedScore = Math.max(0, Math.min(100, score));
    const verdict = boundedScore >= 78 ? "pass" : boundedScore >= 55 ? "watch" : "reject";

    if (reasonsAgainst.length === 0) {
      reasonsAgainst.push("No structural objections from local rules, but live tape and execution must still be verified before entry.");
    }

    return SetupReviewSchema.parse({
      provider: this.name,
      model: this.model,
      reviewedAt: new Date().toISOString(),
      verdict,
      score: boundedScore,
      reasonsAgainst,
      reasonsFor,
      checklist: {
        zoneQuality: {
          score: setup.zone.qualityScore ?? 5,
          notes: setup.zone.notes ?? "Zone quality needs explicit metrics from Pine."
        },
        freshness: {
          score: setup.zone.freshness === "fresh" ? 8 : 4,
          notes: setup.zone.freshness ?? "Freshness not supplied."
        },
        rejectionQuality: {
          score: setup.rejection?.strength === "strong" ? 8 : setup.rejection?.strength === "moderate" ? 6 : 3,
          notes: setup.rejection?.notes ?? "Rejection details are limited."
        },
        tapeAlignment: {
          score: setup.tape?.alignment === "aligned" ? 8 : setup.tape?.alignment === "against" ? 2 : 5,
          notes: setup.tape?.notes ?? "Tape context is limited."
        },
        riskReward: {
          score: rr ? Math.min(10, Math.round(rr * 3)) : 2,
          notes: rr ? `${rr}:1 derived or supplied risk/reward.` : "Risk/reward could not be derived."
        },
        marketStructure: {
          score: setup.marketStructure?.trend && setup.marketStructure.trend !== "unknown" ? 6 : 4,
          notes: setup.marketStructure?.notes ?? "Market structure context is limited."
        },
        chopVsImpulse: {
          score: 5,
          notes: "No explicit chop or impulse metric supplied."
        },
        executionClarity: {
          score: setup.entry && setup.stopLoss && setup.targets.length > 0 ? 7 : 3,
          notes: "Execution clarity depends on entry, stop, and target completeness."
        }
      },
      executionPlan: "Only consider execution if price retests the zone, rejection holds, tape is not against the trade, and risk/reward remains acceptable.",
      invalidation: "Invalidate if price accepts beyond the zone or the stop is reached before clean rejection.",
      summary: "Local strict review completed from structured fields only."
    });
  }
}
