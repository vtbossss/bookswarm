# Backend (`services/api`)

The FastAPI backend. It makes every Sarvam call and stores the journal.

```text
api/
├── app/
│   ├── api/routes/     Endpoints. No logic
│   ├── services/       Product rules: journal entries, recaps
│   ├── clients/        Sarvam calls, and nowhere else
│   ├── repositories/   Save and load data
│   ├── schemas/        Request and response shapes
│   ├── prompts/        Text sent to the model, kept apart from the code
│   └── core/           Settings, errors and logging
├── dashboard/          What our private dashboard shows
├── scripts/            Helpers for laptops. Not on the live server
└── tests/              Mirrors the app folder
```

## Rules

- A layer never imports from one above it: routes, then services, then clients
  and repositories.
- Read settings from environment variables, in `core` only.
- Tests and laptops use a fake Sarvam with ready-made answers, so they are free and work
  offline. Only `make api-real` and the live server call the real one.
- Do not log recordings, transcripts, takeaways, tokens or keys. `core/logs.py` leaves out
  error messages and searches, because they can hold these.
- Find the database only through `DATABASE_URL`, and use it only in `repositories`.
- Do not store recordings in the database.
- Each `/v1` request and each Sarvam call leaves a row of numbers in the database, for our
  private dashboard. Never add content to them. A new kind of Sarvam call goes through `_post`
  in `clients/sarvam.py`, which notes it by itself.
- The dashboard's database login can read only those rows. `app/dashboard_login.py` sets it up,
  and a test fails if it can open any other table.
- `MAX_RECORDING_SECONDS` sets the longest recording we take. Change it together with the
  [API contract](../../docs/api-contract.md) and the app.
- Daily limits protect our Sarvam credits. `DAILY_SPEECH_SECONDS_PER_READER` is 600,
  `DAILY_SPEECH_SECONDS` for everyone together is 3600, and `DAILY_GUESTS_PER_ADDRESS` is 100.
  Setting a speech limit to 0 turns speech off. Calls to the fake Sarvam are not counted. New
  guests are counted in memory, so run only one backend process.
- A browser may call the backend only from the addresses in `WEB_ORIGINS`, with commas
  between. On a laptop that is `http://localhost:8081`. On the server, set it in the
  environment.

## Setup

Run these from the top folder. You need Docker, but not Python or Postgres.

| Command | What it does |
|---|---|
| `make setup` | Build everything, once |
| `make api-dev` | Start the backend and database |
| `make api-real` | The same, with the real Sarvam. Uses credits |
| `make api-fake answer=busy` | The fake Sarvam fails on purpose. Run it without `answer` to see the choices |
| `make dashboard` | Open our private dashboard: credits, errors, speed and use. The first time downloads about 2 GB |
| `make api-check` | Style, types and tests |
| `make api-fix` | Fix style |
| `make api-add name=httpx` | Add a Python library |
| `make db-migration name=add_books` | Create a database change |
| `make api-client` | Update the app's TypeScript client after an API change |

`make help` lists the rest. New here? Start with
[Getting started](../../docs/getting-started.md).

Today the backend is only a base: one `/health` page and its tests.
