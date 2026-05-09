import type { SetupReview } from "../types/review.js";
import type { ReceivedSetupEvent } from "../types/setup.js";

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

export function buildDiscordPayload(event: ReceivedSetupEvent, review: SetupReview) {
  const { setup } = event;
  const title = `${setup.symbol} ${setup.timeframe} ${setup.side.toUpperCase()} ${review.verdict.toUpperCase()} (${review.score})`;

  return {
    username: "SND Reviewer",
    embeds: [
      {
        title,
        color: colorForVerdict(review.verdict),
        timestamp: review.reviewedAt,
        fields: [
          {
            name: "Reasons Against",
            value: truncate(review.reasonsAgainst.map((reason) => `- ${reason}`).join("\n"))
          },
          {
            name: "Reasons For",
            value: truncate(review.reasonsFor.length ? review.reasonsFor.map((reason) => `- ${reason}`).join("\n") : "- None supplied")
          },
          {
            name: "Execution Plan",
            value: truncate(review.executionPlan)
          },
          {
            name: "Invalidation",
            value: truncate(review.invalidation)
          }
        ],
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
