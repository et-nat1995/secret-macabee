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

- `src/client/`: responsive React interface
- `src/server/`: HTTP API and drawing rules
- `db/`: SQL migrations
- `tests/`: browser-facing React behavior, database-backed API behavior, and Worker response checks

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
