# Test report — From Batch 107

Date: **6 December 2026**

## Environment
- Node.js 20.20.2
- Vite 7.3.8 / React 18 / TypeScript
- Playwright Chromium 159, headless Linux
- Mouse input plus Chrome DevTools Protocol touch events
- Fresh, isolated browser contexts

## Automated results

**38 workflow/check groups passed** across the three test scripts. Each group contains several assertions. Reports are written to `artifacts/test-results.json`, `artifacts/touch-results.json`, and `artifacts/edge-results.json`.

### Main workflows — 18 passing groups
1. Homepage has all ten destinations; Writing/Speaking touch-click dropdowns navigate.
2. Drawer opens/closes; Notes expands/collapses; theme survives refresh.
3. Keyboard search, matching routes, direct navigation, and no-match feedback.
4. Global font scaling survives refresh.
5. Board creation and real mouse stroke persistence.
6. Undo and redo modify persisted objects.
7. SPA route navigation preserves the same canvas DOM instance and drawing.
8. Split presets, drag resize, and divider cycling.
9. Shape, text, and real embedded image insertion; brush color/size/opacity.
10. Layer creation, locking, edit protection, unlocking, and hiding.
11. Slide add/duplicate/reorder/delete and background changes.
12. Save, reload, and reopening an existing board preserve its content.
13. Actual JSON, PNG, and PDF downloads; importing a JSON backup.
14. Board-focus entry and floating exit.
15. Teacher-note persistence and board bookmarks.
16. Countdown completion, stopwatch, pause/resume/reset.
17. All 22 registered SPA routes resolve without missing pages.
18. No uncaught browser errors during the workflow.

### Touch and file workflows — 12 passing groups
1. One-finger touch handwriting saves a real stroke.
2. Two-finger pinch changes zoom without a stray drawing or slide switch.
3. Select and move a freehand object.
4. Duplicate and delete selected objects.
5. Object eraser removes a stroke.
6. Touch previous/next slide chevrons.
7. Global focus enter and floating exit.
8. Presentation enter/exit preserves slides.
9. Rename, duplicate, and confirmed delete of board files.
10. All ten templates exist; create a Mind Map board.
11. Split collapse/reopen retains the board.
12. No document-level horizontal overflow at 1920×1080, 2560×1440, 3840×2160, 1024×768, 768×1024, and 390×844.

No uncaught errors or browser console errors in the final touch run, including Ctrl-wheel zoom.

### Edge cases — 8 passing groups
1. Denied fullscreen request still enables a usable in-page focus mode.
2. Homepage bookmark via the collection utility.
3. Classroom font controls remain accessible in the mobile drawer.
4. Damaged backup is rejected without crashing/replacing the current board.
5. Line, arrow, rectangle, circle, triangle, pencil, and transparent highlighter create their actual object types.
6. Text insertion and reopening for editing.
7. Hiding/reopening the timer preserves its running state.
8. Reduced-motion CSS is honored.

## Bugs found and fixed during development
- Preview host initially blocked by Vite: added explicit `.e2b.app` allowance and restarted the server.
- Stylesheet import order allowed base tokens/headings to override the final theme: corrected import ordering.
- Illustration headline clipped its SVG viewbox: adjusted type size and positioning.
- Passive wheel listener prevented correct Ctrl-wheel zoom suppression: replaced it with a cleaned-up native non-passive listener.
- Save initially waited for an IDB request rather than transaction completion: document and metadata writes now complete atomically.
- Library autosave refresh initially read every complete board document: replaced it with a small IndexedDB metadata index, with version migration.
- Dark board's initial pen color lacked contrast: added theme-aware default ink.
- Closing the timer originally unmounted it: now it remains mounted and continues timing when hidden.
- Weak backup validation could admit damaged drawings: added structured slide/layer/object validation before document replacement.
- CDN font dependency: bundled local variable WOFF2 fonts and their OFL licenses.
- Basic canvas resolution: added capped high-DPI backing-store scaling.
- Wide-display CSS initially overrode split-pane sizing: moved content scaling into pane-aware container queries.
- White dark-theme ink could disappear on light exports: export-only contrast normalization now preserves readable marks.

## Build and dependency checks
- `npm run typecheck`: passed.
- `npm run build`: passed.
- `npm audit`: **0 reported vulnerabilities** at final verification.
- PDF rendering is loaded on demand rather than with the initial homepage bundle.

## What remains a manual hardware/browser test
- Physical 1080p/4K Smart TVs, interactive boards, stylus behavior, palm rejection, and long-session thermal/performance characteristics.
- Safari, Firefox, legacy TV webviews, restricted embed/fullscreen policies, and native dialog permissions.
- Real-world storage-quota exhaustion and recovery on each target device.
- Very large documents (hundreds of embedded photos or very long strokes); the tests validate normal classroom workflows, not an unlimited stress capacity.
- A comprehensive accessibility audit and real assistive-technology testing.

The software is not described as bug-free. See README for explicit scope and limitations.

### Additional renderer assertions
`tests/renderer-checks.mjs` checks the actual exported canvas pixel color for light ink on light paper, and normalized selection bounds for a reverse-dragged shape. Both passed.
