# From Batch 107 — IELTS Heaven

**By Maimun Islam** · Developed by **Maimun Islam Shehad**

A local-first, touch-aware teaching SPA with a persistent Smart Board, classroom utilities, and a resizable lesson/board workspace. No login, backend, API key, or paid service is required.

## Run the project

Requires **Node.js 20.19+** (or 22.12+) and npm.

```bash
cd from-batch-107
npm ci
npm run dev -- --host 0.0.0.0
```

Open the URL printed by Vite (normally `http://localhost:5173`). For another device on the same LAN, use the host computer's network IP, not `localhost`.

```bash
npm run typecheck
npm run build
npm run preview -- --host 0.0.0.0
```

Deploy the generated `dist/` directory to a static web host. Hash routing means no server-side route rewrites are needed. The default Vite base assumes deployment at the site's root; set `base` in `vite.config.ts` if deploying beneath a subdirectory. The preview server permits the Arena `.e2b.app` preview domain.

**Important:** browser data belongs to the site's exact origin (scheme, domain, port). Export a board backup before changing the deployment URL, switching browsers, or moving devices.

## What is implemented

### The teaching website
- Responsive, pastel-accented homepage with four large skill cards, five resource cards, and an Introduction card.
- Original, lightweight CSS/SVG classroom illustration and motion; reduced-motion support. All fonts and assets are bundled locally.
- All 22 registered routes, including the four skill pages, Notes subpages, Writing Task 1/2, Speaking Introduction/Cue Card/Follow-up, library destinations, and supplied Developer details.
- Intentionally empty lesson areas: **no fabricated IELTS lessons, questions, passages, essays, or answers**.
- Persistent HashRouter shell: route changes do not unmount the active board.
- Right-side navigation drawer, click/tap Notes expansion, and touch-operated Writing/Speaking dropdowns.
- Separate light/dark color grading, persisted theme, and global 90–150% classroom text scaling. Font controls are also available in the drawer on small screens.
- Search over registered routes and saved board files: live descriptions/categories, Ctrl/Cmd K, arrow navigation, Enter, Escape, and outside-click dismissal.
- Real, user-initiated Fullscreen API requests plus a usable in-page fallback when fullscreen is denied.

### Smart Board
- Board library: create, open, rename, duplicate, confirmed delete, saved boards, and recently opened boards.
- IndexedDB document persistence with a separate lightweight board-metadata index. Autosave is debounced 750 ms; the saving indicator reports Saving / Saved / Save failed. Explicit Save / Ctrl/Cmd S is available.
- Ten templates: blank, lined, grid, dotted, mind map, flowchart, vocabulary table, essay plan, IELTS writing sheet, and presentation canvas. Templates contain guides/structure only, not teaching content.
- Canvas handwriting with Pointer Events, coalesced pointer samples, smoothed paths, requestAnimationFrame scheduling, separate committed and live-preview canvas layers, and capped resolution scaling for high-DPI displays.
- Pen, pencil, highlighter, object eraser, line, arrow, rectangle, circle, triangle, editable multiline text, image insertion, select/move, hand pan, and transient laser pointer.
- Brush colors and custom color picker, width and opacity, including highlighter transparency.
- Selection move, duplicate, delete; undo/redo (last 40 document edits, within the current session).
- Layers: create, select, rename, show/hide, lock/unlock, reorder, delete. Locked layers cannot be drawn on, erased, moved, duplicated, or deleted until unlocked.
- Multiple slides: add, rename, duplicate, confirmed delete, reorder, real thumbnail strip, background changes, and large previous/next edge buttons.
- Two-finger pinch zoom and pan. Slide changes are deliberately **not** mapped to two-finger swipes.
- Fit/reset zoom, zoom buttons, Ctrl/Cmd +/- zoom, wheel pan, Ctrl/Cmd wheel zoom, and Space + drag pan.
- Current slide, layer, zoom, and pan stored with the board document.
- Separate board-focus mode with an always-accessible floating Exit Focus button and Escape support.

### Split-screen and classroom tools
- A single persistent board can sit beside normal pages; navigating between those pages preserves the board, slide, split ratio, and canvas instance.
- Pointer-operated divider with a **40 px grab area** and a visible pill handle; keyboard arrows also resize it.
- Direct 50/50, 65/35, and 35/65 presets, collapse, maximize board, and double-click/double-tap ratio cycling. Preferred ratio is persisted.
- Presentation mode removes website chrome and board editing clutter; slide chevrons remain available. It does not invent slides for empty lesson sections.
- Floating countdown / stopwatch with start, pause, resume, reset, and a visual time-up indication. Closing and reopening the widget preserves its running state while the app stays open.
- Local bookmarks for pages (including Home via the collection utility) and board resources.
- Separate local teacher notes: add, edit, delete. They never appear in student-facing lesson content by default.
- Reusable accessible `AnswerReveal` component, intentionally not populated with invented answers.

### Exports and backups
- **JSON**: complete editable board, including all slides, objects, embedded images, layers, backgrounds, and view settings.
- **PNG**: current slide, 1600 × 900, flattened on clean light paper (custom paper colors are preserved).
- **PDF**: all slides, landscape, clean paper; suitable for printing. White/theme-light ink is adapted to dark ink when exporting onto light paper, so it stays readable.
- JSON import creates a new board rather than overwriting an existing one. Imports validate slide/layer/object structure, drawing coordinates, and image types. Maximum import size: 60 MB. Image insertion limit: 12 MB.

## How to use it

1. Start on **IELTS Heaven**. Use a card, the drawer, or Ctrl/Cmd K to navigate.
2. Open **Smart Board** for the file library; select Blank Board or a template.
3. Or press **Teach with Smart Board** on a normal page to teach side by side. Use its dropdown for split presets/collapse/maximize. Drag the green divider to resize.
4. Draw on the canvas; the left tool rail scrolls when the screen is short. The panel button opens brush settings. Top-right controls open layers, backgrounds, exports, and keyboard help.
5. Use the bottom thumbnail strip and Add Slide control to organize a board.
6. Export JSON backups regularly. Open the Export panel for PNG/PDF and backup import.
7. The bottom-left utility dock holds the timer, teacher notes, bookmarks, and presentation control.

## Keyboard reference

| Action | Shortcut |
|---|---|
| Search | Ctrl/Cmd K |
| Undo | Ctrl/Cmd Z |
| Redo | Ctrl/Cmd Shift Z |
| Save board | Ctrl/Cmd S |
| Duplicate selection | Ctrl/Cmd D |
| Remove selection | Delete / Backspace |
| Zoom | Ctrl/Cmd + / − |
| Pan | Space + drag |
| Edit board text | Select then double-click, or use the selection control |
| Exit focus/presentation | Escape or floating exit button |
| Resize focused divider | Left / Right arrow; Enter cycles presets |

## Test it

The repository includes executable Chromium browser workflows, not just a visual checklist. Run the dev server in one terminal; in another:

```bash
npx playwright install --with-deps chromium
npm test
```

Tests target `http://localhost:5173`. They use fresh browser contexts and do not change your real browser's board files. Scripts create the `artifacts/` folder and save JSON results, screenshots, and sample exports there.

```bash
node tests/workflows.mjs        # navigation, saving, tools, exports, utilities
node tests/touch-and-files.mjs  # CDP touch input, gestures, file operations, display sizes
node tests/edge-cases.mjs       # fullscreen denial, invalid imports, tools, timer state
npm run typecheck
npm run build
npm audit
```

The implementation was tested with Chromium using mouse and emulated touch at 390×844, 768×1024, 1024×768, 1440×1080, 1920×1080, 2560×1440, and 3840×2160. See `TEST_REPORT.md` for results and bugs fixed. This is **not** a claim of validation on physical Smart TV hardware or every browser.

## Architecture / extension points

```text
src/
  App.tsx                    persistent shell, focus, split, utility state
  components/
    Navigation.tsx           logo, search, navbar, drawer
    Pages.tsx                homepage, intentional empty sections, board library
    Board.tsx                editing tools, slides, layers, panels, exports
    BoardCanvas.tsx          pointer input, drawing preview, pinch/pan, selection
    Utilities.tsx            timer, private notes, bookmark collection
    UI.tsx                   modal focus management, icon button, AnswerReveal
  lib/
    pages.ts                 single route/search metadata registry
    useBoards.ts             document state, history, autosave, file actions
    db.ts                    IndexedDB document + metadata persistence
    renderBoard.ts           shared rendering for canvas, thumbnails, exports
    boardTemplates.ts        template registry and document factories
    validateBoard.ts         backup validation
    utils.ts                 IDs, storage helpers, downloads
  types.ts                   board document / object / layer / slide types
  index.css, app.css         tokens, components, responsive/container queries
public/fonts/                locally hosted fonts and OFL licenses
```

To add a future lesson page, register its metadata in `src/lib/pages.ts` and render its content in `ContentPage` (or a dedicated component). Search and SPA destinations use that same registry, so registered content is indexed automatically. Use `AnswerReveal` for future answers and the `.readable` class for presentation-aware reading content. No external search service is involved.

## Honest scope and limitations

- **Local-first, not cloud-synced.** Clearing site data can permanently erase boards, notes, and bookmarks. Private/incognito storage can be temporary. Export JSON backups.
- Teacher notes are separate from lesson pages, **not encrypted or password-protected**. Anyone with access to this browser profile can access them.
- Fullscreen support depends on the browser, embedding permissions, and device. The in-page fallback keeps focus mode usable; it cannot remove browser tabs/address bars.
- Gesture testing used Chromium's emulated touch input, not a physical Smart TV, stylus, or palm-rejection digitizer. Test your actual hardware before classroom use. Two-finger slide swipes and optional three-finger gestures are intentionally absent.
- The eraser removes whole editable objects/strokes. This version does not include pixel erasure, pressure sensitivity, lasso/multi-selection, collaborative editing, object resize handles, or cloud accounts.
- The board is a fixed 16:9 logical canvas, not an infinite canvas. It supports pan/zoom; the rendering resolution is capped to avoid excessive memory usage on weaker devices.
- Exports are flattened. Reopen **JSON**, not PDF/PNG, for editable content. Template guides are backgrounds rather than selectable teaching objects.
- Undo history is session-only. Current board content and view settings are persisted. Multiple tabs editing the same board are not collaborative; the last save wins.
- Modals include focus trapping, labels, keyboard support, and visible focus states. A formal third-party WCAG audit has not been performed; canvas handwriting itself is visual rather than screen-reader-readable.
- Renaming and destructive confirmation use native browser prompt/confirm dialogs. A host that suppresses these dialogs may need to open the app directly rather than in a restrictive iframe.
- No service worker/offline installation is provided. The app has no runtime external services; a running local server or static host is required to load it.

---
Made by Maimun Islam Shehad. © 2026. All rights reserved.
