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

The default router is publisher-funded (`publisher_funded: true`, `mock: false`). It reads `OPENROUTER_API_KEY` on the server and, unless `OPENROUTER_MODEL` is set, calls OpenRouter free models: `openrouter/free`, then `z-ai/glm-5.3:free`, `prime-intellect/intellect-4:free` and `nvidia/nemotron-3.5-lightning:free`. Those routes are $0 and need no credit balance. If the key is missing, every free model fails, or the allowance is used up, the router returns HTTP 200 with a message telling the visitor to add their own key. BYOK uses `https://openrouter.ai/api/v1`, which is a different URL from the default router.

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
