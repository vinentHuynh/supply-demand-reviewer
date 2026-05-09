# SND AI Reviewer — Agent Overview

## Purpose

Build an AI-assisted trade setup reviewer for futures trading.

Primary focus:

- ES
- NQ
- 5 minute timeframe

The system reviews supply/demand setups detected by Pine Script.

The AI acts as:

- setup scorer
- trade reviewer
- consistency filter
- journal assistant

The AI does NOT autonomously trade.

---

# Core Goals

- Detect setups automatically using Pine Script.
- Send setup data through TradingView webhooks.
- Review setups using AI.
- Return strict and objective scores.
- Send setup reviews to Discord.
- Save all setups for future analysis.
- Support multiple AI providers.

---

# Strategy Principles

Long setup:

- Demand cluster exists.
- Price taps demand/core.
- Bullish rejection forms.
- Tape aligns or is neutral.
- RR is acceptable.

Short setup:

- Supply cluster exists.
- Price taps supply/core.
- Bearish rejection forms.
- Tape aligns or is neutral.
- RR is acceptable.

---

# Scoring Rules

The AI should prioritize:

- cluster quality
- zone freshness
- rejection quality
- tape alignment
- RR
- chop vs impulse
- zone exhaustion
- clarity of execution

The AI must:

- be strict
- avoid hype
- list negatives first
- avoid fake certainty

---

# Architecture Summary

```txt
Pine Script
→ TradingView webhook
→ TypeScript backend
→ AI review
→ Discord alert
→ local storage
```

---

# Technical Direction

Preferred stack:

- TypeScript
- Node.js
- Express/Fastify
- Discord webhooks
- OpenAI initially
- Anthropic later
- Local hosting first

---

# Long-Term Vision

The project should become:

```txt
A disciplined AI-assisted discretionary trading review system.
```

Not:

```txt
An autonomous trading bot.
```

