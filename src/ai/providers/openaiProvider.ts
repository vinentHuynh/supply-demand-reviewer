import OpenAI from "openai";
import { buildSetupReviewMessages } from "../prompts/setupReviewPrompt.js";
import type { SetupReviewProvider } from "./provider.js";
import { ReviewPayloadSchema, SetupReviewSchema } from "../../types/review.js";
import type { TradingViewSetup } from "../../types/setup.js";

export class OpenAIReviewProvider implements SetupReviewProvider {
  readonly name = "openai";
  readonly model: string;

  private readonly client: OpenAI;

  constructor(options: { apiKey: string; model: string }) {
    this.model = options.model;
    this.client = new OpenAI({ apiKey: options.apiKey });
  }

  async reviewSetup(setup: TradingViewSetup) {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: buildSetupReviewMessages(setup)
    });

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      throw new Error("OpenAI returned an empty review response");
    }

    const parsed: unknown = JSON.parse(content);
    const payload = ReviewPayloadSchema.parse(parsed);

    return SetupReviewSchema.parse({
      ...payload,
      provider: this.name,
      model: this.model,
      reviewedAt: new Date().toISOString()
    });
  }
}
