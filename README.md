# Adwuma Desk

Adwuma Desk is an open agentic website for someone starting a small business in Ghana. It asks four office desks what they need, checks each answer against that office’s published `requirements.json`, and builds one ordered plan with fees and source links.

The office desks are demos modelled on public pages. They are not government sites, and they never call a live filing API.

## What is here

- `/` Adwuma Desk, the caller
- `/offices/orc/` ORC Registrar desk
- `/offices/gra/` GRA TIN desk
- `/offices/assembly/` District Assembly Permit desk
- `/offices/ssnit/` SSNIT employer desk
- `/router/v1` publisher-funded OpenAI-compatible router

Each desk publishes `agent-manifest.json`, a network file, `links.json`, `requirements.json`, the reference runtime, and a bridge so another Open Agentic Web site can call it.

## Privacy

The form can hold a name, phone, Ghana Card number and TIN. Those values stay in the browser. Office requests carry only business type, sector, district and whether there is staff. The “What was shared” panel shows the exact outbound text.

## Inference

The default router is publisher-funded (`publisher_funded: true`, `mock: false`). It reads `GROQ_API_KEY` first and, unless `GROQ_MODEL` is set, calls Groq free-tier models: `openai/gpt-oss-120b`, then `openai/gpt-oss-20b` and `qwen/qwen3.8-27b`. If Groq is not configured, or every Groq model fails, it falls back to `OPENROUTER_API_KEY` and the OpenRouter free chain. If no publisher key is set, every free model fails, or the allowance is used up, the router returns HTTP 200 with a message telling the visitor to add their own key. BYOK uses `https://openrouter.ai/api/v1` by default. The settings panel also offers Groq at `https://api.groq.com/openai/v1`, Otari, OpenAI, Anthropic and a custom OpenAI-compatible URL.

## Run

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:3000/`.

```bash
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run check:conformance
```

## Sources

Fees and papers come from official pages checked on 26 December 2026, including [ORC fees](https://orc.gov.gh/fees.php), [GRA TIN](https://gra.gov.gh/tin/), [AMA BOP](https://ama.gov.gh/bop.php) and [SSNIT employers](https://www.ssnit.org.gh/become-an-employer/). If a fee could not be read from an official schedule, the plan marks it not confirmed.

The reference runtime is vendored from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) under Apache-2.0. See `NOTICE` and `public/runtime/LICENSE.txt`.
