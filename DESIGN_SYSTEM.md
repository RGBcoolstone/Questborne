# Questborne Design System: the Guided Quest

Version 1 · for the Questborne Academy web app (React + TypeScript + Tailwind)

> **How to use this file with Claude (or Claude Code):** keep it in the repo root and start UI prompts with
> *"Read DESIGN_SYSTEM.md first, then build…"*. `CLAUDE.md` already points to it. Every new screen should pass
> the checklist in section 9 before it ships.

## 1. Why this exists

Players used to be dropped onto a full screen of options. The aim now is a game feel where you always know
**what to do next**, and the rest of the app reveals itself as you earn it.

The thinking comes from Nielsen Norman Group's article on **progressive disclosure** (Jakob Nielsen, 2006):
<https://www.nngroup.com/articles/progressive-disclosure/>. Summarised in our own words:

- Show only a few of the most important options first. Offer the larger set of specialised options **only when asked**.
- Whatever appears on the first screen signals "this matters". That helps novices prioritise and saves experts from scanning clutter.
- It improves **learnability, efficiency and error rate**. Research cited there found that focusing on core features does not trap people in a limited mental model.
- Two things must be right: (a) the **split** between first-screen and secondary features, and (b) it must be **obvious how to reach** the secondary level, with a visible control and a label that sets clear expectations (strong "information scent").
- Stay within **two levels**. Three or more levels get people lost; simplify or group instead.
- **Staged disclosure** (wizards) is the linear cousin: one step at a time, shown in order. Use it when steps have little interaction. Avoid it when people must jump back and forth.

## 2. Principles

| # | Principle | In Questborne |
|---|---|---|
| P1 | **One quest at a time** | Every screen has one primary action, styled as the violet `btn`. |
| P2 | **Core first, extras on request** | Secondary controls hide behind a labelled toggle ("More options", "More tools"). |
| P3 | **Linear tasks become stages** | Sign-up, Start a quest and every lesson are 3-step flows with a visible stepper. |
| P4 | **Earn your features** | Tabs unlock through play. Only the next locked feature is teased. |
| P5 | **Always show the way** | A Guide tip on each screen says what to do next, and toggles say what they reveal. |
| P6 | **Two levels, never three** | Level 1 = the screen. Level 2 = one toggle or one stage. Nothing deeper. |
| P7 | **Never hide what is needed to continue** | The primary action, errors and required fields are always visible. |
| P8 | **The player is in control** | Music is optional and mutable. Motion respects `prefers-reduced-motion`. |

## 3. Disclosure map (what is shown when)

| Screen | Shown first | Revealed on request (level 2) | Staged steps | Unlocked by |
|---|---|---|---|---|
| Landing | Headline, Sign up, Sign in, music toggle | n/a | n/a | always |
| Sign up | One decision per step | Photo upload sits beside the avatars | Pick your hero, Name your hero, Save your progress | n/a |
| Learn (Start a quest) | Notes, then stuck point | Language under **More options** | Your notes, Stuck point, Build | always |
| Lesson | The explanation | **More tools** (Listen, Save offline) | Learn it, See it, Prove it | course built |
| Boss exam | Questions and a Guide tip | n/a | n/a | last lesson done |
| Quests | Three daily quests | n/a | n/a | always |
| Explain it back | Concept, text box | Mic (if the browser supports it) | n/a | course built |
| Saved | List of saved courses | n/a | n/a | course built |
| Review | Topics due now | n/a | n/a | first boss exam |
| Portfolio | Career paths, profile | n/a | n/a | first boss exam |
| Squad | Weekly goal, leaderboard | n/a | n/a | level 2 |

Unlock logic lives in `src/lib/unlock.ts`. A new tab shows a gold **NEW** dot until it is opened, and a toast
announces the unlock. The nav shows **at most one** locked item ("🔒 Next unlock: Review · Beat your first boss exam").

## 4. Components

**Panel (`.card`)**: midnight panel, double brass-gold frame, gem on the top edge. One idea per panel.

**Guide tip (`GuideTip`)**: `role="note"`, compass avatar, "Guide:" in gold, one or two short sentences, optional small action.
Maximum one per screen area. It explains the next step, never repeats the heading.

**Stepper (`Stepper`)**: numbered circles, gold when done, the current label visible, others hidden on small screens.
Use for tasks of 2 to 4 steps. More than 4 steps means the task needs splitting.

**First Quest (`FirstQuest`)**: a three-item checklist (build a course, finish a lesson, defeat the boss). It disappears
when finished, so veterans never see it.

**Disclosure toggle**: a gold underlined text button with `aria-expanded`. The label names what is inside and sets
expectations, for example "More options: change the language". Never label it "Advanced" or "More".

**Buttons**: `btn` (violet, gold trim, pressed-down feel) for the one primary action; `btn-alt` (gold outline) for the rest.
Labels are verbs with a destination, for example "Next: see it", "Fight the boss ⚔️".

**Chips (`.chip`)**: small facts (level, XP, streak). Never actions, except the music and sign-out chips in the header.

**Quiz**: instant feedback in lessons (green and coral borders, one-line reason); no feedback until submit in exams.

**Toasts**: bottom pill, one at a time, two seconds. For rewards, unlocks and errors that do not block.

**Level-up overlay**: full-screen, confetti, dismisses on tap or after about three seconds. Reserved for real milestones.

**Music toggle**: 🔊/🔇 chip with `aria-pressed`. Present on landing and in the header.

**Avatar**: DiceBear image, uploaded photo or emoji (old saves). Falls back to 🙂 if an image fails to load.

## 5. Tokens

| Token | Value | Use |
|---|---|---|
| `night` | `#0A0D26` | page background |
| `deep` | `#070920` | header, overlays |
| `panel` | `#141A45` | cards |
| `line` | `#2A3170` | borders, tracks |
| `ink` | `#F3EEDC` | body text |
| `mute` | `#A8ADD6` | secondary text |
| `violet` | `#6C4DF0` | primary actions |
| `gold` | `#E0B84A` | trim, labels, guide, progress |
| `cyan` | `#19D3F3` | analogy accent |
| `mint` | `#3DDC97` | correct, success |
| `coral` | `#FF6B81` | wrong, errors |

Type: **Cinzel** (headings and wordmark), **Figtree** (body). Radius: 12px panels, 10 to 12px buttons, full-round chips.
Brand mark: `public/logo-mark.png` (open book and star). Full logo: `public/questborne-logo.png`.
The theme is dark only. Do not introduce a light theme without updating this file.

## 6. Copy and tone

- The Guide is warm, short and practical. It is never sarcastic and never shames a wrong answer.
- Name the next step, not the feature: "Paste a few paragraphs", not "Input field".
- Lead toggles and buttons with what the player gets: "Next: prove it".
- Errors say what to do: "Add a few lines of notes first", not "Invalid input".
- Rewards are specific: "+14 XP · Combo x3".

## 7. Accessibility

- Toggles use `aria-expanded`; steps use `aria-current="step"`; the Guide uses `role="note"`; toasts and timers use `role="status"` / `role="timer"`.
- Everything that is clickable is a real `<button>` or `<a>`.
- Respect `prefers-reduced-motion` (already disabled globally in `index.css`).
- Do not rely on colour alone: right and wrong answers also say "Correct." or "Not quite."
- Keep body text at 16px or larger and text contrast at WCAG AA.

## 8. Sound

- Only the **original** generated theme is used (`src/lib/music.ts`). Never add third-party game music (for example, Genshin Impact's soundtrack is copyrighted).
- Music never starts before a tap or key press. It plays on landing and sign-up, stops when the player enters the app, and can be switched back on from the header.
- Volume stays low (master gain 0.2). The mute choice is remembered.

## 9. Checklist for every new screen or feature

1. What is the **one** thing most players do here? Make it the only primary button.
2. Which controls do fewer than about 1 in 5 players need? Put them behind a labelled toggle.
3. Is the task linear with few interdependencies? Make it stages with a stepper. Otherwise keep it on one screen.
4. Could this wait until the player has earned it? Add it to the unlock ladder and give it a hint.
5. Does the label say what the player will find (information scent)?
6. Count the disclosure levels. If it is more than two, simplify.
7. Does a Guide tip say what to do next?
8. Can it be used with keyboard and screen reader, and does it work with reduced motion?
9. Is there exactly **one** way to reach the secondary content?

## 10. Anti-patterns

- Showing every tab and tool to a first-time player.
- A single long form for sign-up or setup.
- Vague toggles such as "Advanced" or "More".
- Wizards for fields that depend on each other.
- Three or more disclosure levels, or two different buttons that open the same extra content.
- Hiding errors or required fields behind a toggle.
- Unlocks with no explanation of how to earn them.

## 11. How to know it works

Instrument these once the backend exists, and review them with real student testing:

- Time from first load to first built course
- Share of new players who finish their first boss exam
- Drop-off per stage in sign-up and Start a quest
- Share of players who open each unlocked tab within a week
- Use of "More options" and "More tools" (if almost everyone opens one, move its contents to the first screen)

## 12. Responsive behaviour

The app is **mobile first** and tested at 320, 360, 375, 390, 430, 640, 768, 1024, 1440 and 844x390 (phone landscape).

**Header (one compact row on every screen size, always 58px tall):**
- Left: logo, plus the "Questborne" wordmark from 420px up and "ACADEMY" from 768px up.
- Middle: level chip (`LV 3`, plus the rank name from 640px), the XP bar, and the XP number from 640px.
- Right: the **profile button** (avatar, with the name from 640px). It opens a small menu with the streak, XP, **Music** and **Sign out**.
  This is the level-2 disclosure for secondary controls, so they never crowd the bar.
- Signed out (sign-up and sign-in screens): logo and a music toggle only. The stats appear once you are signed in.
- The header is sticky and uses the same width as the content below it (768px, then 1024px from `lg`).

**Layout:**
- One column on phones. From `lg` (1024px) a **player sidebar** appears beside the content: player card, today's quests and the next unlock.
- The tab bar is a **single horizontally scrolling row** on phones (the next tab peeks in as a hint) and wraps from `md` (768px).
- Steps and feature cards become three columns from `md`. App screens use a centred `max-w-3xl` column, widening to `max-w-5xl` with the sidebar from `lg`.
- **No sideways scrolling** at any width. If content can exceed 320px, hide or abbreviate it on small screens.
- **Landing nav:** logo, mute toggle and **Sign up** on phones. Below 360px the wordmark hides. **Sign in** joins at 640px+.

**Touch and text:** every button, toggle and link is at least 36px tall on every device (40px for the profile button). Body text is 16px or larger; secondary text is 14px at the smallest.

**Test matrix before shipping:** phone portrait and landscape, tablet portrait, laptop, large desktop, and browser zoom at 200%.

**Motion:** all animation is switched off under `prefers-reduced-motion`.

## 13. Colour combinations and contrast

All text pairs below were measured (WCAG 2.2 contrast ratio) and an automated audit of every visible text element on every screen found **no failures**.

| Use | Pair | Ratio | Result |
|---|---|---|---|
| Body text | `ink` on `night` | 16.5:1 | Pass AA |
| Body text on panels | `ink` on `panel` | 14.3:1 | Pass AA |
| Secondary text | `mute` on `night` | 8.8:1 | Pass AA |
| Secondary text on panels | `mute` on `panel` | 7.6:1 | Pass AA |
| Labels, Guide, links | `gold` on `night` | 10.1:1 | Pass AA |
| Gold on panels | `gold` on `panel` | 8.8:1 | Pass AA |
| Button text (light end) | `white` on `button top` | 4.7:1 | Pass AA |
| Button text (dark end) | `white` on `button bottom` | 6.8:1 | Pass AA |
| Active tab, level chip | `white` on `violet` | 5.3:1 | Pass AA |
| Correct answers | `mint` on `panel` | 9.4:1 | Pass AA |
| Errors | `coral` on `panel` | 6.1:1 | Pass AA |
| Analogy accent | `cyan` on `panel` | 9.2:1 | Pass AA |
| Badge text | `deep` on `gold` | 10.4:1 | Pass AA |

Rules:
- Body and secondary text must reach **4.5:1**; text 24px or larger (or 18.7px bold) needs **3:1**.
- Keep white button text on the button gradient `#7457F5` to `#5B3FD4` (lighter than `#7457F5` drops below 4.5:1).
- Gold is for labels, links and trim on dark panels only. Never put gold text on a light background.
- **Never use colour alone** to carry meaning: right and wrong answers also say "Correct." or "Not quite.", locked items carry a 🔒 and a hint, and new features carry a NEW dot and a toast.
- Disabled controls may be dimmed, but keep their text readable.
- The theme is dark only. A light theme needs its own palette and a fresh contrast audit.
