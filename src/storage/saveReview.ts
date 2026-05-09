import { env } from "../config/env.js";
import type { ReceivedSetupEvent } from "../types/setup.js";
import type { SetupReview } from "../types/review.js";
import { appendJsonl } from "./jsonl.js";

export async function saveReceivedSetup(event: ReceivedSetupEvent): Promise<void> {
  await appendJsonl(env.storage.alertsPath, event);
}

export async function saveReview(event: ReceivedSetupEvent, review: SetupReview): Promise<void> {
  await appendJsonl(env.storage.reviewsPath, {
    ...event,
    review
  });
}
