import type { TradingViewSetup } from "../../types/setup.js";
import type { SetupReview } from "../../types/review.js";

export interface SetupReviewProvider {
  readonly name: string;
  readonly model: string;
  reviewSetup(setup: TradingViewSetup): Promise<SetupReview>;
}
