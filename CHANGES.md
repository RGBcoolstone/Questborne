# Questborne release notes

## Rename
Everything now says **Questborne**: `package.json` and `package-lock.json` names, `index.html`, README, server log line,
source files and comments. Browser storage keys changed from `sh_*` to `qb_*`, and `src/lib/storage.ts` copies old
saves across automatically.

## New
- **Features built (client + server):** spaced review, explain it back, timed mock exam, career paths and portfolio,
  saved offline courses, Listen, demo squad, WhatsApp share link. New routes are in `server/features.ts`
  (registered by two lines in your `server/index.ts`).
- **Guided UI (progressive disclosure):** staged sign-up and Start a quest, three-stage lessons, labelled "More" toggles,
  unlockable tabs with NEW dots, a Guide tip on each screen, a First Quest checklist. See `DESIGN_SYSTEM.md`.
- **Music:** an original generated fantasy loop on the landing page, with a mute toggle (`src/lib/music.ts`).
- **Avatars:** DiceBear (Adventurer, Pixel art, shuffle) plus photo upload.
- **Logo:** the Questborne Academy mark in the header, splash, landing and favicon.

## Things to check
- `.env`: `GEMINI_API_KEY` must be a real API key from Google AI Studio. New Authentication Keys may start with `AQ.`; older keys may start with `AIza`. Run `npm run check:gemini` to verify the key against the live API.
- `.env.example` now holds a placeholder; keep real keys in `.env` only.
- DiceBear's public API is for non-commercial use, and some styles need attribution. Review before a commercial launch.
