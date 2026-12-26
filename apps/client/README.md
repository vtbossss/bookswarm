# App (`apps/client`)

The Expo app in TypeScript. One codebase for Android, iOS and web. Built for the web in
landscape first.

```text
client/
├── assets/                  Icons and images
└── src/
    ├── app/                 Screens and navigation only
    │   └── (tabs)/          The four screens in the menu
    ├── components/          Pieces shared by two or more features
    ├── features/
    │   ├── reading-session/ Pick a book, and the sessions inside it
    │   ├── journal/         Record, see and correct saved notes
    │   ├── recap/           Play "previously in your book"
    │   └── sharing/         Sharing cards, only if there is time
    ├── testing/             Helpers for tests
    └── lib/                 General helpers
        ├── api/             Every call to the backend
        └── theme/           Colours, sizes and fonts
```

## Rules

- Call the backend only through `packages/api-client`, from `src/lib/api`.
- Keep screens thin. Logic goes in its feature folder.
- Do not import one feature from another.
- Never put a secret here. Everything in the app can be read by its users.
- Show text with `components/Text`. It picks the right font for each script.
- Take colours from `useTheme()`. Never write a colour in a screen.
- The gradient (`Silk`) always means voice. Do not use it for anything else.

## Setup

Run these from the top folder. New here? Start with
[Getting started](../../docs/getting-started.md).

| Command | What it does |
|---|---|
| `make app-setup` | Install what the app needs, once |
| `make app-web` | Start the web app |
| `make app-android` | Open the app on an Android phone or emulator |
| `make app-check` | Style, types and tests |
| `make app-fix` | Fix style |
| `make app-build-web` | Build the web app into `apps/client/dist` |

## How to

- **Change the look:** edit `src/lib/theme/themes.ts`. Every screen follows it.
- **Add a screen:** add a file in `src/app`. Its name is its address.
- **Add an icon:** add its path to `src/components/Icon.tsx`.
- **Replace a stand-in:** books, entries and recaps are kept on the device by
  `src/lib/api/standIn.ts`. When an endpoint exists, change only its file in `src/lib/api`
  to call it, as `transcripts.ts` does. Delete `standIn.ts` when nothing uses it.
- **Change how recording or sending works:** edit `recorderMachine.ts` or `createOutbox.ts`,
  then run `make app-test`. Those tests try every order of taps, answers and failures. When
  one breaks a rule, they print the steps that lead there.
- **Change the corners:** edit `radius` in `src/lib/theme/sizes.ts`.
