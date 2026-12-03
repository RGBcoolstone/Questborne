# Questborne Academy: notes for Claude Code

- Read `DESIGN_SYSTEM.md` before changing any UI. It defines the guided, progressive-disclosure approach
  (one primary action per screen, staged flows, labelled "More" toggles, earned unlocks, a Guide tip on each screen).
- Preserve the existing look: dark "fantasy academy" theme, brass-gold framed panels, Cinzel headings. Do not redesign from scratch.
- Stack: React + TypeScript + Tailwind (Vite) front end; Node/Express server in `server/` using Google Gemini (`GEMINI_API_KEY`).
- Colours and fonts live in `tailwind.config.js`; shared component styles are in `src/index.css`.
- Local storage keys use the `qb_` prefix (older `sh_` keys are migrated by `src/lib/storage.ts`).
- Music is an original generated loop in `src/lib/music.ts`. Never add copyrighted game music.
- Avatars come from DiceBear's HTTP API via `src/lib/avatars.ts`; use random seeds, never emails or names.
- Never commit a real API key. Keys belong in `.env` only.
