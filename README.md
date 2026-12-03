# Secret Maccabee

A Chanukah gift exchange. An organizer creates an exchange, generates a
revocable invitation link, and approves guests before drawing names. Each
approved guest uses their own private link to see only their recipient.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm test
npm run typecheck
npm run dev
```

Open http://127.0.0.1:4173. The app uses local SQLite in `.dev/`; stop the process and restart it to verify that an exchange persists. `npm run build` builds a Worker for Sites with D1 storage. To deploy your own instance, configure a Sites project in `.openai/hosting.json`.

## Code checks

- `npm run format` rewrites files with Prettier.
- `npm run lint` checks TypeScript, JavaScript, and React Hooks with ESLint.
- `npm run check` checks lint and formatting, then runs TypeScript and the tests.

Run `npm run check` before opening a PR. Generated files, local data, and the
checked-in SQL migrations are left alone by the formatter.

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

| Endpoint                                 | Access                                                       |
| ---------------------------------------- | ------------------------------------------------------------ |
| POST /api/exchanges                      | Create an exchange, subject to service limits                |
| GET /api/exchanges/:id                   | Valid invite link                                            |
| POST /api/exchanges/:id/participants     | Valid invite link; creates a pending request                 |
| GET /api/exchanges/:id/manage            | Organizer link                                               |
| POST /api/exchanges/:id/invite           | Organizer link; replaces any existing invite                 |
| POST /api/exchanges/:id/roster           | Organizer link; approve or remove a guest before the draw    |
| POST /api/exchanges/:id/draw             | Organizer link; approved guests only                         |
| GET /api/exchanges/:id/reveal            | Participant link; returns that guest's status and assignment |
| POST /api/exchanges/:id/organizer-link   | Current organizer link; replaces it                          |
| POST /api/exchanges/:id/participant-link | Current participant link; replaces it                        |
| POST /api/exchanges/:id/delete           | Organizer link; deletes the exchange and its guest records   |

## Release and security notes

The managed Sites preview is owner-only. Guests need access to the Site itself
before the app's links can work for them. Keep real credentials out of issue
reports, logs, and screenshots.

- Invite links expire after 30 days. Organizer and participant links expire
  after 180 days. Replacement invalidates the previous link immediately; save
  the new link before leaving. There is no recovery for a lost or expired link.
- After upgrading, old bare invitations stop working. Existing private links
  get 30 days from migration to rotate. Existing completed draws are preserved;
  guests in open exchanges still need organizer approval.
- Delete an old exchange from the organizer screen while the organizer link is
  valid. This removes the live exchange, participants, wish lists, and assignments.
  Managed backup retention is separate; expiration of a link is not deletion.
- The app uses temporary sitewide and per-exchange request counters in D1. It
  stores no IP addresses or link secrets in those counters. Before public
  launch, verify an independent guest journey and confirm edge-level abuse
  protection, request monitoring, and that authorization headers are redacted.

See the [glossary](GLOSSARY.md) and the [private link decision](docs/adr/0001-private-links.md).
