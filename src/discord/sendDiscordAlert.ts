import type { SetupReview } from "../types/review.js";
import type { ReceivedSetupEvent } from "../types/setup.js";
import { calculateRiskReward } from "../scoring/calculateSetupStats.js";

function colorForVerdict(verdict: SetupReview["verdict"]): number {
  if (verdict === "pass") {
    return 0x2f855a;
  }

  if (verdict === "watch") {
    return 0xd69e2e;
  }

  return 0xc53030;
}

function truncate(value: string, maxLength = 1000): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

function formatList(items: string[], maxItems: number, emptyText: string): string {
  const selected = items.slice(0, maxItems);

  if (selected.length === 0) {
    return `- ${emptyText}`;
  }

  return selected.map((item) => `- ${item}`).join("\n");
}

function formatScorecard(review: SetupReview): string {
  const { checklist } = review;

  return [
    `Zone ${checklist.zoneQuality.score}/10 | Fresh ${checklist.freshness.score}/10 | Reject ${checklist.rejectionQuality.score}/10 | Tape ${checklist.tapeAlignment.score}/10`,
    `RR ${checklist.riskReward.score}/10 | Structure ${checklist.marketStructure.score}/10 | Chop ${checklist.chopVsImpulse.score}/10 | Exec ${checklist.executionClarity.score}/10`
  ].join("\n");
}

function formatPrice(value: number | undefined): string {
  return value === undefined ? "n/a" : value.toString();
}

function formatTargets(targets: number[]): string {
  if (targets.length === 0) {
    return "TP n/a";
  }

  return targets.map((target, index) => `TP${index + 1} ${formatPrice(target)}`).join(" | ");
}

function formatTradeLevels(setup: ReceivedSetupEvent["setup"]): string {
  const riskReward = setup.rr ?? calculateRiskReward(setup);
  const riskRewardText = riskReward ? ` | RR ${riskReward}:1` : "";

  return [
    `Entry ${formatPrice(setup.entry)} | SL ${formatPrice(setup.stopLoss)} | ${formatTargets(setup.targets)}${riskRewardText}`,
    `Zone ${formatPrice(setup.zone.low)}-${formatPrice(setup.zone.high)}`
  ].join("\n");
}

export function buildDiscordPayload(event: ReceivedSetupEvent, review: SetupReview) {
  const { setup } = event;
  const title = `${setup.symbol} ${setup.timeframe} ${setup.side.toUpperCase()} | ${review.verdict.toUpperCase()} ${review.score}/100`;

  return {
    username: "SND Reviewer",
    embeds: [
      {
        title,
        color: colorForVerdict(review.verdict),
        timestamp: review.reviewedAt,
        fields: [
          {
            name: "Decision",
            value: truncate(review.summary)
          },
          {
            name: "Scorecard",
            value: formatScorecard(review)
          },
          {
            name: "Trade Levels",
            value: formatTradeLevels(setup)
          },
          {
            name: "Main Issues",
            value: truncate(formatList(review.reasonsAgainst, 3, "No major issue supplied."))
          },
          {
            name: "Supports",
            value: truncate(formatList(review.reasonsFor, 2, "None supplied."))
          },
          {
            name: "Trigger Required",
            value: truncate(review.executionPlan)
          },
          {
            name: "Invalidation",
            value: truncate(review.invalidation)
          }
        ],
        ...(setup.imageUrl ? { image: { url: setup.imageUrl } } : {}),
        footer: {
          text: `${review.provider}:${review.model} | ${event.id}`
        }
      }
    ]
  };
}

export async function sendDiscordAlert(webhookUrl: string | undefined, event: ReceivedSetupEvent, review: SetupReview): Promise<boolean> {
  if (!webhookUrl) {
    return false;
  }

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(buildDiscordPayload(event, review))
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Discord webhook failed with ${response.status}: ${body}`);
  }

  return true;
}
