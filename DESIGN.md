# OS Design System

A minimal personal OS (dark by default, with light and system modes) built for a university student juggling coursework and two side projects. Derived from the existing implementation in `src/app/` and `src/components/`. Refinements not yet in code are marked **Proposed**.

---

## 1. Design Principles

- **Minimal by subtraction**: Single column, no sidebars, no cards, no modals (only native `confirm()`/`alert()` for destructive or error paths). Every element earns its pixels.
- **Generous whitespace**: Vertical breathing room (`mt-14`, `mt-24`, `py-10`) replaces boxes, borders, and dividers as the primary grouping mechanism.
- **Calm defaults**: Low-contrast neutral grays (`#0a0a0a` canvas / `#d4d4d4` ink in dark; `#fafafa` canvas / `#404040` ink in light) keep the workspace quiet so attention stays on the work rather than the UI.
- **Urgency without anxiety**: Deadlines use a four-step color ramp—grey → soft yellow → amber → red—paired with plain-language labels (`due today`, `2 days overdue`) and a soft cap ("Pick up to 3" / "Keep it to 3") to counter procrastination and overwhelm without alarms or badges.

---

## 2. Color Tokens

Themes are driven by semantic CSS variables in `src/app/globals.css`, exposed as Tailwind v4 utilities via `@theme inline` (`--color-*`).

- **Dark (default)**: Defined on `:root` with `color-scheme: dark`.
- **Light**: Applied via `[data-theme="light"]` on `<html>` with `color-scheme: light` so native controls (`<select>`, `<input type="date">`) match the active theme.
- **Persistence & no-flash**: Choice (`"dark"` | `"light"` | `"system"`, defaulting to `"dark"`) is stored in `localStorage` under `os.theme`, resolved before first paint by an inline `<head>` script in `src/app/layout.tsx`, and synced on mount/OS change via `useTheme()` (`src/lib/theme.ts`).

### Semantic Surface, Border & Text Tokens

| Token | Utility Examples | Dark (`:root`) | Light (`[data-theme="light"]`) | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg` | `bg-bg` | `#0a0a0a` | `#fafafa` | Page canvas (`body`) |
| `--surface` | `bg-surface` | `#171717` | `#ffffff` | Elevated floating `Save backup` pill |
| `--subtle` | `bg-subtle`, `divide-subtle` | `#171717` | `#ededed` | Notes list dividers, project progress track |
| `--line` | `border-line` | `#262626` | `#e5e5e5` | Form underlines, subtask indent border, timer pill border, rename input |
| `--line-strong` | `border-line-strong`, `bg-line-strong` | `#404040` | `#d4d4d4` | Floating backup border, inactive focus bars |
| `--selection` | `::selection` | `#404040` | `#d4d4d4` | Text selection highlight |
| `--fg` | `text-fg` | `#f5f5f5` | `#171717` | Headings, active nav/filter, timer digits, task titles, note titles, stat values |
| `--ink` | `text-ink`, `bg-ink` | `#d4d4d4` | `#404040` | Body ink, note body, insights, subtask titles, timer pills, today's focus bar, hover states |
| `--accent` | `text-accent` | `#a3a3a3` | `#525252` | Select/date field values, footer hover |
| `--muted` | `text-muted` | `#737373` | `#666666` | Inactive nav links, section `h2`, date header, project labels, `Add ↵`, 4+ day due dates |
| `--faint` | `text-faint`, `bg-faint`, `border-faint` | `#525252` | `#9a9a9a` | `os` wordmark, empty states, hints, completed strikethrough, check circles, placeholders, footer |
| `--picker-filter` | `::-webkit-calendar-picker-indicator` | `invert(0.6)` | `opacity(0.55)` | Muted native date-picker icon |

### Deadline & Status Tones (`dueTone` in `src/lib/date.ts` & Review)

| Token / Class | Condition / Usage | Dark | Light | Example Label |
| :--- | :--- | :--- | :--- | :--- |
| `--danger` (`text-danger`) | `daysUntil(due) < 0`, missed deadline, destructive hover (`Delete`, `Clear`) | `#f87171` | `#dc2626` | `1 day overdue`, `3 days overdue` |
| `--warn` (`text-warn`) | `daysUntil(due) <= 1`, late deadline | `#fbbf24` | `#b45309` | `due today`, `due tomorrow` |
| `--soon` (`text-soon`) | `daysUntil(due) <= 3` | `rgb(254 240 138 / 0.8)` | `#a16207` | `in 2 days`, `in 3 days` |
| `--muted` (`text-muted`) | `daysUntil(due) > 3` | `#737373` | `#666666` | `in 5 days`, `Dec 18` |
| `--ok` (`text-ok`) | Deadline met on time (`/review`) | `rgb(52 211 153 / 0.8)` | `#047857` | `on time` |

### Project Dot Colors (`DEFAULT_PROJECTS` in `src/lib/data.ts`)

Rendered as `h-1.5 w-1.5 rounded-full` inline indicators and `/review` project bars (customizable via `<input type="color">` on `/tasks`). In light mode, `--dot-filter: brightness(0.85) saturate(1.15)` keeps stored hex values legible against `#fafafa` without altering user data:

- **University** (`uni`): `#f59e0b` (amber)
- **Project A** (`p1`): `#38bdf8` (sky)
- **Project B** (`p2`): `#a78bfa` (violet)
- **Inbox** (`/review` uncategorized): `var(--faint)`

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

- **`Nav`** (`src/components/Nav.tsx`): `os` mono label + `Today`, `Tasks`, `Notes`, `Review`, plus a minimal `Dark` / `Light` / `System` text toggle. Active route uses `text-fg`; inactive uses `text-muted hover:text-ink`.
- **`Section`** (`src/components/Section.tsx`): Uppercase `h2` (`text-xs tracking-widest text-neutral-500`) + optional right-aligned `hint` slot (`text-xs text-neutral-600`, or semantic color/link).
- **`TaskItem`** (`src/components/TaskItem.tsx`):
  - *Open*: `h-4 w-4 rounded-full border border-neutral-600 hover:border-neutral-300`, `text-neutral-200` title, metadata line (`project` dot + name, `dueLabel` in `dueTone`).
  - *Completed*: Filled circle (`bg-neutral-600`), `text-neutral-600 line-through` title, due label hidden, `Today`/`Unpin` action hidden.
  - *Row actions*: Hidden at rest (`opacity-0`), revealed on `group-hover:opacity-100` or `focus-within:opacity-100` (`Today`/`Unpin`, `Delete`).
- **`TaskForm`** (`src/components/TaskForm.tsx`): Borderless inputs inside a `border-b border-line pb-3 focus-within:border-faint` container. Includes title input (`pinToday` switches placeholder and auto-pins to `todayKey()`), project `Select` (with `ProjectMark`), `DatePicker`, and `Add ↵` submit.
- **`FocusTimer`** (`src/components/FocusTimer.tsx`):
  - *Idle*: Flex row with open-task `Select` and preset pill buttons (`25 min`, `50 min`, `rounded-full border border-line hover:border-muted`).
  - *Running*: Centered `text-6xl font-mono` countdown, active task title (or `"Focusing"`), and subtle `Stop` button. Logs whole elapsed minutes on stop or completion and fires a browser `Notification` when granted.
- **Custom UI primitives** (`src/components/ui/`):
  - **`DatePicker`** (`DatePicker.tsx`): Quiet text trigger (`"Due"`, `"Today"`, `"Tomorrow"`, or `"Fri, Dec 12"`) opening a `bg-surface` `border-line` `rounded-lg` calendar popover with quick chips (`Today`, `Tomorrow`, `Next week`, `Clear`), month navigation, ringed today, inverse `bg-fg text-bg` selection, and full arrow-key grid navigation.
  - **`Select`** (`Select.tsx`): Plain text + chevron trigger opening a `bg-surface` listbox popover with `bg-subtle` hover/active highlight, selected checkmark, optional leading node (`ProjectMark`) and right-side tag (`free`), type-ahead/arrow keyboard navigation, and an inline filter input when there are > 12 options (e.g. Learn provider models).
  - **`ColorSwatches`** (`ColorSwatches.tsx`): Dot trigger in the `/tasks` project editor opening a small popover row of 8 curated swatches compatible with both dark and light themes via `--dot-filter`.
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
