# Nabro

A design tool that lives next to the browser: save references from any site, try them on an artboard, sketch the page, and hand the result to Claude as a brief or a built page. Ships as a Chrome extension and as a single HTML file with the same editor.

Version 0.23. Prototype stage: the feature set is being settled before the final UI design.

## Try it

- **Single file:** open `dist/nabro.html` in Chrome. Everything is stored in the browser.
- **Extension:** open `chrome://extensions`, turn on Developer mode, press "Load unpacked" and pick `dist/nabrosok` (the folder keeps its old working name). `dist/nabro-extension.zip` is the same folder zipped.
- Press "Show me on a live example, 1 minute" in the empty shelf for a playable tour.

Chat, page builds and feedback parsing need a Claude API key (Settings, then "Check the key"). Image generation needs an OpenAI key. Keys stay in the browser.

Updating the extension: replace the files in the same folder and press reload on its card. Chrome ties saved work to the folder path, so a copy in another folder starts empty, and removing the extension deletes its work. "History and copies" in the project menu downloads a project as a file.

## What is inside

- Capture from sites: plus on images, Alt+click for a whole block as layers, Alt+Shift+S for an area with its fonts and colours (extension only).
- A live page by its link: copy the address, paste it on the board, and the whole page lands as layers (live text, separate images, its fonts). Drop a reference on any image to swap it in place (extension only).
- Shelf with categories and projects, Library with ready sections, charts, motion presets, clips and your own modules.
- Artboard: blocks, shapes, text, placeholder text, comments with links and motion, rotation, clipping, grid, Figma paste.
- Brief (`.md`) built from the artboard, editable in place; Result asks a few questions about the project once, then builds the page with Claude. `.md` files (a `CLAUDE.md`, a brief, notes) can be loaded into a project: Claude sorts them into the same editable points and asks only about the gaps, the full text goes with every build.
- Client revisions by rounds, screen recording into clips, batch image generation.

## Layout

- `src/base/` holds the frozen first version of the editor.
- `src/more.js` holds everything added since. `src/patch2.py` applies replacements to `base/` and appends `more.js`.
- `src/windows.js` (reference windows, layout) and `src/result.js` (Result tab: zoom, click to edit, versions, Send to board) are appended after `more.js`. `src/glass.js` decides which parts of the interface become glass.
- `src/web.js` imports a live page: opens it in its own window at 1440 (390 on a mobile artboard), and `src/extension/page.js` reads it into layers there. `tests/t35.py` runs the whole path in the real extension.
- `src/save.js` replaces the storage lines of `base/app.js`: full record plus a small journal of what changed since it (a closing tab has no time to write megabytes), several windows, history, deleted projects, a `.nabro` file copy. `tests/t36.py` and `tests/journal.test.mjs` cover it.
- `src/extension/` is the Russian extension. `app.js`, `app.html` and `app.css` there are generated; `grab.js`, `bg.js`, `more.css` and `manifest.json` are edited by hand.
- `src/glass/` holds the interface components: [Liquid Glass](https://github.com/bilalgursen/liquid-glass) copied unchanged into `liquid-glass/`, `bridge.tsx`, which puts them into Nabro's own markup, and `icons.mjs`, which picks the icons from Hugeicons. The built files (`src/extension/glass-ui.js`, `glass-ui.css`, `LICENSES.txt`, `src/icons.js`) are in the repository, so this step is needed only after a change there: `cd src/glass && npm ci && npm run build`. `src/extension/glass.css` holds sizes and the plain look.
- Glass needs WebGL2 on a real graphics card. Without one, or with "reduce transparency" on, the same interface is drawn with plain CSS. `localStorage.glass = '1'` turns glass on without a graphics card (tests, screenshots). The artboard, its images and the shelf are never glass.
- `src/build_html.py` makes the single-file build, `src/en.py` translates both builds to English.
- `dist/` is the English build that gets shared.
- `tests/` are Playwright suites. They were written against sandbox paths (`/tmp/x`, `/home/claude/...`), so adjust the paths before running them elsewhere.

## Deploy

Vercel serves `dist/` as a static site (see `vercel.json`); the root opens `nabro.html`. Pushing to `main` deploys.

## Shared access for testers

Testers do not need their own API keys. The site hosts three small functions, `api/claude.js`, `api/image.js` and `api/voice.js`, that forward requests to Claude, to OpenAI Images and to OpenAI transcription with keys stored in Vercel environment variables. A tester enters only an access code in Settings; the editor on the site, the single-file build and the Chrome extension all use the same endpoint (`https://nabro-ledo.vercel.app/api/...`).

Environment variables (Vercel, Project Settings, Environment Variables):

| Name | Required | What it is |
|---|---|---|
| `NABRO_CODE` | yes | Access code for testers, at least 6 characters. Several codes can be listed with commas. |
| `ANTHROPIC_API_KEY` | yes | Claude API key used for chat, page builds and feedback parsing. |
| `ANTHROPIC_WORKSPACE_ID` | no | Only when the key is scoped to the whole organization. |
| `OPENAI_API_KEY` | no | Enables image generation for testers, and voice in browsers without built-in speech recognition (Arc, Brave and others). Google Chrome needs no key for voice. |

Redeploy after changing variables. Without `NABRO_CODE` and a key the functions refuse every request, so there is never an open proxy. A person who enters their own Claude key in Settings bypasses the shared access and calls Claude directly. The Figma token is never shared: each person uses their own.

Limits to know: a request body over about 4.5 MB is refused by the platform (very large boards with many pictures), and anyone who has the code spends the author's credits, so set a spend limit in Claude Console and rotate the code when needed.

`node tests/fn.test.mjs` checks the functions with a stubbed upstream.

## Share links

"Share" next to Export makes a link that shows a snapshot of the project: every artboard, the built pages and the brief. It is view only, needs no account, and changes only when the author presses Update. The project context and the skills are left out, they often hold client files. Stop sharing, or deleting the project, removes the copy from the server.

- `src/share.js` is the button, `src/share/` is the viewer (`/s/<id>`), `api/share.js` keeps the snapshot in a private Vercel Blob store connected to the project (Vercel adds `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` itself). Without a store the button says that links are not connected yet.
- Making a link needs the access code. The link id is the hash of a key kept on the author's computer, so only the author can update or close it. Anyone who has the link can open it.
- Shared pages are drawn in frames without scripts and without access to the site.
- A snapshot can take up to about 64 MB. `tests/share.test.mjs` checks the rights, `tests/t37.py` the whole path, both on a store in memory.

## Build

```sh
./build.sh   # needs python3, node and zip
```

## Claude Code link

The extension can be linked with Claude Code: project menu, "Claude Code link", run the command shown there once, start Claude Code again. It then writes the context of a codebase into a Nabro project and reads the board, the brief and the built page.

- `src/mcp/nabro-mcp.mjs` is the MCP server, one file without dependencies, published as `dist/nabro-mcp.mjs`. Claude Code starts it over stdio.
- `src/link.js` is the Nabro side. The page asks the server for jobs over `127.0.0.1` (ports 47610 to 47615), only while the link is on.
- Every request carries a key made on the user's computer. The server refuses web page origins and foreign hosts.
- `tests/t34.py` runs the real server against the real extension.
