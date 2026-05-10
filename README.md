# Supply Demand Reviewer

Local TypeScript backend for reviewing TradingView supply/demand setup alerts.

## Run Locally

```bash
npm install
npm run dev
```

The server listens on `http://localhost:8787` by default.

## Endpoints

- `GET /health`
- `POST /webhooks/tradingview`

## Webhook Auth

Set `WEBHOOK_SECRET` in `.env` and append `?token=<secret>` to the TradingView webhook URL. When unset, the endpoint is open (dev only).

Duplicate alerts within `WEBHOOK_DEDUPE_MS` (default 10 min) are dropped. Dedupe uses `alertId` if provided, otherwise a sha256 of the payload.

## TradingView Alert Payload

Use JSON in the alert message. Example:

```json
{
  "symbol": "ES",
  "timeframe": "5m",
  "side": "long",
  "zone": {
    "type": "demand",
    "high": 5320.25,
    "low": 5316.75,
    "freshness": "fresh",
    "touchCount": 0
  },
  "entry": 5321,
  "stopLoss": 5315.5,
  "targets": [5332],
  "rr": 2,
  "rejection": {
    "strength": "moderate",
    "notes": "Closed back above demand after tap"
  },
  "tape": {
    "alignment": "neutral",
    "notes": "No strong contradiction"
  },
  "marketStructure": {
    "trend": "up",
    "notes": "Higher low forming after impulse"
  }
}
```

Reviews are appended to `data/reviews.jsonl`. Raw accepted webhook payloads are appended to `data/alerts.jsonl`.

## Pine Script

The copied TradingView script lives at `pine/snd-ai-reviewer.pine`.

Use TradingView's alert condition:

```txt
Any alert() function call
```

Set the webhook URL to:

```txt
http://<your-public-tunnel>/webhooks/tradingview
```

The script sends structured JSON for cluster taps, cluster rejections, cluster breaks, and confirmed LONG/SHORT signals.
