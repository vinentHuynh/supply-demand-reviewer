# Claude Context — SND AI Reviewer

## Project Summary

This repository contains an AI-assisted trade setup reviewer for futures trading.

Primary markets:

- ES
- NQ

Primary timeframe:

- 5 minute

The system uses Pine Script supply/demand detection and AI-assisted review.

The AI is intended to:

- score setups
- identify weaknesses
- improve consistency
- assist discretionary trading

The AI is NOT intended to:

- autonomously trade
- generate random trade ideas
- act as a black-box prediction system

---

# AI Review Style

The AI must:

- be strict
- avoid hype
- avoid emotional language
- avoid fake confidence
- explain reasons against first
- provide structured reasoning

The AI should evaluate:

- zone quality
- freshness
- rejection quality
- tape alignment
- RR
- market structure
- chop vs impulse
- execution clarity

---

# Project Architecture

```txt
Pine Script detection
→ TradingView webhook
→ TypeScript backend
→ AI review
→ Discord notification
→ local storage
```

---

# Technical Stack

Current direction:

- TypeScript backend
- Node.js
- Express/Fastify
- OpenAI initially
- Anthropic support later
- Discord notifications
- Local hosting

Future additions:

- dashboard
- chart rendering
- candle enrichment
- model comparisons
- analytics

---

# Important Constraints

- Structured data is the primary source of truth.
- Chart images are supplemental context.
- The system should remain modular.
- AI providers should be swappable.
- Avoid overengineering early.
- Prioritize reliability and consistency.

---

# Development Priorities

Priority order:

1. TradingView webhook pipeline
2. Discord integration
3. AI scoring
4. Structured setup validation
5. Candle enrichment
6. Chart rendering
7. Dashboard and analytics

---

# Final Objective

Create a reliable AI-assisted setup reviewer that improves discretionary trading consistency over time through structured review, journaling, and analytics.

