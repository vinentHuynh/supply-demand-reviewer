import { env } from "../config/env.js";
import type { TradingViewSetup } from "../types/setup.js";
import type { SetupReview } from "../types/review.js";
import { LocalStrictProvider } from "./providers/localStrictProvider.js";
import { OpenAIReviewProvider } from "./providers/openaiProvider.js";
import type { SetupReviewProvider } from "./providers/provider.js";

function createProvider(): SetupReviewProvider {
  if (env.aiProvider === "openai" && env.openai.apiKey) {
    return new OpenAIReviewProvider({
      apiKey: env.openai.apiKey,
      model: env.openai.model
    });
  }

  return new LocalStrictProvider();
}

const provider = createProvider();

export async function reviewSetup(setup: TradingViewSetup): Promise<SetupReview> {
  return provider.reviewSetup(setup);
}

export function getReviewProviderName(): string {
  return `${provider.name}:${provider.model}`;
}
