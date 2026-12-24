# Nabro

A design tool that lives next to the browser: save references from any site, try them on an artboard, sketch the page, and hand the result to Claude as a brief or a built page. Ships as a Chrome extension and as a single HTML file with the same editor.

Version 0.14. Prototype stage: the feature set is being settled before the final UI design.

## Try it

- **Single file:** open `dist/nabro.html` in Chrome. Everything is stored in the browser.
- **Extension:** open `chrome://extensions`, turn on Developer mode, press "Load unpacked" and pick `dist/nabrosok` (the folder keeps its old working name). `dist/nabro-extension.zip` is the same folder zipped.
- Press "Show me on a live example, 1 minute" in the empty shelf for a playable tour.

Chat, page builds and feedback parsing need a Claude API key (Settings, then "Check the key"). Image generation needs an OpenAI key. Keys stay in the browser.

## What is inside

- Capture from sites: plus on images, Alt+click for a whole block as layers, Alt+Shift+S for an area with its fonts and colours (extension only).
- Shelf with categories and projects, Library with ready sections, charts, motion presets, clips and your own modules.
- Artboard: blocks, shapes, text, placeholder text, comments with links and motion, rotation, clipping, grid, Figma paste.
- Brief (`.md`) built from the artboard, editable in place; Result builds the page with Claude.
- Client revisions by rounds, screen recording into clips, batch image generation.

## Layout

- `src/base/` holds the frozen first version of the editor.
- `src/more.js` holds everything added since. `src/patch2.py` applies replacements to `base/` and appends `more.js`.
- `src/extension/` is the Russian extension. `app.js`, `app.html` and `app.css` there are generated; `grab.js`, `bg.js`, `more.css` and `manifest.json` are edited by hand.
- `src/build_html.py` makes the single-file build, `src/en.py` translates both builds to English.
- `dist/` is the English build that gets shared.
- `tests/` are Playwright suites. They were written against sandbox paths (`/tmp/x`, `/home/claude/...`), so adjust the paths before running them elsewhere.

## Deploy

Vercel serves `dist/` as a static site (see `vercel.json`); the root opens `nabro.html`. Pushing to `main` deploys.

## Build

```sh
./build.sh   # needs python3, node and zip
```
