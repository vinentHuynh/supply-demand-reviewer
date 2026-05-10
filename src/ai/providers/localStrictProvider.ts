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
    const tapeAlignment = setup.tape?.alignment ?? "unknown";
    const rejectionStrength = setup.rejection?.strength ?? "weak";
    const zoneQualityMissing = setup.zone.qualityScore === undefined;
    const freshnessConflict = setup.zone.freshness === "fresh" && setup.zone.touchCount !== undefined && setup.zone.touchCount > 0;
    const impreciseEntry =
      (setup.entry !== undefined && setup.zone.type === "demand" && setup.side === "long" && setup.entry > setup.zone.high) ||
      (setup.entry !== undefined && setup.zone.type === "supply" && setup.side === "short" && setup.entry < setup.zone.low);

    let score = 55;

    if (zoneQualityMissing) {
      score -= 8;
      reasonsAgainst.push("Zone quality is not validated by structured quality data.");
    }

    if (!setup.zone.freshness || setup.zone.freshness !== "fresh") {
      score -= 12;
      reasonsAgainst.push("Zone freshness is not confirmed as fresh.");
    } else if (freshnessConflict) {
      score -= 6;
      reasonsAgainst.push("Freshness conflicts with touch count above zero.");
    } else {
      score += 8;
      reasonsFor.push("Zone is marked fresh.");
    }

    if (rejectionStrength === "weak") {
      score -= 15;
      reasonsAgainst.push("Rejection quality is weak or missing.");
    } else {
      score += rejectionStrength === "strong" ? 12 : 6;
      reasonsFor.push(`Rejection is marked ${rejectionStrength}.`);
    }

    if (tapeAlignment === "against") {
      score -= 18;
      reasonsAgainst.push("Tape alignment is against the setup.");
    } else if (tapeAlignment === "aligned") {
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

    if (setup.entry !== undefined && setup.zone.type === "demand" && setup.side === "long" && setup.entry > setup.zone.high) {
      score -= 5;
      reasonsAgainst.push("Entry is above the demand zone high, reducing location precision.");
    }

    if (setup.entry !== undefined && setup.zone.type === "supply" && setup.side === "short" && setup.entry < setup.zone.low) {
      score -= 5;
      reasonsAgainst.push("Entry is below the supply zone low, reducing location precision.");
    }

    if ((tapeAlignment === "neutral" || tapeAlignment === "unknown") && rejectionStrength !== "strong") {
      score = Math.min(score, 70);
    }

    if (zoneQualityMissing) {
      score = Math.min(score, 65);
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
          score: setup.zone.qualityScore ?? 3,
          notes: setup.zone.notes ?? "Zone quality needs explicit metrics from Pine."
        },
        freshness: {
          score: setup.zone.freshness === "fresh" ? (freshnessConflict ? 5 : 8) : setup.zone.freshness === "tested" ? 4 : 3,
          notes: freshnessConflict ? "Freshness conflicts with touch count." : setup.zone.freshness ?? "Freshness not supplied."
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
          score: rr ? (rr >= 3 ? 9 : rr >= 2 ? 8 : rr >= 1.5 ? 6 : 3) : 2,
          notes: rr ? `${rr}:1 derived or supplied risk/reward.` : "Risk/reward could not be derived."
        },
        marketStructure: {
          score: setup.marketStructure?.trend && setup.marketStructure.trend !== "unknown" ? 6 : 4,
          notes: setup.marketStructure?.notes ?? "Market structure context is limited."
        },
        chopVsImpulse: {
          score: 3,
          notes: "No explicit chop or impulse metric supplied."
        },
        executionClarity: {
          score: setup.entry && setup.stopLoss && setup.targets.length > 0 ? (impreciseEntry ? 5 : 7) : 3,
          notes: "Execution clarity depends on entry, stop, and target completeness."
        }
      },
      executionPlan: "Only consider execution if price retests the zone, rejection holds, tape is not against the trade, and risk/reward remains acceptable.",
      invalidation: "Invalidate if price accepts beyond the zone or the stop is reached before clean rejection.",
      summary: `${verdict.toUpperCase()} ${boundedScore}/100 - ${reasonsAgainst[0]}`
    });
  }
}
