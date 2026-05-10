import { env } from "../config/env.js";
import type { TradingViewSetup } from "../types/setup.js";
import type { SetupReview } from "../types/review.js";
import { LocalStrictProvider } from "./providers/localStrictProvider.js";
import { OpenAIReviewProvider } from "./providers/openaiProvider.js";
import type { SetupReviewProvider } from "./providers/provider.js";

export interface ReviewSetupResult {
  review: SetupReview;
  warnings: string[];
}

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
const localFallbackProvider = new LocalStrictProvider();

export async function reviewSetup(setup: TradingViewSetup): Promise<SetupReview> {
  return provider.reviewSetup(setup);
}

export async function reviewSetupWithFallback(setup: TradingViewSetup): Promise<ReviewSetupResult> {
  try {
    return {
      review: await provider.reviewSetup(setup),
      warnings: []
    };
  } catch (error) {
    if (provider.name === localFallbackProvider.name) {
      throw error;
    }

    const message = error instanceof Error ? error.message : "Primary AI provider failed";

    return {
      review: await localFallbackProvider.reviewSetup(setup),
      warnings: [`Primary AI provider failed; used local fallback review. ${message}`]
    };
  }
}

export function getReviewProviderName(): string {
  if (provider.name === localFallbackProvider.name) {
    return `${provider.name}:${provider.model}`;
  }

  return `${provider.name}:${provider.model} with ${localFallbackProvider.name}:${localFallbackProvider.model} fallback`;
}
