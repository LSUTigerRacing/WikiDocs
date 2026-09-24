# Mockups

Visual reference for WikiDocs. Four key screens as static HTML, one information-architecture diagram, and two historical Figma exports.

These are **reference, not source.** [`DESIGN.md`](../../DESIGN.md) is the contract and wins on any conflict — see [Known drift](#known-drift) below for the one place they already disagree.

## How to view them

The four HTML screens are fully self-contained — inline CSS, no scripts, no external requests, no build step. Open them directly:

```bash
open docs/mockups/key-main-page.html      # macOS
xdg-open docs/mockups/key-main-page.html  # Linux
start docs\mockups\key-main-page.html     # Windows
```

Or all four at once:

```bash
open docs/mockups/*.html
```

No server is required. If you want one anyway (to view over a network, or to avoid `file://` in some browsers):

```bash
python3 -m http.server 8000
# then browse to http://localhost:8000/docs/mockups/
```

### Install Manrope first

The screens ask for **Manrope** but do not load it over the network, so an unstyled-looking mockup usually means the font is missing and you are seeing your system sans-serif instead. Typography carries a lot of this design, so it is worth installing:

```bash
brew install --cask font-manrope        # macOS
```

Otherwise download it from [Google Fonts](https://fonts.google.com/specimen/Manrope) and install it locally. Nothing breaks without it — the layout is unaffected — but the weights and letter-spacing are tuned for Manrope and will read wrong in a fallback.

## The four screens

Each screen carries a comment block at the top of its `<style>` naming the design rules it demonstrates. That comment is the fastest way to see *why* a screen looks the way it does.

### `key-main-page.html` — the landing surface

Where an authenticated member arrives. Demonstrates the **Main Page as a system surface**: assembled from top-level system tags, with **no Edit tab**, because editable and per-team personalized do not compose.

Shows the *From your subsystem* block, the *Explore the team* tag grid with article counts, and the tagline **"Everything TigerRacing knows, in one place."** — which replaced a placeholder borrowed from Wikipedia that contradicted two non-goals.

Note the tag tiles are uniform: no tile is ever visually promoted, because the grid's job is to show the territory evenly.

→ Journey **UJ-1**, a first-year finding out what their subteam does.

### `key-article.html` — reading an article

The three-column shell: table-of-contents rail, body capped at the 66ch measure, appearance rail. Rails are separated by hairlines, never by background changes — the page should read as one sheet of paper with divisions, not three panels.

Demonstrates the **monochrome permission badge** (border weight and a lock glyph carry the level, never colour), the **role-variable tab row**, and tag chips. This screen is drawn in the `View`-only state, so there is no Edit tab at all — unavailable actions are **absent, not greyed out**.

→ Journey **UJ-2**, looking up one spec mid-task.

### `key-search-results.html` — search

Permission-filtered results. The detail worth noticing: **result counts are absolute**, never "12 results (3 hidden)". A count that reveals how much was filtered defeats the whole invisibility rule.

Also shows exact-title-match-ranks-first and the article card shell shared with the Main Page.

→ Journey **UJ-2**.

### `key-editor-conflict.html` — the editor, and the save conflict

Two states in one file: the rich-text editor, and the **save-blocked conflict state** below it.

This is the only screen in the system that uses amber, and that scarcity is the point — if a WikiDocs page is amber, work is at risk. The alert names all four facts (what happened, who saved, when they saved, when you opened your copy) and offers **side-by-side manual reconcile with no one-click "keep mine"**, because that button discards another member's work for the price of a misclick.

→ Journey **UJ-5**, two people colliding on the same article.

## `ia-2026-08-16.excalidraw` — information architecture

The full surface map: entry, discovery, read, contribute, and the cross-cutting chrome, with the routes between them. 120 elements, 77 labels.

Open it at **[excalidraw.com](https://excalidraw.com)** → *Open* → pick the file. It stays local to your browser; nothing is uploaded. The [Excalidraw VS Code extension](https://marketplace.visualstudio.com/items?itemName=pomdtr.excalidraw-editor) also opens it in-editor.

## `figma-article-page-1-18.png`, `figma-landing-17-74.png` — historical

The team's original Figma drafts, kept for provenance. **These are superseded.** They show two directions that were explicitly rejected:

- **Saturated lavender and yellow panel fills.** They read as placeholders and compete with prose at article length. The palette carries almost no filled colour as a direct result.
- **A single article previewed inline as "your subsystem."** It cannot show a newcomer the *range* of what exists, which is the entire job of that surface.

Do not build from these. They are here so nobody re-proposes those directions as though they were new.

## Known drift

The HTML screens predate one correction in `DESIGN.md`:

| Token | In these mockups | Canonical | Why |
|---|---|---|---|
| `ink-faint` | `#8B8278` | **`#786F66`** | The mockup value measures 3.6:1 against the ground and **fails WCAG AA**. It was darkened to 4.7:1 specifically because a reader parses a *"last edited"* timestamp to decide whether an article is still current — metadata here carries meaning, so it must be readable, not decorative grey. |

Every other colour in these files matches `DESIGN.md` exactly. If you eyedrop values off a mockup, check this one.

The mockups also use shorthand variable names (`--soft`, `--faint`, `--strong`) where the real token layer uses the full names (`ink-soft`, `ink-faint`, `rule-strong`). Build the token layer from `DESIGN.md`, not from these files.

## What has no mockup

**History, Tag index, Tag detail, Notifications, and the review surfaces.** They are composable from the component and state rules in `DESIGN.md`, but with thinner guidance than the four screens above.

**History is the first candidate** if a mock is wanted later — it has the one genuinely unusual rule in the system (revision *list* at `View`, *diffs* at `Edit`), and that split is load-bearing for section redaction rather than cosmetic.
