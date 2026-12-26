# Backend plan

> **Only the backend lead and their agent edit this file.** Frontend agent: read it,
> and put anything you need in your own plan. The rules are in [README.md](README.md).

**Covers:** `services/api`, the database, Sarvam AI calls, `packages/api-client`
(generated from our API) and the server.

## Where we are

- **Updated:** Dec 27, 2026
- **Phase 0:** local setup is ready, the API is agreed, errors have one format,
  guests can start, and the web app can call us. A fake Sarvam keeps daily work free, and
  logs leave out private words. Left, with the frontend lead: a fresh setup (0.20)
- **Working on:** phase 1. Recordings up to 3 minutes work with the fake Sarvam, which can
  also fail on purpose. Each request and Sarvam call leaves a row of numbers, and
  `make dashboard` shows them on a laptop. The reader's settings work too (1.8). Daily limits
  now protect our Sarvam credits, so the backend can go online. Next: the server (1.9)
- **Started early, for hackathon Checkpoint 2:** `POST /v1/transcripts` (1.8). It needs
  a reader's token. It worked with the real Sarvam on a computer-made Hindi M4A clip and on
  QuickTime recordings from a Mac. That was before we converted and split recordings, so
  test again with a phone, Chrome and one over 30 seconds (1.3)
- **Works on `main`:** `make setup` and `make dev` start the backend and database. It has
  `/health`, `POST /v1/readers`, `GET /v1/me`, `PATCH /v1/me` and `POST /v1/transcripts`
- **Blocked by:** nothing

## Need from the other side

- [x] Agree on the API. Done on Dec 26, see the [API contract](../api-contract.md).
- [ ] A yes to 1 minute for each recording, instead of 3. People can record as many times as
      they like in one reading session. The [API contract](../api-contract.md) and the talk
      screen (1.5 in the frontend plan) still say 3, and change after the yes. Switch the app
      and the backend together, so nobody speaks for 2 minutes and is then refused.
- [ ] A yes to this: a new reading session starts by itself when the last entry for that book
      is more than 3 hours old. No button. The app and the recap group entries the same way.
- [ ] A yes to this: nobody picks a language before they speak. Language and script start on
      Automatic. Blurt follows the language they speak, and shows text the way Sarvam writes it.
      Anyone can choose a language or script later in Settings, and go back to Automatic. For
      the app, that means no language picker on first use (1.9 and 4.6 in the frontend plan),
      and an Automatic choice in Settings (4.13). For the [API contract](../api-contract.md), it
      means adding to `/v1/me`: `null` is Automatic, and a setting left out of `PATCH` stays as
      it was. Our two endpoints already work this way.
- [ ] Test recordings made by the app, from Android and from Chrome: one of about 10 seconds
      and one of about 50 seconds each. Send them privately, never through this repo.
- [ ] The web app's address once it is hosted, so the API can allow it.
- [ ] A yes to `daily_limit` also meaning "too many new guests from this internet address
      today". The [API contract](../api-contract.md#error-codes) says only "Too many AI calls
      today". The app shows the message either way.
- [x] One more error code, `server_error`, for when the backend itself breaks. Agreed on
      Dec 26.
- [ ] Lint, types and a `make` command for everything on the app side, in
      `apps/client/Makefile`. Please add this to the frontend plan. Suggested commands:
      `app-setup`, `app-dev`, `app-web`, `app-android`, `app-check`, `app-lint`, `app-fix`,
      `app-test`, `app-build-web` and `app-build-android`. The root commands `make setup`,
      `make dev`, `make check`, `make fix` and `make test` will call the matching `app-`
      ones. Suggested tools: ESLint with the Expo rules, Prettier, and strict TypeScript.
- [ ] The app steps in `docs/getting-started.md`: Node, the web app, and running on an
      Android phone. The app keeps running outside Docker.

## Ready for the other side

- `GET /health`, and a typed client for it in `packages/api-client`.
- `POST /v1/readers` gives a new guest a `reader_id` and a `token`, with status 201. The token
  is shown only once, so save it straight away. We cannot show it again.
- `GET /v1/me` gives the reader's `language` and `script`, with the token. Both start as `null`,
  which means Automatic. `PATCH /v1/me` changes one or both, and gives back both. Leave one out
  to keep it, or send `null` to go back to Automatic. A wrong value gives `invalid_input`, and
  nothing changes. The client lists the 11 languages it takes. For now the settings are only
  saved: script starts to change text in phase 2, and language changes the recap in phase 3.
- `POST /v1/transcripts` turns a recording of up to 3 minutes into `text` and `language`. Send
  it as a form file called `audio`, with the token. On a laptop it gives ready-made answers in
  five languages, so it is free. `make api-real` uses the real Sarvam.
- Daily limits: 10 minutes of speech for each reader, and 60 minutes for everyone together. Over
  that, `POST /v1/transcripts` gives `daily_limit` with status 429, and `retry` is false. Show
  the message, and keep the recording. A new day starts at midnight in India. The fake Sarvam is
  not counted. `POST /v1/readers` gives the same code after 100 new guests from one internet
  address in a day.
- `make api-fake answer=slow` shows what the app does when Sarvam fails. It also takes
  `silence`, `busy`, `unreachable` and `no_credits`. `make dev` goes back to normal.
- The web app can call us from `http://localhost:8081`, with the token. The live address goes
  into `WEB_ORIGINS` once we know it.
- One error format, as in the [API contract](../api-contract.md#rules-for-every-endpoint).
  In the client it is the `ErrorResponse` type. If the backend itself breaks, the code is
  `server_error`, and `retry` is true.
- The root `make` commands call `apps/client/Makefile` as soon as it exists. It needs
  `app-setup`, `app-dev`, `app-check`, `app-fix` and `app-test`.

Each new endpoint is listed here when it works on `main`.

## How it fits together

```text
App  ->  Caddy (HTTPS)  ->  FastAPI  ->  Postgres
                                     ->  Sarvam AI: Saaras, Sarvam 105B, Bulbul
                                     ->  Open Library
```

- Layers and rules: [architecture](../architecture.md)
- Sarvam pages and limits: [Sarvam docs guide](../sarvam/README.md). Open the live page
  before writing each call.
- Server: [decision 2](../decisions/0002-postgres-in-docker.md)

## Commands

All in `services/api/Makefile`, and available from the root. They run inside Docker, so
nobody needs Python or Postgres on their laptop. The shared rules are in
[README.md](README.md#easy-setup-docker-make-and-one-config-step).

| Command | What it does | Phase |
|---|---|---|
| `make api-setup` | Build the backend image and prepare the database | 0 |
| `make api-dev` | Start the database and the backend, and reload on every change | 0 |
| `make api-check` | Style, types and tests, the same as GitHub | 0 |
| `make api-lint` | Style and types only | 0 |
| `make api-fix` | Fix style automatically | 0 |
| `make api-real` | Start the backend with the real Sarvam. Uses credits | 0 |
| `make api-fake answer=...` | Make the fake Sarvam fail: silence, busy, slow, unreachable or no_credits | 1 |
| `make api-test` | Tests, with a fake Sarvam, so free and offline | 0 |
| `make db-up`, `make db-down` | Start or stop Postgres. Data stays | 0 |
| `make db-migrate` | Bring the database up to date | 0 |
| `make db-migration name=...` | Create a new migration | 0 |
| `make db-shell` | Look inside the local database | 0 |
| `make api-add name=...`, `make api-lock` | Add a Python library, or refresh the locked versions | 0 |
| `make api-build` | Build the image the live server uses | 0 |
| `make api-client` | Generate `packages/api-client` from the API | 0 |
| `make api-try-audio file=...` | Send one recording to the real Sarvam and print the text. Uses credits | 1 |
| `make api-samples` | Run the sample transcripts through the real prompts. Uses credits | 2 |
| `make dashboard` | Open our private dashboard, with your own numbers or made-up ones. `on=server` for live numbers comes with 1.9 | 1 |
| `make deploy` | Put the current `main` on the server | 1 |
| `make rollback` | Go back to the last version | 5 |
| `make backup`, `make restore file=...` | Back up or restore the live database. Restore asks first | 5 |
| `make server-logs`, `make server-status` | See how the server is doing | 1 |

**Lint and types:** Ruff for style and formatting, and mypy for types. Both must pass with
no warnings before a pull request is merged.

## API proposal

Agreed on Dec 26 and moved to the [API contract](../api-contract.md). Change it there, not
here, and only after both leads agree.

### Error codes

Moved to the [API contract](../api-contract.md#error-codes).

## Using few Sarvam credits

Our credits are limited, so every call has to earn its place. Prices are on
[Sarvam's pricing page](https://docs.sarvam.ai/api/getting-started/pricing).

- **Fake by default.** Tests, GitHub checks and daily work use a fake Sarvam. Make a real call
  only after your person says yes. Send one short clip, and reuse its saved answer.
- **Refuse first.** Check a recording's length and size before sending it.
- **Never pay twice.** One call for each job. The same recording sent again gets the saved
  answer. We try again by ourselves only if Sarvam cannot have done the work.
- **Save and replay.** Speech is the most expensive step. Keep recaps short and save each one.
  Make a new one only when someone opens the book and the journal has changed since the last.
- **Send less.** Sarvam 105B gets only the text it needs, with reasoning off, because reasoning
  is billed as output.
- **Know where credits go.** Record how much each call used, never what was in it.
- **Limits before links.** No public link calls Sarvam until the daily limits work. Today they
  allow 60 minutes of speech a day in all, which is about ₹30.

The tasks are 0.8, 1.6, 1.11, 1.13, 2.3, 2.5, 2.10, 3.5 to 3.7, 5.8 and 5.12.

## Seeing how Blurt is doing

A private dashboard, only for the two leads. It answers four questions:

| Question | What it shows |
|---|---|
| Are we running out of credits? | Estimated rupees, today and over the last 30 days, for speech, takeaways and recaps |
| Is anything broken? | Errors by code, and how often Sarvam is busy, slow or down |
| Is it fast enough? | How long each step takes: the usual time and the slowest |
| Is anyone using it? | New guests, active readers, recordings and recaps each day, and which languages |

- **How:** the backend saves one small row for each request and each Sarvam call. Grafana, in
  Docker next to the database, draws the charts, so we build no pages. The charts are files in
  this repo, so they never name an unreleased model.
- **Only for us:** it has no public address, and its port is open only inside the server.
  `make dashboard` reaches it through your own login to the server.
- **Never what readers said:** Grafana gets its own database login, which can only read the
  usage rows. It cannot open journals or books.
- **Not kept for long:** rows are deleted after 30 days.
- **Never in the way:** if saving a row fails, the reader still gets their answer.
- **Limits:** rupees are our own estimate, and Sarvam's dashboard has the real balance. It does
  not show crashes inside the app.
- **Prices** are at the bottom of `services/api/dashboard/blurt.json`. We checked them on Dec 27,
  2026. Change them there if Sarvam's change.
- **On the server:** Grafana needs about 400 MB of memory and 2 GB of disk. Leave out
  `sample-datasource.yaml`, so nobody mistakes made-up numbers for real ones.

The tasks are 1.11 to 1.13, 5.5 and 5.13. If time is short, do 1.11 and 1.12 and leave the
rest: numbers we do not record now are lost, but charts can come any time.

## Database

| Table | Columns |
|---|---|
| `readers` | `id`, `token_hash`, `language`, `script`, `created_at` |
| `books` | `id`, `reader_id`, `title`, `author`, `cover_url`, `catalogue_id`, `last_read_at`, `created_at` |
| `entries` | `id`, `book_id`, `client_id`, `chapter`, `language`, `transcript`, `takeaways` (JSON), `mood`, `source` (voice or typed), `created_at`, `edited_at` |
| `recaps` | `id`, `book_id`, `scope`, `language`, `text_spoken`, `text_shown`, `audio_path`, `seconds`, `made_from` (entry IDs), `created_at` |
| `speech_use` | `day`, `who` (a reader's ID, or "everyone"), `seconds`. For the daily limits. Old days are deleted |
| `requests` | `id`, `reader_id`, `endpoint`, `status`, `error_code`, `milliseconds`, `created_at` |
| `sarvam_calls` | `id`, `reader_id`, `job` (speech, takeaways or recap), `model`, `fake`, `language`, `unit` (seconds, characters or tokens), `amount_in`, `amount_out` (tokens only, because they cost more), `result`, `milliseconds`, `created_at` |

- One book per `catalogue_id` for each reader, and one entry per `client_id` for each book.
- Voice recordings are never saved. They are deleted as soon as the text is ready.
- Recap audio is a file on the server's disk, not in the database.
- Changing or deleting an entry deletes the recaps made from it.
- `requests` and `sarvam_calls` hold numbers and names of things, never content. Only the
  dashboard reads them. `endpoint` is the pattern, such as `/v1/books/{id}`, not the real
  address.

---

# Phase 0: Set up

**Done when:** the app can reach the backend and get a reader, on both laptops, after only
`make doctor`, `make setup` and `make dev`.

**Local setup**

- [x] 0.1 Agree on the API with the frontend lead, and move it into the
      [contract](../api-contract.md)
- [x] 0.2 FastAPI project, with Ruff and mypy set up from the first file
- [x] 0.3 `Dockerfile` for the backend, used on laptops, on GitHub and on the server
- [x] 0.4 `compose.yaml` for laptops: Postgres and the backend. Code changes reload by
      themselves, data survives a restart, and the backend waits until Postgres is ready
- [x] 0.5 Root `Makefile`, and `services/api/Makefile` with every phase 0 command above
- [x] 0.6 `make config` and `make config-check`, as described in the
      [shared setup rules](README.md#easy-setup-docker-make-and-one-config-step)
- [x] 0.7 `make doctor`: Docker running, Node, and enough disk space. `make config` finds
      free ports
- [x] 0.8 Fake Sarvam with ready-made answers in a few languages. It is the default on laptops,
      so having a key does not spend credits by accident. `make api-real` uses the real one

**Backend base**

- [x] 0.9 Settings from environment variables, with a clear error if one is missing
- [x] 0.10 Database migrations, from the first table. The tests build their database with
      them, and fail if the tables in the code and the migrations differ
- [x] 0.11 `GET /health`, which also checks the database
- [x] 0.12 `POST /v1/readers`. Save only a hash of the token. This is what lets people use
      Blurt as a guest: open the app and start, with no sign in. A test fails if any other
      `/v1` endpoint works without a token
- [x] 0.13 One error format for everything, including FastAPI's own errors and crashes in the
      backend
- [x] 0.14 Allow the web app's address (CORS), including the `Authorization` header. The
      addresses come from `WEB_ORIGINS`
- [x] 0.15 Logs without recordings, transcripts, takeaways, tokens or keys. They also leave out
      error messages and searches, because those can hold private words. The live server's
      Postgres needs `log_error_verbosity=terse` too, as in `compose.yaml` (1.9)
- [x] 0.16 `make api-client`, which generates `packages/api-client` from the API

**Checks and guides**

- [x] 0.17 GitHub Actions workflow with the backend, API client and setup checks. The app
      check joins when the app side has `make app-check`. GitHub remembers the `ffmpeg` install,
      because it is slow. On `main`, the setup check still installs everything from scratch
- [x] 0.18 `docs/getting-started.md`, `docs/troubleshooting.md`, `docs/ask-your-ai.md` and
      `docs/words.md`. The frontend side adds the app steps
- [x] 0.19 Setup steps in `services/api/README.md`, using only `make` commands
- [ ] 0.20 Test it: the frontend lead sets up a fresh copy using only the guide. Fix
      whatever stops them

# Phase 1: Speak

**Done when:** a recording from a real Android phone and one from Chrome both come back
as correct text, including one over 30 seconds.

This is the riskiest part, so it comes before anything that depends on it.

- [x] 1.1 Sarvam client in one place: key, timeouts, one retry, clear errors
- [x] 1.2 Extend the fake Sarvam from phase 0 to cover transcripts and errors. `make api-fake`
      makes it fail on purpose
- [ ] 1.3 Send a short M4A and a short WebM to Saaras. Write down what works.
      Done: a computer-made M4A, and QuickTime recordings from a Mac. Left: WebM from Chrome
- [x] 1.4 Turn any recording into one standard format with `ffmpeg`: 16 kHz, one channel, WAV.
      Tested with made-up M4A, WebM, OGG, MP4, MP3 and WAV files
- [x] 1.5 Split recordings over 30 seconds at pauses, send the parts together, and join
      the text in the right order. Each part is 10 to 29.5 seconds, cut at the quietest moment
- [ ] 1.6 Refuse recordings over 1 minute, and very large files, before using credits. Measure
      the length ourselves, before sending anything. Make the limit a setting, so it is easy
      to change. Done: we measure the length, and `MAX_RECORDING_SECONDS` sets the limit. It is
      180, as in the contract. Left: change it to 60 after the frontend lead agrees
- [x] 1.7 Find the language automatically. Handle silence with `no_speech`
- [x] 1.8 `POST /v1/transcripts`, `GET /v1/me` and `PATCH /v1/me`
- [ ] 1.9 Put the backend online with `make deploy`: VM, Caddy, domain and HTTPS. A phone
      needs this to test
- [ ] 1.10 Compare with Dictate on the same recordings: quality, speed and cost. Pick one
      and write it in the log
- [x] 1.11 Record each Sarvam call: how much it used (seconds, characters or tokens), how long
      it took and whether it worked. Never the content. Mark calls to the fake, so they never
      count as spending. A second try is its own row, and so is a call we stopped waiting for,
      because Sarvam may charge for it
- [x] 1.12 Record each request: the endpoint, the status, the error code and how long it took.
      Delete these rows and the ones from 1.11 after 30 days. `/health` and addresses that do
      not exist leave no rows
- [ ] 1.13 `make dashboard`: Grafana on a laptop first, with its own database login that can only
      read those two tables. A test fails if that login can open anything else. Done: the
      laptop. Left, after 1.9: the same dashboard on the server, reached only through a server
      login

**Watch out:** cutting at a fixed 30 seconds chops words in half, so always cut at a pause.

# Phase 2: Books and journal

**Done when:** you can add a real book, speak, close the app, and find the takeaways
under the right book.

- [ ] 2.1 Search Open Library with a short timeout. If it fails, return no matches, so
      adding by hand still works
- [ ] 2.2 Add, list and reuse books. Same catalogue ID means same book
- [ ] 2.3 Takeaways prompt for Sarvam 105B: transcript in, takeaways and mood out as
      fixed JSON
  - Keep only what the reader said. Never add facts about the book
  - One takeaway or many. Do not force a number
  - Send only the text it needs, with reasoning off. Check the live docs for how
  - Keep their own words, tone and language, including mixed Hindi and English
- [ ] 2.4 Send Saaras the book title and author as hint words, so names come out right
- [ ] 2.5 `POST /v1/books/{id}/entries`: audio to text to takeaways to saved entry. Look for
      the `client_id` before calling Sarvam, so the same recording sent twice is paid for once.
      Save each entry straight away. Never wait for the reader to end the session, because
      people forget, and then their thoughts are lost. If one part of a long recording fails,
      keep the text of the others, so trying again does not pay for them twice
- [ ] 2.6 If the takeaways step fails, still save the transcript. Never lose what someone said
- [ ] 2.7 Show text in the reader's `script`. Test Sarvam's transliteration for English letters
- [ ] 2.8 List, correct and delete entries
- [ ] 2.9 If someone speaks a language Bulbul cannot, save the entry and set
      `recap_available` to false
- [ ] 2.10 Daily limit for each reader and for the whole app, so a public link cannot use
      up our credits. Also limit how many readers one address can create. This must work before
      any public link calls Sarvam, even if that link comes earlier. Done, before 1.9: speech, and
      new readers. Left: takeaways, and recaps once they exist (phase 3)
- [ ] 2.11 Remove `POST /v1/transcripts`

**Watch out:** the takeaways step may reword or invent things. Keep about 10 sample
transcripts in different languages, with made-up content, and check them after every
prompt change.

# Phase 3: Recap

**Done when:** the recap plays on a real phone, is about 30 seconds, sounds natural, and
says nothing the reader did not say.

- [ ] 3.1 Recap prompt for Sarvam 105B
  - Starts like "Previously in your book", in the reader's language
  - Mostly the last reading session, with one line about earlier ones. A session is all the
    entries for a book with no gap of more than 3 hours between them, so several short
    recordings count as one. Make the gap a setting
  - Matches the reader's tone and the mood: a thrilling chapter gets a thrilling recap
  - Uses only their journal. No outside facts, no spoilers
- [ ] 3.2 Write Indian words in native script for speaking, and a second version to show
- [ ] 3.3 Speak it with Bulbul. The model name comes from `SARVAM_TTS_MODEL`
- [ ] 3.4 Choose a voice for each language, and set speed and expression from the mood
- [ ] 3.5 Measure the length. If it is over 35 seconds, shorten the text once and try again.
      Speaking it twice costs twice, so limit the characters first and make this rare
- [ ] 3.6 Save the recap and reuse it until the journal changes. Replaying it never calls Sarvam
- [ ] 3.7 Make the recap once, when the reader next opens the book, from everything they said.
      Not after each entry, because that pays for recaps nobody plays. The first play takes a
      few seconds to get ready
- [ ] 3.8 `GET /v1/recaps/{id}/audio`, only for its owner
- [ ] 3.9 `whole_book` recap: same length, covering everything said so far. For long
      journals, summarise older entries first
- [ ] 3.10 Test with a native speaker for each language we show in the demo

**Watch out:** we send Bulbul text, so the excitement in someone's voice is lost unless
it shows in their words. The mood is our way to bring it back.

# Phase 4: First time

**Done when:** a new person can finish the sample story on a new phone, even if Sarvam
is slow.

- [ ] 4.1 Write a very short passage of The Monkey and the Crocodile in our own words, in
      each demo language. The story still needs a yes from both leads
- [ ] 4.2 Make the ready recaps for it once, and give the audio files to the frontend, so
      they play instantly
- [ ] 4.3 Let the sample story use the normal entry and recap endpoints, marked as a
      sample so it stays out of the real book list
- [ ] 4.4 A ready-made example recap, for people who do not speak or have no microphone
- [ ] 4.5 Set `last_read_at` when an entry is saved, so the app opens on the right book

# Phase 5: Ready to submit

**Done when:** a stranger can use the public link, and it keeps working after Dec 30.

- [ ] 5.1 Live server: Docker Compose with Caddy, API and Postgres, all restarting by
      themselves
- [ ] 5.2 Postgres closed to the internet, strong passwords, only ports 22, 80 and 443 open
- [ ] 5.3 Daily backup copied off the server, and one test restore
- [ ] 5.4 `make rollback`, `make backup` and `make restore`, each tried once for real
- [ ] 5.5 An uptime check that alerts us. It runs somewhere else, because the dashboard goes
      down with the server
- [ ] 5.6 Set a data retention period in our Sarvam workspace
- [ ] 5.7 `DELETE /v1/me`: delete a reader and everything of theirs. Their ID already comes off the
      `requests` and `sarvam_calls` rows by itself
- [ ] 5.8 Check that credits will last through judging, and set the daily limits to match
- [ ] 5.9 Set `SARVAM_TTS_MODEL` to a public Bulbul model on the live server, and play a
      recap in every demo language
- [ ] 5.10 Time the full loop on mobile data. Aim for takeaways in under 10 seconds
- [ ] 5.11 README setup steps that work on a clean laptop
- [ ] 5.12 Review every Sarvam call together, using the numbers from 1.11, and remove or shrink
      what we can
- [ ] 5.13 Dashboard alerts to our private Discord: too many errors, Sarvam failing, or credits
      running low. The Discord address is a secret, so it stays on the server

# Phase 6: Sharing card

Cards are made on the phone, so there is little to do here.

- [ ] 6.1 `POST /v1/entries/{id}/card-text`: suggest one line and a short thought from
      what the reader said, in their language
- [ ] 6.2 Suggest a theme from the mood: tense, romantic or classic
- [ ] 6.3 Keep book quotes to a line or two, always with the title and author

# Phase 7: More ways in

**Type instead of speaking**

- [ ] 7.1 Let `POST /v1/books/{id}/entries` take `text` instead of `audio`
- [ ] 7.2 Handle Hinglish, and Tamil or other languages typed in English letters. Turn
      them into native script before speaking

**"Ask me first"**

- [ ] 7.3 `POST /v1/books/{id}/questions`: one friendly question from the reader's own
      journal, as text and audio
- [ ] 7.4 Take the spoken answer, then return the recap with a kind reply. No scores, and
      never "wrong"

# Phase 8: Pages

**Photo check**, for technical books. Reading a PDF in the app was dropped, because people
read somewhere else. That was 8.4 and 8.5.

- [ ] 8.1 Take a photo of the chapter summary and read it with Document AI
- [ ] 8.2 Compare it with the reader's takeaways: what they got, and what they missed
- [ ] 8.3 Delete the photo after reading it

# Phase 9: The reader's profile

The journal grows into a private picture of the reader, made from their own words.

- [ ] 9.1 One book: how their thoughts changed from the first chapter to the last
- [ ] 9.2 Many books: what they care about and what stays with them
- [ ] 9.3 Map: find ideas in the journal, and link the same idea across books. Test
      Sarvam's embeddings
- [ ] 9.4 Chat with an AI that knows what they have read. It answers from the journal and
      shows which entry it used
- [ ] 9.5 Everything here is private. The reader can see it, correct it and delete it

# Phase 10: Community (last phase)

Build in this order. Each step needs the one before it.

**Accounts**

- [ ] 10.1 Sign in, and move the guest's journal from this phone into the account. Signing in
      stays optional: only community features need it
- [ ] 10.2 Anonymous profiles: a made-up name, never the email or phone number

**Reading circle**, 2 to 5 friends reading the same book

- [ ] 10.3 Create a circle, invite by link, join, leave and remove someone
- [ ] 10.4 Share a takeaway with the circle. Nothing is shared unless the reader chooses
- [ ] 10.5 No spoilers: show a friend's takeaway only after the reader has finished that
      chapter. If the chapter is unknown, hide it until they tap
- [ ] 10.6 Add one friend's thought to the recap, with their name

**1-day status**

- [ ] 10.7 Post a line, said or read from a photo of the page, with a voice note. It
      disappears after 24 hours but stays in the author's journal
- [ ] 10.8 Choose who sees it: my circle first, then a channel, then the wider community
- [ ] 10.9 Voice notes need file storage, a size limit and deletion after 24 hours

**Wider community**

- [ ] 10.10 Pin books and lines to a profile
- [ ] 10.11 Channels
- [ ] 10.12 Anonymous book reviews. None is pushed up because someone famous wrote it
- [ ] 10.13 Report, block and moderation. Needed before anything is public

# Phase 11: Later ideas

- iPhone app
- A small portable device for reading without a phone
- Paid plan. One reader offered Rs 100 a month for a beta
- Live streaming instead of splitting recordings

## Risks

| Risk | What we do |
|---|---|
| Phone recordings do not work with Saaras | Test first, in phase 1. Convert with `ffmpeg` |
| The server or domain is not ready | Move Postgres to Neon and host the API elsewhere |
| Sarvam is slow or down during judging | Saved recaps, ready-made sample audio, one retry |
| Credits run out | Daily limits, reused recaps, fake Sarvam in tests |
| The AI invents things | Strict prompts, sample checks, and the reader can correct entries |
| A reader clears their browser and loses the journal | Accepted for now. Accounts fix it in phase 10 |

## Still to decide

- Which domain?
- Which 2 or 3 languages do we show in the demo?
- Which track do we submit to: Read More Books or Beta Testers?

## Log

Newest first.

- **Dec 27:** Daily limits come before the server, so a public address cannot use up our credits:
  10 minutes of speech for each reader and 60 minutes for everyone. We count a recording before
  sending it, and give the time back if Sarvam did no work. Internet addresses are counted only
  in memory, never saved.
- **Dec 27:** Nobody has to pick a language before they speak. Language and script start on
  Automatic, and a reader can choose one later in Settings. The frontend lead still has to agree.
- **Dec 27:** We will have a private dashboard for credits, errors, speed and use. We chose
  Grafana on our own server, so no usage data goes to another company. It never shows what
  readers said.
- **Dec 27:** Every recording becomes one standard format before Sarvam sees it, so it matters
  less what a phone or browser records. Longer ones are cut at pauses into parts under 30
  seconds. If one part fails, the whole recording fails, so nobody gets text with a hole in it.
- **Dec 26:** Many short recordings instead of one long one: up to 1 minute each, saved straight
  away. This costs only a little more, because Sarvam charges for speech by the second. The
  frontend lead still has to agree to the 1 minute.
- **Dec 26:** Reading sessions start by themselves after a gap of 3 hours, with no button to
  remember. An hour is too short: people read quietly for longer than that. A button can come
  later, because we save the time of every entry. The frontend lead still has to agree.
- **Dec 26:** The recap is made once, when someone next opens the book, then saved and replayed.
  Speaking it is the most expensive step.
- **Dec 26:** Logs show which error happened and where, but never its message.
- **Dec 26:** Laptops use a fake Sarvam, even with a key. The live server never does, so made-up
  words cannot reach a journal.
- **Dec 26:** The web app can call the backend from a browser. Only listed addresses can.
- **Dec 26:** Sarvam credits are limited, so we plan for few calls. A recording is no longer sent
  again when Sarvam is slow to answer. Both leads agreed, and the API contract says so.
- **Dec 26:** First Sarvam code: a recording goes to Saaras and comes back as text. We use its
  `codemix` mode, which keeps English words in English and the rest in native script.
- **Dec 26:** Guests work: each new reader gets a private token, and we save only its hash.
- **Dec 26:** One error format for the API. Everyone starts as a guest, with no sign in.
- **Dec 26:** API agreed and moved to the contract. The GitHub checks passed on their first run.
- **Dec 26:** Built the local setup: Docker, `make` commands, config, GitHub checks, guides
  and a `/health` page. `make dev` also updates the database. A phone reaches the backend
  only after `make config-phone`, so it is closed to the Wi-Fi by default.
- **Dec 26:** Added Docker Compose for local setup, `make config`, GitHub checks, beginner
  guides, lint, types and a `make` command for everything.
- **Dec 26:** First version, from the whiteboard.
