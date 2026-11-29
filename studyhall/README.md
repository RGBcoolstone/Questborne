# StudyHall

Level up your studying. Upload your notes, say where you are stuck, and get a short
AI-built course with quizzes and a boss exam. Earn XP, build combos, finish daily quests,
climb the ranks and collect badges.

**Stack:** React + TypeScript + Tailwind CSS (Vite), plus a small Node/Express (TypeScript)
API that calls the Claude API so your key never reaches the browser. The Tailwind and PostCSS
config files are plain JavaScript.

## Run it
Needs Node 20+.

```bash
npm install
cp .env.example .env     # then put your ANTHROPIC_API_KEY in .env
npm run dev              # web on :5173, API on :8787
```

`npm run build` type-checks and builds the front end into `dist/`.

## Flow
Splash, then a **landing page** (what StudyHall is, how it works, the game features) with
**Sign up** and **Sign in** buttons, then the main site. Sign up creates a player (avatar, name,
email); Sign in matches the email saved on this device; Sign out returns to the landing page.
This is demo auth only (no password, data kept in the browser), so real accounts come later.

## Google and Apple sign-in, and photo avatars
- **Google:** create an OAuth client ID (type Web) in Google Cloud, add your site as an authorised JavaScript
  origin, then set `GOOGLE_CLIENT_ID` (server) and `VITE_GOOGLE_CLIENT_ID` (web) in `.env`.
- **Apple:** needs an Apple Developer Program membership, a Services ID with your HTTPS domain and return URL
  registered, then `APPLE_CLIENT_ID` and `VITE_APPLE_CLIENT_ID` (the Services ID) and `VITE_APPLE_REDIRECT_URI`.
  Apple does not allow plain `localhost`, so test on an HTTPS domain or tunnel.
- The server (`/api/auth/google`, `/api/auth/apple`) verifies each token's signature, issuer and audience with `jose`.
  It does **not** yet issue a session cookie or store users, so sign-in is still remembered in the browser only.
  Add a database and sessions before launch.
- **Photo avatars:** players can upload a PNG, JPG, WebP or GIF (max 5 MB). It is centre-cropped to 128 px and
  saved as a small JPEG in the browser. When you add accounts, re-validate and store images server-side.
- Without the env vars the buttons show as disabled with a hint.

## Look and feel
A "fantasy academy" interface: midnight navy panels with a double brass-gold frame and a gem on the top edge,
Cinzel serif headings for a scholarly feel, royal-violet buttons with gold trim, and Google and Apple sign-in
buttons with their logos. Colours live in `tailwind.config.js`; the panel and button styles are in `src/index.css`.

## Game system
- **Ranks** (every 150 XP): Rookie, Apprentice, Scholar, Strategist, Master, Legend
- **XP:** course built +15, lesson +20, correct answer +10 (combo bonus up to +20),
  boss exam +50 and +10 per right answer, first activity of the day +10 streak bonus
- **Daily quests:** finish 1 lesson, get 5 answers right, beat a boss exam
- **Badges:** First Course, Perfect Exam, 3-Day Streak, Scholar, Combo x5, Quest Master, Boss Slayer
- **Level-up** celebration with confetti, avatar and player name, animated splash screen

## Where things live
- `src/lib/game.ts`: ranks, XP, quests, badges (pure functions)
- `src/App.tsx`: game state and screens
- `src/components/`: Logo, Splash, Header, Gate, Setup, Lesson, Quiz, Result, Quests, LevelUp
- `server/index.ts`: the Claude API proxy

## Not built yet
Squads and leaderboards, spaced review, explain-it-back, timed mock exams, career paths,
offline mode, XP shop, real accounts and email verification, an LMS integration.

## Before going live
Add accounts, rate limiting on `/api/course`, and a privacy policy (NDPA).
