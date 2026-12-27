# Adwuma Desk

Adwuma Desk is a Ghana small-business registration desk built as five independent Open Agentic Web sites. The main desk asks the four office sites what they need, checks each reply against that office's published requirements, and builds one ordered plan with fees and source links.

The office sites are demos based on public pages. They are not government sites, and they do not call a live filing API.

## Live sites

- [Adwuma Desk](https://adwuma-desk.apps.grok.bot/)
- [ORC Registrar](https://adwuma-desk.apps.grok.bot/offices/orc/)
- [GRA TIN](https://adwuma-desk.apps.grok.bot/offices/gra/)
- [District Assembly Permit](https://adwuma-desk.apps.grok.bot/offices/assembly/)
- [SSNIT employer](https://adwuma-desk.apps.grok.bot/offices/ssnit/)

## Architecture

Each site publishes MVP Profile 0.3 conforming manifests, a network file, and `links.json`. The reference runtime runs in the browser. After the visitor agrees, the desk delegates to an office site as a peer and sends only business type, sector, district, and whether there is staff.

Fees and the step order are computed in code from the published `requirements.json` files. A model reply that disagrees with those files is marked, not trusted.

Name, phone, Ghana Card number, and TIN stay in the browser. The "What was shared" panel shows the exact outbound text.

The default model path is a publisher-funded OpenAI-compatible router at `/router/v1`. If that allowance is unavailable, the visitor can add their own key.

## Run locally

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:3000/`. Copy `.env.example` to `.env` if you want the local router to use a publisher key.

```bash
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Official conformance check against the live desk:

```bash
node conformance/check_site.mjs https://adwuma-desk.apps.grok.bot/
```

The same check can be run against a local server with `--local-site`.

## License

Apache-2.0. Copyright 2026 Herbert Brako Bempong. See `LICENSE` and `NOTICE`.
