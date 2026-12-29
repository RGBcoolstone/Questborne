# Questborne Academy

Level up your studying. Upload your notes, say where you are stuck, and get a short
AI-built course with quizzes and a boss exam. Earn XP, build combos, finish daily quests,
climb the ranks and collect badges.

**Stack:** React + TypeScript + Tailwind CSS (Vite), plus server-side **Google Gemini** API functions for Vercel. The Gemini key stays on the server and is never bundled into the browser.

**Multi-platform direction:** Questborne Web remains the current academy. The native desktop foundation is in `apps/desktop` (Tauri 2 + Rust, Windows first); shared client contracts live in `packages/contracts`. A React Native mobile client is planned under `apps/mobile`. See `docs/MULTI_PLATFORM_ARCHITECTURE.md` and `docs/QUESTBORNE_PRESENCE.md`. The desktop scaffold is an early development foundation, not a finished installable release.
The Tailwind and PostCSS config files are plain JavaScript.

## Run it
Needs Node 20.6+.

```bash
npm install
cp .env.example .env     # then add your GEMINI_API_KEY to .env
npm run dev              # web on :5173, API on :8787
npm run check:gemini     # verify the key and test a real Gemini API request
```

`npm run build` type-checks and builds the front end into `dist/`.

## Features
**Core loop:** upload or paste notes, say where you are stuck, get a 3-lesson course with quizzes, then fight the boss exam.

**Built and wired to the server:**
- Optional MivaX academic bridge: private encrypted SIS session storage, CGPA/GPA and transcript display, current SIS courses, Moodle course list/completion data, and Miva-aware Gandalf tutoring
- Spaced review of weak topics (after 2, 5 and 12 days)
- Explain it back (type or speak; Gemini scores it out of 10)
- Timed mock exam (10 questions, 8 minutes)
- Career paths and a copyable portfolio profile
- Listen to lessons, and save courses offline as text
- Daily quests, XP, combos, ranks, streaks, badges, level-up screen
- Firebase Authentication with Google and email/password sign-in; Apple sign-in is available after Apple provider setup
- Firestore-backed player profiles and study progress, DiceBear and photo avatars
- Original fantasy music on the landing page (generated in the browser, mutable)

**Guided by design:** sign-up, Start a quest and every lesson are short stages; extras hide behind labelled
"More" toggles; tabs unlock as you play (see `DESIGN_SYSTEM.md`).

## Unlock ladder
| Feature | Unlocks when |
|---|---|
| Learn, Quests | always |
| Explain it back, Saved | you build your first course |
| Review, Portfolio | you finish your first boss exam |
| Squad | you reach level 2 |

## Troubleshooting the Gemini course builder
Run `npm run check:gemini` first. It prints whether your key is present, whether it looks like a real key, and
whether Gemini answers. While the server runs you can also open `http://localhost:8787/api/health` and
`http://localhost:8787/api/models` (the models your key can use).

| What you see | Cause | Fix |
|---|---|---|
| "Gemini rejected the API key" | The value in `.env` is not a Gemini API key. Keys start with `AIza`. A value like `gen-lang-client-…` is a Google Cloud **project ID**. | Create a key at https://aistudio.google.com/apikey and paste it as `GEMINI_API_KEY`, then restart `npm run dev`. |
| "Server is missing GEMINI_API_KEY" | `.env` is missing, misnamed (`_env`, `.env.txt`) or in the wrong folder. | Save it as `.env` next to `package.json`, then restart. |
| "Gemini can't use the model…" | `GEMINI_MODEL` isn't available to your key. | Open `/api/models` and set `GEMINI_MODEL` to one of the names listed. |
| "over quota or going too fast" | Free-tier rate limit. | Wait a minute and try again. |
| "reply was not valid JSON" or "no text" | Gemini cut off or blocked the reply. | Try again, or use shorter notes. |

The server also tidies sloppy answers (for example 2 lessons or 5 exam questions) instead of rejecting them.
Restart the server after every change to `.env`.

## Environment
| Variable | What it is |
|---|---|
| `GEMINI_API_KEY` | Gemini API key from Google AI Studio (new keys may start with `AQ.`; older keys may start with `AIza`) |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-3.8-flash` |
| `VITE_FIREBASE_API_KEY` | Firebase web app configuration |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase web app ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Optional Firebase Analytics measurement ID |
| `MIVAX_API_BASE` | MivaX API base URL (defaults to `https://mivax.marvelly.com.ng`) |
| `MIVAX_SESSION_ENCRYPTION_SECRET` | Server-only secret of at least 32 characters used to encrypt MivaX session IDs at rest |

Never put a real key or encryption secret in `.env.example`. `.env` is git-ignored.

## MivaX academic connection
Set `MIVAX_SESSION_ENCRYPTION_SECRET` in Vercel for Production, Preview and Development to a unique random value of at least 32 characters. Set `MIVAX_API_BASE` to `https://mivax.marvelly.com.ng`. On the MivaX API host, set `CONNECT_ALLOWED_ORIGINS=https://questborne-academy.vercel.app` (include any trusted preview origin separately if you want to test previews). The MivaX `/connect` page checks this allowlist before it sends the connection handoff to Questborne. The student's MivaX session ID is sent directly to the authenticated `/api/mivax` endpoint and stored only as AES-256-GCM ciphertext in the private `_privateMivaXConnections/{firebaseUid}` Firestore collection. It is never saved in browser storage or returned to the client. The private collection is not client-readable under the default-deny Firestore rules. The student can disconnect at any time from Settings.

The bridge uses the MivaX routes `/student/academic-summary`, `/student/current-courses`, `/student/transcript`, `/courses`, and `/completion`. If MivaX is unavailable or its SIS session expires, Questborne keeps its own learning data intact and prompts the student to retry or reconnect.

## Accounts and cloud sync
The landing page offers **Sign up** and **Sign in**. Players can create an account with email and password or use Google. Apple sign-in requires Apple provider credentials and configuration. Firebase Authentication manages accounts; Firestore stores each authenticated player's profile and study progress under their own user ID. Sign out returns to the landing page. Local browser storage is used for offline continuity, not as the only account store.

## Avatars
Players pick a **DiceBear** avatar (Adventurer or Pixel art styles, with a shuffle button), or upload their own photo.
- DiceBear is used through its free HTTP API (`src/lib/avatars.ts`, version set by `DICEBEAR_VERSION`).
  Seeds are random strings, never emails or names.
- The public API is for non-commercial use. Self-host it before a commercial launch, and check each
  style's licence on dicebear.com (some styles need attribution).
- Uploaded photos (PNG, JPG, WebP or GIF, max 5 MB) are centre-cropped to 128 px and saved as a small JPEG in the browser.

## Authentication setup
Enable Google and Email/Password providers in Firebase Authentication. Add the production and preview domains you use to Firebase Authentication's authorised domains. Apple sign-in additionally requires an Apple Developer account, a Services ID, a signing key and Firebase Apple provider configuration.

## Look and feel
A "fantasy academy" interface: midnight navy panels with a double brass-gold frame and a gem on the top edge,
Cinzel serif headings, royal-violet buttons with gold trim. The Questborne logo (open book and star) is in
`public/logo-mark.png`; the full logo is `public/questborne-logo.png`. Colours live in `tailwind.config.js`.

## Responsive and accessible
Mobile first, checked at 320 to 1440px wide and phone landscape: no sideways scrolling, 36px minimum touch targets,
WCAG AA text contrast (see `DESIGN_SYSTEM.md`), reduced-motion support, and a mute toggle for the music.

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
- `src/lib/music.ts`: the original generated theme; `src/lib/unlock.ts`: the unlock ladder; `src/lib/api.ts`: server calls
- `src/components/`: Logo, Avatar, Splash, Header, Landing, Gate, SignIn, SocialButtons, Setup, Lesson, Quiz, Result, Quests, Review, Explain, Squad, Portfolio, Saved, GuideTip, Stepper, FirstQuest, Countdown, MusicToggle, LevelUp
- `server/index.ts`: the Gemini course generator and Google/Apple token checks
- `server/features.ts`: mock exam, review, explain-it-back and career-path routes

## Remaining production work
Verify Apple sign-in after provider setup; add email verification and password reset flows; replace the currently illustrative squad experience with real multiplayer data; add server-side photo storage, scheduled reminders, rate limiting, and an LMS integration.

## Before wider launch
Review Firebase security rules, add rate limiting on `/api/course`, publish a privacy policy aligned with Nigeria's NDPA, and complete end-to-end account and cloud-sync testing.
