# Questborne update: what changed

Drop these files into your project (same paths). If you have edited any of the `src` files yourself,
apply the small edits listed instead of overwriting.

## New files
- `public/logo-mark.png` (book and star, transparent): header, splash and favicon
- `public/questborne-logo.png` (full logo, transparent)
- `src/lib/avatars.ts` (DiceBear helpers)

## Replaced files
- `src/components/Logo.tsx`: now shows `/logo-mark.png`
- `src/components/Avatar.tsx`: handles DiceBear URLs, photos and emoji; falls back to a smiley if an image fails
- `src/components/Gate.tsx`: DiceBear picker (style chips, shuffle, 6 avatars) plus photo upload
- `README.md`, `index.html`

## Small edits (if you changed these files yourself)
- `Header.tsx` and `Landing.tsx`: wordmark `Study<b>Hall</b>` becomes
  `<span className="leading-none">Questborne<small className="ml-2 align-middle text-[10px] font-bold tracking-[.35em] text-gold">ACADEMY</small></span>`
- `Landing.tsx`: the sample chip `🦊 Amaka` becomes `<Avatar value={diceUrl('adventurer', 'Amaka')} size={18} /> Amaka` (import `diceUrl` and `Avatar`)
- `Splash.tsx`: aria-label becomes `Welcome to Questborne Academy`
- `App.tsx`: import `{ diceUrl, randomSeeds }` from `./lib/avatars`; `NOBODY.avatar` becomes `diceUrl('adventurer', 'questborne')`;
  the `'🦁'` fallback in `onSocial` becomes `diceUrl('adventurer', randomSeeds(1)[0])`
- Delete `public/favicon.svg`

## Not changed
`server/index.ts`, `package.json`, `.env.example` (see my notes in chat). No new npm packages are needed.
