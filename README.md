# MivaStudy Hall

Concept prototype for Miva Open University students (not an official Miva product).
Upload your notes, say where you are stuck, and get a short AI-built course with
quizzes, a mini exam, XP, levels, streaks and badges.

**Stack:** React + TypeScript + Tailwind CSS (Vite), with a small Node/Express (TypeScript) API
that calls the Claude API so your key never reaches the browser. Config files are plain JavaScript.

## Run it
Needs Node 20+.

```bash
npm install
cp .env.example .env     # then put your ANTHROPIC_API_KEY in .env
npm run dev              # web on :5173, API on :8787
```

`npm run build` type-checks and builds the front end into `dist/`.

## What is here
- Sign-in gate limited to `@miva.edu.ng` (demo only, no email verification yet)
- Splash screen: slogan unscrambles over 4 seconds
- PDF/text upload, "where are you stuck", language choice
- AI mini-course: 3 lessons, a quiz after each, then a mini exam
- XP, levels, daily streak, badges (saved in the browser)

## Not built yet
Squads, spaced review, explain-it-back, timed mock exams, career paths, offline mode,
real accounts and email verification, Miva LMS integration.

## Before going live
Add accounts, rate limiting on `/api/course`, and a privacy policy (NDPA).
