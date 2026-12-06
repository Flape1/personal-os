# OS Design System

A minimal, dark-mode personal OS built for a university student juggling coursework and two side projects. Derived from the existing implementation in `src/app/` and `src/components/`. Refinements not yet in code are marked **Proposed**.

---

## 1. Design Principles

- **Minimal by subtraction**: Single column, no sidebars, no cards, no modals (only native `confirm()`/`alert()` for destructive or error paths). Every element earns its pixels.
- **Generous whitespace**: Vertical breathing room (`mt-14`, `mt-24`, `py-10`) replaces boxes, borders, and dividers as the primary grouping mechanism.
- **Calm defaults**: Low-contrast neutral grays (`#0a0a0a` canvas, `#e5e5e5` text) keep the workspace quiet so attention stays on the work rather than the UI.
- **Urgency without anxiety**: Deadlines use a four-step color ramp—grey → soft yellow → amber → red—paired with plain-language labels (`due today`, `2 days overdue`) and a soft cap ("Pick up to 3" / "Keep it to 3") to counter procrastination and overwhelm without alarms or badges.

---

## 2. Color Tokens

Global setup in `src/app/globals.css`: `color-scheme: dark`, canvas `#0a0a0a`, default ink `#e5e5e5`, text selection `#404040`.

### Neutral Scale (Tailwind `neutral-*`)

| Role | Value / Class | Usage |
| :--- | :--- | :--- |
| Canvas | `#0a0a0a` | Page background (`body`) |
| Elevated surface | `bg-neutral-900` | Floating dirty-backup pill |
| Selection | `#404040` | `::selection` highlight |
| Subtle divider | `divide-neutral-900`, `border-neutral-800` | Notes list dividers, form/rename underlines, timer pills |
| Focus / active border | `border-neutral-700`, `border-neutral-600`, `hover:border-neutral-500` | Floating backup border, focused form border, hovered pills |
| Primary text | `text-neutral-100`, `text-neutral-200` | Headings, active nav/filter, timer digits, task titles, note titles |
| Secondary / hover text | `text-neutral-300`, `text-neutral-400` | Note body, hover states, select/date field values |
| Muted metadata | `text-neutral-500` | Inactive nav links, section `h2`, date header, project labels, 4+ day due dates |
| Quiet / disabled | `text-neutral-600`, `text-neutral-700` | Empty states, hints, completed strikethrough, placeholders, footer links |

### Deadline Tones (`dueTone` in `src/lib/date.ts`)

| Condition | Class | Example Label |
| :--- | :--- | :--- |
| `daysUntil(due) < 0` | `text-red-400` | `1 day overdue`, `3 days overdue` (also Overdue hint) |
| `daysUntil(due) <= 1` | `text-amber-400` | `due today`, `due tomorrow` |
| `daysUntil(due) <= 3` | `text-yellow-200/80` | `in 2 days`, `in 3 days` |
| `daysUntil(due) > 3` | `text-neutral-500` | `in 5 days`, `Dec 18` |

Destructive hover actions (`Delete` task, `Delete` note, `Clear` completed) use `hover:text-red-400`.

### Project Dot Colors (`DEFAULT_PROJECTS` in `src/lib/data.ts`)

Rendered as `h-1.5 w-1.5 rounded-full` inline indicators (customizable via `<input type="color">` on `/tasks`):

- **University** (`uni`): `#f59e0b` (amber)
- **Project A** (`p1`): `#38bdf8` (sky)
- **Project B** (`p2`): `#a78bfa` (violet)

---

## 3. Typography

Fonts loaded via `next/font/google` in `src/app/layout.tsx` (`antialiased`) and mapped in `@theme inline`:
- `--font-sans`: `Geist` (UI, headings, tasks, notes)
- `--font-mono`: `Geist_Mono` (`os` wordmark, countdown timer)

| Style | Classes | Usage |
| :--- | :--- | :--- |
| Timer display | `font-mono text-6xl font-light tabular-nums` | Running `FocusTimer` countdown (`MM:SS`) |
| Page / editor title | `text-3xl font-light tracking-tight` | Time-of-day greeting, `Tasks`, `Notes`, note title input |
| Body / task title | Default (`text-base`), `leading-relaxed` in editor | Task titles, note body textarea |
| Controls & body copy | `text-sm` | Nav links, `os` wordmark, stats, empty states, form controls, chips, pills |
| Section & metadata | `text-xs` (`font-medium uppercase tracking-widest` for `h2`) | Section titles, hints, task project/due line, hover actions, footer |

Numeric counters (`doneToday`, `focusToday`, `streak`, countdown) use `tabular-nums` to prevent layout jitter.

---

## 4. Spacing & Layout

- **Shell** (`src/app/layout.tsx`): `mx-auto max-w-2xl px-6 pb-24` — centered single-column reading measure (~672px max).
- **Header rhythm**: `Nav` uses `py-10` with wordmark left and `gap-6` links right.
- **Section rhythm** (`Section.tsx`): `mt-14` between major blocks, `mb-3` between the section header row and content.
- **List rhythm**: Tasks use `py-2.5` (`gap-3`); Notes list uses `mt-10 divide-y divide-neutral-900` with `py-4` rows.
- **Footer & floating controls**: `Backup` footer sits at `mt-24`; dirty indicator floats at `fixed bottom-6 right-6`.
- **Hydration**: Pages gate on `useHydrated()` and return `null` before mount so localStorage-backed lists do not flash empty states.

---

## 5. Components & States

- **`Nav`** (`src/components/Nav.tsx`): `os` mono label + `Today`, `Tasks`, `Notes`. Active route uses `text-neutral-100`; inactive uses `text-neutral-500 hover:text-neutral-300`.
- **`Section`** (`src/components/Section.tsx`): Uppercase `h2` (`text-xs tracking-widest text-neutral-500`) + optional right-aligned `hint` slot (`text-xs text-neutral-600`, or semantic color/link).
- **`TaskItem`** (`src/components/TaskItem.tsx`):
  - *Open*: `h-4 w-4 rounded-full border border-neutral-600 hover:border-neutral-300`, `text-neutral-200` title, metadata line (`project` dot + name, `dueLabel` in `dueTone`).
  - *Completed*: Filled circle (`bg-neutral-600`), `text-neutral-600 line-through` title, due label hidden, `Today`/`Unpin` action hidden.
  - *Row actions*: Hidden at rest (`opacity-0`), revealed on `group-hover:opacity-100` or `focus-within:opacity-100` (`Today`/`Unpin`, `Delete`).
- **`TaskForm`** (`src/components/TaskForm.tsx`): Borderless inputs inside a `border-b border-neutral-800 pb-3 focus-within:border-neutral-600` container. Includes title input (`pinToday` switches placeholder and auto-pins to `todayKey()`), project `<select>`, `Due` `<input type="date">`, and `Add ↵` submit.
- **`FocusTimer`** (`src/components/FocusTimer.tsx`):
  - *Idle*: Flex row with open-task `<select>` and preset pill buttons (`25 min`, `50 min`, `rounded-full border border-neutral-800 hover:border-neutral-500`).
  - *Running*: Centered `text-6xl font-mono` countdown, active task title (or `"Focusing"`), and subtle `Stop` button. Logs whole elapsed minutes on stop or completion and fires a browser `Notification` when granted.
- **`Backup`** (`src/components/Backup.tsx`): Always renders quiet `Save backup` / `Restore backup` text actions in `<footer>`. When `hasData && current !== saved` (`dirty`), shows a floating `Save backup` pill (`fixed bottom-6 right-6 rounded-full border border-neutral-700 bg-neutral-900 shadow-lg`).
- **Notes list & editor** (`src/app/notes/page.tsx`):
  - *List*: `Notes` heading + `+ New`, chronological rows by `updatedAt` showing title (`"Untitled"` fallback) and `date · 80-char excerpt`.
  - *Editor*: Top bar (`← Notes`, `Delete` with `confirm()`), `text-3xl` title input (`autoFocus` when empty), `min-h-[60vh]` resize-none body textarea. Empty notes (blank title and body) are discarded on `← Notes`.

---

## 6. Interaction Rules

- **Hover-revealed chrome**: Secondary row actions (`Today`/`Unpin`, `Delete`) stay invisible until row hover or `focus-within` to keep task lists scannable.
- **Direct entry & keyboard**: `TaskForm` submits on `Enter` (`Add ↵`); new notes focus the title immediately; inputs use `outline-none` and signal focus via container underline (`focus-within:border-neutral-600`) or cursor.
- **Safe deletion**: Task deletion is immediate; deleting a note or replacing data via backup restore prompts native `confirm()`.
- **Proposed**: Add `Escape` to return from the Note editor to the list, and replace immediate task delete / native `confirm()` with an undo toast or inline two-step confirm (`Confirm?`) so keyboard flow stays inside the page.

---

## 7. Accessibility Notes

**Present in code**:
- `TaskItem` toggle has dynamic `aria-label` (`"Mark complete"` / `"Mark incomplete"`).
- `focus-within:opacity-100` exposes hover-hidden task actions to keyboard Tab navigation.
- Date input in `TaskForm` is wrapped in a `<label>` (`Due`), and pages follow `nav` → `main` → `section` → `footer` landmarks with `h1`/`h2` hierarchy.

**Proposed refinements**:
- **Contrast**: `text-neutral-600` (`#525252`) and `text-neutral-700` (`#404040`) on `#0a0a0a` fall below WCAG AA 4.5:1; bump readable hints, placeholders, and footer links to at least `text-neutral-500` (`#737373`, ~4.3:1) or `text-neutral-400` (`#a3a3a3`, ~8:1).
- **Focus rings**: Inputs and buttons currently rely on `outline-none` or browser defaults; add `focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500 rounded-sm` across links, buttons, `<select>`, and `TaskItem` toggles.
- **Semantics & ARIA**: Add `aria-current="page"` on active `Nav` links, `aria-pressed` on `TasksPage` filter chips, `aria-label` on `FocusTimer`'s task `<select>` and `/tasks` project color/name inputs, and `aria-live="polite"` on timer start/completion announcements (not every second tick).
- **Touch targets**: Increase hit area on `TaskItem`'s `h-4 w-4` circle (e.g., `p-1.5 -m-1.5` wrapper) and hover-only actions on touch devices (`@media (hover: none)` or always-visible subtle actions on small screens).

---

## 8. Do / Don't

| Do | Don't |
| :--- | :--- |
| Keep pages within `max-w-2xl` with generous `mt-14` section spacing | Add cards, sidebars, background fills, or heavy borders around lists |
| Reserve color strictly for `dueTone` urgency and 6px project dots | Use saturated colors for decorative chrome, streaks, or nav states |
| Limit "Today's focus" visually to 1–3 pinned items | Introduce multi-column Kanban boards, sub-tasks, or priority matrices |
| Use `tabular-nums` on every counter, timer, and date stat | Allow countdown digits or stats to shift width while ticking |
| Keep new controls inline, borderless, or `rounded-full` outline pills | Introduce modal dialogs, dropdown menus, or multi-step wizards |
