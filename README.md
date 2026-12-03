# Secret Macabee

A Chanukah gift exchange. An organizer creates an exchange and shares its invitation. Guests join with a name and optional wish list, and each receives a private link. After the organizer draws names, each guest can open that link to see only their recipient.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm test
npm run typecheck
npm run dev
```

Open http://127.0.0.1:4173. The app uses local SQLite in `.dev/`; stop the process and restart it to verify that an exchange persists. `npm run build` builds a Worker for Sites with D1 storage. To deploy your own instance, configure a Sites project in `.openai/hosting.json`.

## Repository

```text
src/
  client/
    app/                    App shell, navigation, and base styles
    features/
      home/                 Landing page and create-exchange form
      exchange/
        join/               Join by invitation
        organizer/          Roster and draw
        reveal/             Private assignment
    shared/                 Reusable UI and browser helpers
  domain/                   Shared public HTTP types
  server/
    api.ts                  Routing and request error handling
    exchange/               Handlers, D1 queries, tokens, and drawing
  site.ts                   Worker shell and asset responses
db/                         SQL migrations
tests/                      Mirrors the tested paths in src/
  client/app/               Cross-feature UI flows
  client/features/          Feature behavior and links
  server/api.test.mjs       HTTP contract against SQLite
  site.test.ts              Worker shell and headers
```

Run `npm test` for the suite. For example, to work on the create form,
run `node --import tsx --test tests/client/features/home/CreateExchangeForm.test.tsx`.
The UI tests exercise public UI behavior in a simulated DOM; they do not
replace a real-device release check.

| Endpoint | Access |
| --- | --- |
| POST /api/exchanges | Create an exchange |
| GET /api/exchanges/:id | Read public exchange basics |
| POST /api/exchanges/:id/participants | Join an open exchange |
| GET /api/exchanges/:id/manage | Organizer link |
| POST /api/exchanges/:id/draw | Organizer link |
| GET /api/exchanges/:id/reveal | Participant link |

A private Sites deployment is an owner preview. It does not make invite links accessible to guests who cannot open the Site. Before opening this up for real exchanges, verify access with an independent guest, configure abuse limits, and establish retention, deletion, and lost-link recovery. This first version does not send email or support exclusions.

See the [glossary](GLOSSARY.md) and the [private link decision](docs/adr/0001-private-links.md).
