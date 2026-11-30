# Questborne Academy

Level up your studying. Upload your notes, say where you are stuck, and get a short
AI-built course with quizzes and a boss exam. Earn XP, build combos, finish daily quests,
climb the ranks and collect badges.

**Stack:** React + TypeScript + Tailwind CSS (Vite), plus a small Node/Express (TypeScript)
API that calls **Google Gemini** to build courses, so your key never reaches the browser.
The Tailwind and PostCSS config files are plain JavaScript.

## Run it
Needs Node 20.6+.

```bash
npm install
cp .env.example .env     # then add your GEMINI_API_KEY to .env
npm run dev              # web on :5173, API on :8787
```

`npm run build` type-checks and builds the front end into `dist/`.

## Environment
| Variable | What it is |
|---|---|
| `GEMINI_API_KEY` | Gemini API key from Google AI Studio (a long key starting `AIza`, not a project ID) |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.8-flash` |
| `GOOGLE_CLIENT_ID`, `VITE_GOOGLE_CLIENT_ID` | Google sign-in (optional) |
| `APPLE_CLIENT_ID`, `VITE_APPLE_CLIENT_ID`, `VITE_APPLE_REDIRECT_URI` | Apple sign-in (optional) |

Never put a real key in `.env.example`. `.env` is git-ignored.

## Flow
Splash, then a **landing page** with **Sign up** and **Sign in** buttons, then the main site. Sign up
creates a player (avatar, name, email); Sign in matches the email saved on this device; Sign out returns
to the landing page. This is demo auth only (no password, data kept in the browser), so real accounts
come later.

## Avatars
Players pick a **DiceBear** avatar (Adventurer or Pixel art styles, with a shuffle button), or upload their own photo.
- DiceBear is used through its free HTTP API (`src/lib/avatars.ts`, version set by `DICEBEAR_VERSION`).
  Seeds are random strings, never emails or names.
- The public API is for non-commercial use. Self-host it before a commercial launch, and check each
  style's licence on dicebear.com (some styles need attribution).
- Uploaded photos (PNG, JPG, WebP or GIF, max 5 MB) are centre-cropped to 128 px and saved as a small JPEG in the browser.

## Google and Apple sign-in
- **Google:** create an OAuth client ID (type Web) in Google Cloud, add your site as an authorised JavaScript
  origin, then set `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`.
- **Apple:** needs an Apple Developer Program membership and a Services ID with your HTTPS domain registered;
  Apple does not allow plain `localhost`.
- The server (`/api/auth/google`, `/api/auth/apple`) verifies each token with `jose`. It does **not** yet issue
  a session cookie or store users. Add a database and sessions before launch.

## Look and feel
A "fantasy academy" interface: midnight navy panels with a double brass-gold frame and a gem on the top edge,
Cinzel serif headings, royal-violet buttons with gold trim. The Questborne logo (open book and star) is in
`public/logo-mark.png`; the full logo is `public/questborne-logo.png`. Colours live in `tailwind.config.js`.

## Game system
- **Ranks** (every 150 XP): Rookie, Apprentice, Scholar, Strategist, Master, Legend
- **XP:** course built +15, lesson +20, correct answer +10 (combo bonus up to +20),
  boss exam +50 and +10 per right answer, first activity of the day +10 streak bonus
- **Daily quests:** finish 1 lesson, get 5 answers right, beat a boss exam
- **Badges:** First Course, Perfect Exam, 3-Day Streak, Scholar, Combo x5, Quest Master, Boss Slayer

## Where things live
- `src/lib/game.ts`: ranks, XP, quests, badges (pure functions)
- `src/lib/avatars.ts`: DiceBear avatar URLs
- `src/App.tsx`: game state and screens
- `src/components/`: Logo, Avatar, Splash, Header, Landing, Gate, SignIn, SocialButtons, Setup, Lesson, Quiz, Result, Quests, LevelUp
- `server/index.ts`: the Gemini course generator and Google/Apple token checks

## Not built yet
Squads and leaderboards, spaced review, explain-it-back, timed mock exams, career paths, offline mode,
XP shop, real accounts and email verification, an LMS integration.

## Before going live
Add accounts, rate limiting on `/api/course`, and a privacy policy (NDPA).
