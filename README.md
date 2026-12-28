# Adwuma Desk

A Ghana small-business registration desk built as five independent Open Agentic Web sites.

![Adwuma Desk](docs/adwuma-desk.png)

The desk asks four office sites what they need, checks each reply in code, and builds one plan with fees and sources. The office sites are demos based on public pages. They are not government sites, and they do not file a live application.

Live sites: [Adwuma Desk](https://adwuma-desk.apps.grok.bot/), [ORC](https://adwuma-desk.apps.grok.bot/offices/orc/), [GRA](https://adwuma-desk.apps.grok.bot/offices/gra/), [Assembly](https://adwuma-desk.apps.grok.bot/offices/assembly/), [SSNIT](https://adwuma-desk.apps.grok.bot/offices/ssnit/).

```mermaid
flowchart LR
  Desk[Adwuma Desk] --> ORC[ORC]
  Desk --> GRA[GRA]
  Desk --> Assembly[Assembly]
  Desk --> SSNIT[SSNIT]
```

Each site publishes its own manifest and network. The runtime runs in the browser. The desk asks an office only after the visitor agrees, and it sends business type, sector, district, and staff only. Fees and order come from the published requirements files. Name, phone, Ghana Card, and TIN stay in the browser. The default model path is a publisher-funded router. A visitor can also bring their own key.

## Usage

```bash
npm install
npm run build
npm start
```

Open `http://127.0.0.1:3000/`. Copy `.env.example` to `.env` if the local router should use a publisher key.

```bash
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
node conformance/check_site.mjs https://adwuma-desk.apps.grok.bot/
```

For a local server, add `--local-site` to the conformance check.

## Structure

```text
app/           Manifest, links, network, and router routes
conformance/   Stage 1 check entry point
docs/          Screenshot and design notes
public/        Desk pages, office pages, and the browser runtime
server/        Origin handling, session, and the model router
sites/         Published manifests and networks
src/           Plan, fees, privacy, and page code
vendor/        Conformance check and the runtime modules it imports
```

## License

Apache-2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).
