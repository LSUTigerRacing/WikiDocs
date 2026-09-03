---
name: WikiDocs
description: Visual identity for TigerRacing's permissioned documentation wiki — a reading-first system where long articles are the product.
status: final
updated: 2026-08-17
sources:
  - ../../prds/prd-WikiDocs-2026-08-15/prd.md
  - ../../prds/prd-WikiDocs-2026-08-15/addendum.md
experience: ./EXPERIENCE.md

colors:
  ground: '#FBFAF7'
  surface: '#FFFEFC'
  fill: '#F3F0EA'
  ink: '#1C1720'
  ink-soft: '#6E6472'
  ink-faint: '#786F66'
  rule: '#E6E1DA'
  rule-soft: '#F0ECE5'
  rule-strong: '#C9C2B8'
  accent: '#510087'
  alert: '#8A5F0B'
  alert-surface: '#FBF6EA'
  ground-dark: '#16131A'
  surface-dark: '#1E1A23'
  fill-dark: '#262030'
  ink-dark: '#EDE9F0'
  ink-soft-dark: '#A79EB2'
  ink-faint-dark: '#8F8699'
  rule-dark: '#302A38'
  rule-soft-dark: '#262030'
  rule-strong-dark: '#3D3547'
  accent-dark: '#C6A3EF'
  alert-dark: '#E0B473'
  alert-surface-dark: '#2A2213'

typography:
  display:
    fontFamily: Manrope
    fontSize: '2rem'
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: '-0.035em'
  title:
    fontFamily: Manrope
    fontSize: '1.72rem'
    fontWeight: 800
    lineHeight: 1.14
    letterSpacing: '-0.03em'
  heading:
    fontFamily: Manrope
    fontSize: '1.24rem'
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: '-0.02em'
  subheading:
    fontFamily: Manrope
    fontSize: '1rem'
    fontWeight: 700
    lineHeight: 1.35
  body:
    fontFamily: Manrope
    fontSize: '0.94rem'
    fontWeight: 400
    lineHeight: 1.6
  ui:
    fontFamily: Manrope
    fontSize: '0.84rem'
    fontWeight: 500
    lineHeight: 1.45
  meta:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: '0.74rem'
    fontWeight: 400
    letterSpacing: '0.02em'
  label:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: '0.63rem'
    fontWeight: 700
    letterSpacing: '0.13em'

rounded:
  sm: '3px'
  md: '5px'
  lg: '6px'
  full: '9999px'
  DEFAULT: '5px'

spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '5': '22px'
  '6': '30px'
  gutter: '26px'
  rail-left: '216px'
  rail-right: '200px'
  measure: '66ch'

components:
  header:
    background: '{colors.surface}'
    border-bottom: '1px solid {colors.rule}'
    padding: '13px {spacing.gutter}'
    logo-color: '{colors.accent}'
  tab-bar:
    font: '{typography.ui}'
    rest-color: '{colors.ink-soft}'
    active-color: '{colors.ink}'
    active-weight: 700
    active-underline: '2px solid {colors.accent}'
    border-bottom: '1px solid {colors.rule}'
    gap: '20px'
  permission-badge:
    font: '{typography.label}'
    text-transform: uppercase
    padding: '3px 8px'
    rounded: '{rounded.sm}'
    background: transparent
    everyone-border: '1px solid {colors.rule-strong}'
    everyone-color: '{colors.ink-soft}'
    trusted-border: '2px solid {colors.rule-strong}'
    trusted-color: '{colors.ink}'
    secret-border: '2px double {colors.rule-strong}'
    secret-color: '{colors.ink}'
    secret-weight: 800
    restricted-glyph: lock
  tag-chip:
    font: '{typography.ui}'
    color: '{colors.accent}'
    border: '1px solid {colors.rule-strong}'
    background: transparent
    rounded: '{rounded.full}'
    padding: '3px 10px'
  toc-rail:
    width: '{spacing.rail-left}'
    border-right: '1px solid {colors.rule-soft}'
    link-color: '{colors.accent}'
    nested-color: '{colors.ink-soft}'
  appearance-panel:
    width: '{spacing.rail-right}'
    border-left: '1px solid {colors.rule-soft}'
    selected-marker: '4px solid {colors.accent}'
  conflict-alert:
    background: '{colors.alert-surface}'
    border: '1px solid #E4D3A8'
    border-left: '3px solid {colors.alert}'
    rounded: '0 {rounded.md} {rounded.md} 0'
    padding: '14px 17px'
  article-card:
    background: '{colors.surface}'
    border: '1px solid {colors.rule}'
    rounded: '{rounded.lg}'
    padding: '18px 20px'
  tag-tile:
    background: '{colors.surface}'
    border: '1px solid {colors.rule}'
    rounded: '{rounded.lg}'
    padding: '13px 15px'
    count-color: '{colors.accent}'
  button-primary:
    background: '{colors.accent}'
    color: '{colors.surface}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
    font-weight: 600
  button-ghost:
    background: transparent
    color: '{colors.ink-soft}'
    border: '1px solid {colors.rule-strong}'
    rounded: '{rounded.md}'
    padding: '8px 16px'
---

# WikiDocs — Design

Visual reference: [`mockups/key-main-page.html`](mockups/key-main-page.html) · [`mockups/key-article.html`](mockups/key-article.html) · [`mockups/key-search-results.html`](mockups/key-search-results.html) · [`mockups/key-editor-conflict.html`](mockups/key-editor-conflict.html). Colour exploration, including the four rejected directions, in [`.working/color-themes-1.html`](.working/color-themes-1.html). Original team drafts: [`imports/figma-article-page-1-18.png`](imports/figma-article-page-1-18.png), [`imports/figma-landing-17-74.png`](imports/figma-landing-17-74.png).

**This spine wins on conflict with any mock, wireframe, or Figma import.** Where the imported Figma frames disagree with what follows, the frames are historical.

## Brand & Style

WikiDocs is **reading-first**. The core act is not clicking around — it is one person reading two thousand words about brake fluid and coming away able to act. Everything visual serves that, and the direction is named *Deep Ink*: warm paper grounds, high-contrast text, and almost no filled colour anywhere in the interface.

The brand purple `{colors.accent}` behaves like an ink rather than a brand wash. It appears in the wordmark, in links, in tag chips, and as the 2px underline on an active tab — and essentially nowhere else. There are no coloured headers, no gradient panels, no tinted cards. When the eye finds colour on a WikiDocs page, that colour is almost always something to click.

This is a deliberate rejection of the earlier Figma direction, which used saturated lavender and yellow panel fills. Those read as placeholders for content areas; at article length they compete with the prose they contain.

The register is **collegiate technical, not corporate**. Warm neutrals rather than blue-greys keep it from feeling like enterprise software, which matters for a tool built by students who have to want to open it. But nothing is decorative: an article page is a document, and it should look like one.

## Colors

**`{colors.ground}` / `{colors.surface}`** — Warm off-whites, a half-step apart. Ground is the page; surface is anything raised onto it (cards, the header, the editor canvas). The warmth is the single most identity-carrying decision in the palette — a neutral grey ground would make this any documentation tool.

**`{colors.fill}`** — The recessed tone, for search inputs, editor toolbars, and table headers. Reads as *not-yet-filled* rather than as a raised surface.

**`{colors.ink}`** — Near-black with a violet bias, so body text sits in the same family as the accent rather than beside it. **`{colors.ink-soft}`** carries secondary prose and inactive tabs; **`{colors.ink-faint}`** carries metadata, timestamps, and section labels.

**`{colors.accent}`** — The fixed brand purple, `#510087`, supplied by the team. Used for: the wordmark, links, tag chips, active-tab underline, article counts, and the primary button. Never used as a large fill in light mode, and never used to indicate state or severity.

**`{colors.rule}` / `{colors.rule-soft}` / `{colors.rule-strong}`** — Three weights of separation, doing the work that boxes and shadows do elsewhere. Soft for within-content division, standard for component edges, strong for anything that must read as a control boundary (badge borders, ghost buttons).

**`{colors.alert}` / `{colors.alert-surface}`** — Warm amber, the palette's only non-purple accent, reserved exclusively for **the save-conflict state**. This is the one place the interface must interrupt someone, and the scarcity is the point: if a WikiDocs page is amber, work is at risk.

**Dark mode** is a warm-neutral dark, not blue-black — `{colors.ground-dark}` retains the violet bias so the two modes read as one system. The accent lightens to `{colors.accent-dark}` to hold contrast against dark grounds; the raw `#510087` fails legibility there and must never be used on dark.

**Colour never encodes permission.** See *Do's and Don'ts*.

### Measured contrast

Load-bearing pairs, verified rather than assumed. Target is WCAG AA (4.5:1 for normal text, 3:1 for large text and UI boundaries).

| Pair | Light | Dark |
|---|---|---|
| `ink` on `ground` | 16.9:1 | 15.3:1 |
| `ink-soft` on `ground` | 5.4:1 | — |
| `ink-faint` on `ground` | 4.7:1 | 5.3:1 |
| `accent` on `ground` | 11.8:1 | 8.7:1 (`accent-dark`) |
| **raw `accent` on `ground-dark`** | — | **1.5:1 — forbidden** |

`{colors.ink-faint}` was darkened from an earlier `#8B8278` (3.6:1, failing) specifically because UJ-4 turns on a reader parsing a *"last edited"* timestamp to decide whether an article is current. Metadata in this product carries meaning, so it must be readable, not decorative grey.

## Typography

Manrope throughout, at weights 400 through 800. It is a geometric sans with enough width in the lowercase to hold up at body sizes for long reads, and enough character at 800 to carry a title without a second display face. **This is a deliberate single-family system** — a serif body was considered and rejected; the team's stated preference is sans-serif throughout.

The one exception is **`{typography.meta}` and `{typography.label}`, which are monospace**. Everything mechanical uses it: timestamps, revision counts, article counts, section labels, and the permission badge. The rule is legible in use — *if it is a machine fact, it is monospace; if it is a human sentence, it is Manrope.*

The ramp is deliberately short — display, title, heading, subheading, body, ui, meta, label. Articles are written by engineers under time pressure, not designers; a deep type scale would only be applied inconsistently.

Body text holds to `{spacing.measure}` (66ch). Titles and headings take `text-wrap: balance`. Uppercase labels always carry `{typography.label.letterSpacing}` — uppercase without tracking is the fastest way to make this system look unconsidered.

**Reader text sizing** (small / medium / large) scales `{typography.body}` and its descendants only. Chrome, labels, and metadata never scale — a member who sets Large wants the article bigger, not the navigation.

## Layout & Spacing

The article is a **three-column shell**: `{spacing.rail-left}` table-of-contents rail, a fluid centre column capped at `{spacing.measure}`, and a `{spacing.rail-right}` appearance rail. Rails are separated by `{colors.rule-soft}` hairlines, never by background changes — the page reads as one sheet of paper with divisions, not as three panels.

The Main Page drops the left rail (no table of contents on a surface with no headings) and keeps the right one, so the appearance control stays in a constant screen position across surfaces.

Spacing is a 4px-based scale. `{spacing.gutter}` is the standing page margin. Sibling groups are laid out with flex or grid `gap` rather than per-element margins.

v1 is **desktop-first at a comfortable 1180px content maximum**; mobile is explicitly deferred (see EXPERIENCE.md *Responsive & Platform*). Layouts should still reflow rather than break — rails collapse above content below roughly 900px — but no mobile-specific design work is in scope.

## Elevation & Depth

**There is essentially no elevation.** No shadows on cards, panels, tiles, or the header. Depth is expressed entirely through the two-step tonal relationship between `{colors.ground}` and `{colors.surface}`, plus hairline rules.

The single licensed shadow is on genuinely floating layers — a modal or an overlay that sits above the page — and even then it stays soft and low-contrast. A documentation wiki that casts shadows everywhere looks like a dashboard, and this is not a dashboard.

## Shapes

Radii are small and consistent: `{rounded.sm}` on badges and inline marks, `{rounded.md}` on buttons, inputs, and toolbars, `{rounded.lg}` on cards and tiles. `{rounded.full}` is used **only** on tag chips — their pill shape is what distinguishes a tag from a button at a glance, and it is the one place the system permits a fully round form.

Nothing is more rounded than `{rounded.lg}` except tag chips. Softer corners would push the register toward consumer app, away from reference document.

## Components

### Header
Persistent across every surface. Wordmark in `{colors.accent}` with the `TigerRacing Encyclopedia` lockup beneath at `{typography.label}` scale, a full-width search field in `{colors.fill}`, a notifications bell, and the account cluster. The header never changes between surfaces — it is the one fixed thing.

### Tab bar
The article's mode switcher. Up to five tabs, **rendered conditionally by role** (see EXPERIENCE.md *Component Patterns*). Rest state is `{colors.ink-soft}`; active is `{colors.ink}` at weight 700 with a `2px` `{colors.accent}` underline. No pills, no boxes, no background fills — tabs are text with a rule beneath.

### Permission badge
Sits directly beneath the article title. **Monochrome by decision** — form carries the meaning, not colour:

| Level | Border | Glyph | Weight |
|---|---|---|---|
| `everyone` | 1px solid `{colors.rule-strong}` | none | 700 |
| `trusted` | 2px solid `{colors.rule-strong}` | lock | 700 |
| `secret` | 2px double `{colors.rule-strong}` | lock | 800 |

The scale is deliberately monotonic: more restriction reads as more border. The lock appears only on restricted levels, so its presence alone signals *this is not open*.

### Tag chip
Pill, transparent fill, `{colors.rule-strong}` hairline, label in `{colors.accent}`. Always a link to tag browse. Rendered directly under the permission badge on articles, and as the label on Main Page tiles.

### Table-of-contents rail
Generated from article headings, two levels deep. Top-level entries in `{colors.accent}`, nested entries in `{colors.ink-soft}` and indented. Renders only at three or more headings. **Redacted sections never appear here** — see EXPERIENCE.md.

### Appearance panel
Right rail, persistent. Three radio options for text size, the selected one marked with a `4px` `{colors.accent}` ring. Below it, the plain-language permission line for the current surface.

### Conflict alert
The amber exception. Full-width band above the reconcile columns, `3px` `{colors.alert}` left edge on `{colors.alert-surface}`. Headline states what happened in one sentence; body names who saved, when, and when the reader opened their copy.

### Article card
The Main Page's primary block and the search result row share this shell: `{colors.surface}` on `{colors.rule}` hairline at `{rounded.lg}`. Title at `{typography.heading}` in `{colors.accent}` when it links; a `{typography.label}` kicker above it when the card needs a category ("Brakes · start here"); supporting prose at `{typography.body}` in `{colors.ink-soft}`. Nested article lists inside the card are separated by `{colors.rule-soft}` hairlines with the timestamp right-aligned in `{typography.meta}`.

### Tag tile
The Main Page grid unit — one per top-level system Tag. `{typography.subheading}` name, one line of `{typography.body}` description in `{colors.ink-faint}`, and the article count in `{typography.meta}` `{colors.accent}`. Tiles are uniform; no tile is ever visually promoted above the others, because the grid's job is to show the territory evenly.

### Buttons
`button-primary` is filled `{colors.accent}` with `{colors.surface}` text — used once per screen at most. `button-ghost` is transparent with a `{colors.rule-strong}` hairline for secondary and destructive-adjacent actions. There is no third button style.

## Do's and Don'ts

**Do** keep colour scarce enough that finding it means something. On a well-built WikiDocs page, nearly every purple thing is a link.

**Do** use the rule weights instead of reaching for shadows or background fills to separate content.

**Do** let the article column breathe at `{spacing.measure}`. Full-width body text is the fastest way to make a long article unreadable.

**Do** scale only body text with the reader's size preference — never chrome.

**Don't** use colour to indicate permission level. This was explicitly decided: permission reads through border weight, style, and the lock glyph. A future contributor will be tempted to make `secret` red — the whole point is that classification is not a warning, and a wiki speckled with red badges reads as hostile.

**Don't** use `{colors.alert}` for anything except save conflicts. Its value is entirely in its rarity.

**Don't** use raw `{colors.accent}` on dark grounds — use `{colors.accent-dark}`. `#510087` on `#16131A` fails contrast badly.

**Don't** reintroduce filled colour panels for content regions. The lavender and yellow blocks in the original Figma frames were placeholders, and they are not part of this system.

**Don't** add a second typeface. Reader typeface *selection* is a scoped v2.5 feature and will extend the existing size preference — it is not licence to introduce a display face now.
