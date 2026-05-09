# SND AI Reviewer — Detailed Build Plan

## Project Goal

Build a locally hosted AI-assisted trade setup reviewer for futures trading.

Primary markets:

- ES
- NQ

Primary timeframe:

- 5 minute

The system is designed to:

1. Detect potential supply/demand setups using Pine Script.
2. Send structured setup data through TradingView webhooks.
3. Process and enrich the setup data in a local TypeScript backend.
4. Use AI models to review and score the setup.
5. Send trade reviews to Discord.
6. Save all setups and outcomes for long-term analysis.

The system is NOT intended to:

- Automatically place trades.
- Fully automate trading decisions.
- Predict markets without a defined strategy.
- Replace discretionary judgment.

The AI acts as a:

- setup reviewer
- consistency filter
- trade journal analyzer
- strict second opinion

---

# Core Philosophy

The strategy already defines the edge.

AI should:

- enforce consistency
- identify weaknesses
- compare setups objectively
- reduce emotional trading
- score setup quality

AI should NOT:

- invent market narratives
- act autonomously
- override the strategy
- become a black-box trading system

Structured market data is the source of truth.

Rendered chart images are supplemental context.

---

# High-Level Architecture

```txt
TradingView Pine SND Engine
        ↓
TradingView Alert
        ↓
Webhook POST Request
        ↓
Local TypeScript Backend
        ↓
Validate + Enrich Setup Data
        ↓
Optional Chart Renderer
        ↓
AI Model Review
        ↓
Discord Alert
        ↓
Local Database / JSONL Storage
```

---

# Recommended Tech Stack

## Frontend (Future)

- Next.js
- React
- TypeScript
- TailwindCSS

## Backend

- Node.js
- TypeScript
- Express or Fastify

## AI Providers

Model-agnostic design.

Initial:

- OpenAI GPT

Future:

- Claude Sonnet
- Side-by-side comparisons

## Storage

Initial:

- JSONL files

Future:

- PostgreSQL
- Supabase

## Notifications

Initial:

- Discord webhook

Future:

- Dashboard
- SMS
- Email

## Local Development

- ngrok or cloudflared
- dotenv
- tsx / nodemon

---

# Repo Structure

```txt
snd-ai-reviewer/
  src/
    server.ts

    routes/
      tradingviewWebhook.ts

    ai/
      reviewSetup.ts

      providers/
        openaiProvider.ts
        anthropicProvider.ts

      prompts/
        setupReviewPrompt.ts

    discord/
      sendDiscordAlert.ts

    marketData/
      fetchCandles.ts

      providers/
        placeholderProvider.ts

    scoring/
      calculateSetupStats.ts

    chart/
      renderChart.ts

    storage/
      saveReview.ts

    types/
      setup.ts
      review.ts

  data/
    reviews.jsonl

  .env
  package.json
  tsconfig.json
```

---

# Development Phases

## Phase 1 — Webhook + Discord

Goal:

```txt
TradingView alert → local server → Discord message
```

Tasks:

- create Express/Fastify server
- create webhook endpoint
- validate webhook payload
- save payload locally
- send Discord message

---

## Phase 2 — AI Review

Goal:

```txt
TradingView alert → AI score → Discord review
```

Tasks:

- integrate OpenAI
- build strict prompt
- enforce JSON output
- parse and validate review
- send formatted review to Discord

---

## Phase 3 — Pine Enhancements

Goal:

Improve alert quality.

Tasks:

- add zone metrics
- add touch counts
- add rejection metrics
- add RR calculations
- add tape state

---

## Phase 4 — Market Data Enrichment

Goal:

Attach recent candle history.

Tasks:

- select market data provider
- fetch 100–200 candles
- calculate additional metrics
- attach candle context to AI

Potential providers:

- Tradovate
- Databento
- Polygon
- Rithmic
- CQG
- Interactive Brokers

---

## Phase 5 — Chart Rendering

Goal:

Generate clean chart images.

Tasks:

- render candles
- draw supply/demand zones
- draw entry/stop/target
- export image
- attach image to AI request

---

## Phase 6 — Dashboard

Goal:

Create setup review dashboard.

Features:

- setup history
- score history
- chart images
- filtering
- model comparison
- outcome tracking
- analytics

