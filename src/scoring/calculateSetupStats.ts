import type { TradingViewSetup } from "../types/setup.js";

export function calculateRiskReward(setup: TradingViewSetup): number | undefined {
  if (setup.rr) {
    return setup.rr;
  }

  const target = setup.targets[0];

  if (setup.entry === undefined || setup.stopLoss === undefined || target === undefined) {
    return undefined;
  }

  const risk = setup.side === "long" ? setup.entry - setup.stopLoss : setup.stopLoss - setup.entry;
  const reward = setup.side === "long" ? target - setup.entry : setup.entry - target;

  if (risk <= 0 || reward <= 0) {
    return undefined;
  }

  return Number((reward / risk).toFixed(2));
}
