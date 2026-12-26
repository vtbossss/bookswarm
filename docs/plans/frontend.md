# Frontend plan

> **Only the frontend lead and their agent edit this file.** Backend agent: read it, and
> put anything you need in your own plan. The rules are in [README.md](README.md).

**Covers:** `apps/client`: the UX, the UI, the web app and the Android app, all in
TypeScript. iPhone comes later.

**Blurt is a journaling app, not a reader.** People read somewhere else: on paper, on a
Kindle or in another app. They come to Blurt to say what stuck, and to hear it again.

## Where we are

- **Updated:** Dec 27, 2026
- **Working on:** phases 1 to 6 are built, as far as they can go without books, entries and
  recaps on the backend. They work in Chrome with the real backend and the fake Sarvam.
  Nobody has tried them on an Android phone or in Safari
- **Real today:** the reader's token, and turning a recording into words
- **Kept on the device until its endpoint exists:** books, entries and recaps, in
  `src/lib/api/standIn.ts`. Book search knows only 16 sample books, the takeaways are the
  reader's own sentences with no AI, and the recap has text but no sound
- **Blocked by:** nothing. Books (phase 2) are the next thing the app needs

## Need from the other side

- [x] The API agreed and moved into the [API contract](../api-contract.md).
- [x] CORS (0.14), `POST /v1/readers` (0.12), `POST /v1/transcripts` (1.8) and Node 22.
- [ ] **First: books and entries** (phase 2 of the contract), then recaps. The app already
      uses the shapes in the contract, so only the files in `src/lib/api` change.
- [ ] `client_id` in each entry of `GET /v1/books/{id}/entries`. If the app closes after the
      backend saves an entry and before the answer arrives, the app then knows that it can drop
      the recording. Without it, the reader sees the same words twice until it is sent again.
- [ ] The backend's public HTTPS address, needed to test on a real phone.
- [ ] Ready-made audio for the sample book, in each demo language.
- [ ] Reading inside the app is dropped: no "Start reading", no zen mode, no PDF reader.
      Please update the shared pages that still show it: the main `README.md`, phases 4
      and 8 in [README.md](README.md), and 8.4 and 8.5 in the backend plan.

## Answers for the other side

The frontend lead still has to confirm these.

- 1 minute for each recording: suggested yes. The app still stops at 3 minutes, as in the
  contract. It is one number, `MAX_SECONDS` in `useRecorder.ts`. Change both sides together.
- A new reading session after a gap of 3 hours: suggested yes. The app already does this.
- No language question on first use: suggested yes. Built that way, with an Automatic choice
  in Settings.
- `daily_limit` also for too many new guests from one address: suggested yes. The app needs no
  change for it. After any daily limit, the app keeps the recording and sends it again by
  itself the next time it opens.
- `server_error` in the contract: in use, and the app shows it as "try again".
- `apps/client/Makefile` has every command you asked for, also `app-build-android`.
- Test recordings from Android and Chrome (1.10): not made yet. They need a real voice.

## Decided

- **Expo:** yes. One codebase covers web and Android.
- **Web first,** in landscape, because the hackathon needs a live link. The same screens
  work on a phone.
- **Phone menu:** Home, Journal, the mic in the middle, Circle, You.
- **Font:** Fredoka. It has no Indian letters, so each Indian script uses its Baloo font.
- **Colours:** Fever Silk, with Blue Dream as one of the extra themes. The gradient always
  means voice.
- **Buttons are flat.** No shadow or edge under them.

## How it should feel

- **Very minimal, zero headache to start.** One main thing on each screen.
- **The voice is the hero.** One tap starts talking.
- **A conversation, not a performance.** No scores, streak pressure or "wrong answer".
- **Their language first.** Whatever they speak is what they see and hear back.

Inspiration from the whiteboard: **slice** makes payments very easy, **Fold** has simple
and intuitive flows, and **Clash Royale** puts its sections in a bottom bar.

## The main flow

```text
Open the app, on your last book
  -> Hear the recap (if there is one)
  -> Tap the mic, and just talk. As many times as you like while you read
  -> See your takeaways, fix anything wrong
  -> Saved in today's session. Next time, the recap plays first
```

A book has reading sessions, and a session has entries, like chats in a chat app. The app
asks for the chapter once in each session. The page is optional.

## Screens

| Screen | What it does | Phase |
|---|---|---|
| Home | The last book, its chapter, its recap, and the mic | 1 to 3 |
| Talk | Record, with a small hint. Shows time and sound level | 1 |
| Add a book | Search, tap the right one, or "Add it myself" | 2 |
| Journal | Every book, and the sessions inside it | 2 |
| Session | What was said and what was kept, with edit | 2 |
| Recap | Plays "Previously in your book" with its text | 3 |
| First time | Language, then a sample book | 4 |
| You | Theme, language, script, delete my data. Later, the reader's profile | 0 to 5 |
| Card | Design and share a line | 6 |
| Circle | Friends who read the same book | 10 |

**Menu.** A bar at the bottom on a phone, and a side menu from 900 pixels wide. A top bar
for the web is still open.

## Every screen needs these

- **Loading:** AI steps take several seconds. Say what is happening, such as "Writing your
  takeaways", instead of only a spinner
- **Empty:** what to do first
- **Error:** what went wrong in plain words, and one button to fix it. The codes are in the
  [backend plan](backend.md#error-codes)
- **Offline:** never lose a recording. Keep it on the phone and send it later
- **Both sizes:** a small Android phone and a laptop browser
- **Accessible:** large tap targets, readable contrast, labels for screen readers, and
  layouts that still work with large text
- **Every script:** test with Hindi, Tamil and Malayalam text. They are taller and wider
  than English

---

# Phase 0: Set up

**Done when:** the same screen opens on an Android phone and in a browser, and shows that
the backend is reachable.

- [x] 0.1 Expo app in TypeScript, with strict type checks
- [x] 0.2 Folders as in `apps/client/README.md`: screens, features, components, lib
- [x] 0.3 Navigation, with one placeholder for each phase 1 to 3 screen
- [x] 0.4 Basic design pieces: colours, text sizes, spacing, button, card, sheet
- [ ] 0.5 Fonts that cover all 10 Indian scripts on Android and web. Works on the web. Still
      to check on Android
- [x] 0.6 Backend address from `EXPO_PUBLIC_API_URL`. No secrets in the app
- [x] 0.7 Use `packages/api-client` for every call. Until it exists, use fake responses in
      the agreed shapes
- [x] 0.8 On first open, call `POST /v1/readers` and keep the token: secure storage on
      Android, browser storage on web
- [x] 0.9 GitHub check for types and style on every pull request. It runs `make app-check`
- [x] 0.10 Setup steps in `apps/client/README.md`

# Phase 1: Speak

**Done when:** you talk on a real Android phone and in Chrome, and see your words.

This is the riskiest part, so do it before designing more screens.

- [x] 1.1 Ask for the microphone only when someone first taps to talk, and say why
- [ ] 1.2 Record with `expo-audio`. It makes M4A on Android and WebM on web.
      Works in Chrome. Still to check on Android
- [x] 1.3 Talk screen: big button, time, moving sound level, stop, cancel
- [x] 1.4 The small hint: "What stuck with you?" It fades once they start talking
- [x] 1.5 Stop at the 3 minute limit, with a warning 15 seconds before
- [x] 1.6 Send the recording and show the text
- [x] 1.7 Keep the recording on the phone until the backend confirms it is saved.
      On the web it stays in the browser
- [ ] 1.8 Handle: microphone refused, no speech, weak connection, app closed while recording.
      Built. Still to check: the app closed while recording, on Android
- [x] 1.9 No language question on first use. Blurt follows the language they speak, as the
      backend side suggested. Settings offers only the 10 Indian languages and English
- [ ] 1.10 Give the backend side test recordings from Android and Chrome, short and long

**Watch out:** browsers only allow the microphone on HTTPS or `localhost`. A phone opening
your laptop's address over plain HTTP will not record on the web.

# Phase 2: Books and journal

**Done when:** you can add a book, speak, close the app, and find it all again.

- [ ] 2.1 Add a book: search as they type, with a short pause so it does not search on
      every letter.
      Built with 16 sample books, until the endpoint is there
- [x] 2.2 Results with cover, title and author. Tap the right one
- [x] 2.3 "Add it myself", always visible, with title and author
- [x] 2.4 A nice cover for books that have none
- [x] 2.5 Home opens on the last book read, with one tap to change it
- [x] 2.6 Ask for the chapter once in each session. If someone says "chapter 9", offer to move
- [ ] 2.7 Session screen: what the AI kept, with edit and delete for each.
      Built. The kept lines are the reader's own sentences, until the backend
      makes takeaways
- [x] 2.8 Show the full transcript behind a tap.
      Long ones are cut to 4 lines
- [x] 2.9 Journal: books, then sessions. Group entries that are close in time
- [x] 2.10 Delete an entry, with a check first
- [ ] 2.11 If the language cannot be spoken back, say so kindly. The entry is still saved
- [ ] 2.12 Send a `client_id` with each recording, so a retry is not saved twice.
      The app makes the ID. It is sent when entries have an endpoint

# Phase 3: Recap

**Done when:** you open the app the next day and hear your own words, with nothing to set up.

This is the moment judges should remember.

- [x] 3.1 "Previously in your book" card on Home, ready to play in one tap
- [ ] 3.2 Recap screen: play, pause, replay, progress, and the text as it speaks.
      Built with a silent timer, until there is audio
- [ ] 3.3 Make it feel like the start of a series episode. Let the look follow the mood
- [x] 3.4 "Whole book so far", as a second choice under the main recap
- [x] 3.5 Go straight from the end of the recap to the mic
- [ ] 3.6 A waiting state if the recap is not ready yet
- [ ] 3.7 Handle silent mode, headphones, and a phone call in the middle
- [ ] 3.8 Browsers block sound that starts by itself, so on web it always needs a tap

# Phase 4: First time

**Done when:** someone who has never seen Blurt gets to their own recap in about a minute,
without help.

Items 4.1 to 4.5 were the reading mode, which is dropped.

**First time**

- 4.6 is dropped. Nobody picks a language before they speak
- [ ] 4.7 Hear a ready recap straight away. The audio is inside the app, so it is instant.
      The recap opens in one tap. Left: the audio, from the backend side
- [x] 4.8 Open a sample book that already has entries. It leaves the shelf once there is a
      real book
- [x] 4.9 Tap to talk, and say what stuck
- [x] 4.10 See your own words in the session, then "Add my book"
- [ ] 4.11 Skip on every step, and replay it later from Settings. Every step can be skipped.
      Left: the replay, once the story has sound
- [x] 4.12 If they do not speak or the mic is refused, play the ready example

**Settings**

- [x] 4.13 Recap language, and native script or English letters. Saved with `/v1/me`. The
      backend starts to use them in its phases 2 and 3, and the app says so

# Phase 5: Ready to submit

**Done when:** a stranger can open the link or install the app and finish the flow.

- [ ] 5.1 Host the web app on HTTPS, and give the backend side its address
- [ ] 5.2 Build an Android app file that installs on a phone without our laptops.
      GitHub builds it. Still to install on a real phone
- [x] 5.3 App name, icon, splash screen and link preview. The icon is Three Spines from the
      logo shortlist, until the logo is chosen
- [x] 5.4 Go through every loading, empty, error and offline state. Also a wrong link, a
      broken screen, and the smallest phone (320 pixels). Look again when the real books,
      entries and recaps come
- [ ] 5.5 Test on a small cheap Android phone, on mobile data, in a noisy room
- [ ] 5.6 Watch 3 to 5 people use it without helping. Fix what stops them
- [ ] 5.7 "Delete my data" in Settings. Deletes everything on the device. Left: also call
      `DELETE /v1/me`, once books and entries are on the backend
- [x] 5.8 Say plainly what happens to their voice: turned into text, then deleted by us
- [ ] 5.9 Record the demo video on a real phone: English book, Hinglish journal, two
      evenings. The whiteboard storyboard is the script
- [ ] 5.10 Never write "any language" in the app or the video

# Phase 6: Sharing card

Works with one user, with no account. Three samples are on the whiteboard.

- [ ] 6.1 After an entry, ask "Any line that stayed with you?" Say it or type it. Typing works,
      from the share button on an entry. Saying it waits for the backend side (6.1 there)
- [x] 6.2 Card with the line, the reader's own thought, the book and author, and Blurt
- [x] 6.3 **Look:** themes that set background, colours and font. Start with Tense,
      Romantic and Classic
- [x] 6.4 **Words:** the line alone, their thought alone, or both, in their language
- [x] 6.5 **Shape:** tall for stories and status, square for posts and chats
- [ ] 6.6 Save as a picture and share to any app: Instagram, WhatsApp, X, LinkedIn. Built.
      Still to check on a real phone
- [x] 6.7 On web, download the picture where sharing is not available
- [x] 6.8 Keep the line short, and always name the book and author

# Phase 7: More ways in

**Type instead of speaking**, for shy moments

- [ ] 7.1 A small "Type instead" link under the talk button. Talking stays the main way
- [ ] 7.2 Accept Hinglish, or Tamil in English letters, and show it back the same way

**"Ask me first"**

- [ ] 7.3 A small button next to the recap. Playing the recap stays the default
- [ ] 7.4 Hear a question from your own journal, answer by voice, then hear the recap
- [ ] 7.5 Keep it kind. No scores, and never "wrong"

# Phase 8: Pages

**Photo check**, for technical books

- [ ] 8.1 Take a photo of the chapter summary
- [ ] 8.2 Show what they got and what they missed, as help and not as a grade

Items 8.3 to 8.5 were the PDF reader, which is dropped.

# Phase 9: The reader's profile

- [ ] 9.1 One book: how your thoughts changed from start to finish
- [ ] 9.2 Many books: what you care about, and what stays with you
- [ ] 9.3 Map: ideas linked across books. It must work on a small screen
- [ ] 9.4 Chat with an AI that knows what you have read, and shows the entry it used
- [ ] 9.5 Private by default. See it, correct it, delete it

# Phase 10: Community (last phase)

Build in this order, together with the backend.

**Accounts**

- [ ] 10.1 Sign in, only when someone wants a circle. Everything else works without it
- [ ] 10.2 Bring the journal on this phone into the account
- [ ] 10.3 Anonymous profile: a made-up name and picture

**Reading circle**, 2 to 5 friends

- [ ] 10.4 Community section in the bottom bar
- [ ] 10.5 Make a circle, invite by link, join, leave
- [ ] 10.6 Share a takeaway: a clear choice every time, never automatic
- [ ] 10.7 Friends' takeaways, hidden until you finish that chapter. "Tap to reveal" when
      the chapter is unknown
- [ ] 10.8 A friend's thought inside your recap

**1-day status**

- [ ] 10.9 Say a line or snap the page, then say why, in your language
- [ ] 10.10 Choose who sees it: my circle, a channel or everyone
- [ ] 10.11 Gone after 24 hours, but kept in your journal
- [ ] 10.12 Show the book and chapter first, so nobody gets a spoiler

**Wider community**

- [ ] 10.13 Pin books and lines to your profile, like pinned repos on GitHub
- [ ] 10.14 Channels
- [ ] 10.15 Anonymous book reviews
- [ ] 10.16 Report and block, on everything other people can post
- [ ] 10.17 A good empty state: a new community has nobody in it yet

# Phase 11: Later ideas

- iPhone app. The same code should cover most of it
- A small portable device for reading without a phone
- Paid plan
- Playing recaps in the background, for audiobook listeners

## Still to decide

- Side menu or top bar on the web? The side menu is built
- The logo and app icon
- Is the sample story The Monkey and the Crocodile? It is built with that story, in Hinglish,
  in `src/lib/api/sample.ts`. Both leads still have to say yes
- Where is the web app hosted?

## Log

Newest first.

- **Dec 27:** Screens for slow loading, a wrong link and a crash. Tests check that every theme
  is readable.
- **Dec 27:** Sharing card: three looks, two shapes, and a picture to share or download.
- **Dec 27:** First time: a sample story with a ready recap, on the first screen.
- **Dec 27:** Settings: recap language, letters, theme, what happens to a voice, and delete my
  data.
- **Dec 27:** GitHub builds the Android app file. The app has an icon, a splash screen and a
  link preview.
- **Dec 27:** The recorder and the outbox are now checked in every order of taps, answers,
  failures and closing the app, not only in the orders we thought of. It found two real
  faults: a recording was called safe before it was on the disk, and a fast cancel and start
  could stop the new recording. A browser test found a third: leaving Home while the
  microphone was starting left it on. All three are fixed.
- **Dec 27:** Talk, books, journal and recap screens built, with stand-ins on the device for
  the endpoints that do not exist yet. The reader's token and the words are real.
- **Dec 26:** Phase 0 built: Expo app, menu, themes, fonts, API client and `make` commands.
  Plan changed to match the new direction: journaling only, web first.
- **Dec 26:** First version, from the whiteboard, written by the backend side for the
  frontend lead to take over.
