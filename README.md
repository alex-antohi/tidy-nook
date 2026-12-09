# Tidy Nook

![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Node 18+](https://img.shields.io/badge/node-18%2B-339933)
![lines of code](https://img.shields.io/badge/lines%20of%20code-~1.7k-blue)
![license MIT](https://img.shields.io/badge/license-MIT-yellow)
[![test](https://github.com/alex-antohi/tidy-nook/actions/workflows/test.yml/badge.svg)](https://github.com/alex-antohi/tidy-nook/actions/workflows/test.yml)

A cozy little home page that runs on your own computer: your most-used links, a jar of ideas to research, a watch-later wall for YouTube, and a little radio for background music.

## Screenshot

![Tidy Nook start page with link shelf, radio, ideas and watch-later wall](docs/screenshot.png)
<!-- TODO (owner): GIF of tidy-up key and tile drag: docs/demo.gif -->

**Live demo:** https://alex-antohi.github.io/tidy-nook/. It runs on invented sample data and keeps your edits in your own browser only.

**Tech stack:** Node.js built-in `http`, vanilla HTML/CSS/JS, no dependencies.

**Requirements:** Node.js 18 or newer.

## Run it

```
node server.js
```

or, with npm:

```
npm start
```

Then open **http://localhost:4321**.

To have it start silently whenever you log in:

```
powershell -ExecutionPolicy Bypass -File install-startup.ps1
```

(Add `-Remove` to undo.)

### Make it your browser's home

- **Chrome / Edge:** Settings → *On startup* → *Open a specific page* → `http://localhost:4321`. Also turn on *Show home button* and set it to the same address.
- **Firefox:** Settings → Home → *Homepage and new windows* → Custom URLs → `http://localhost:4321`. You can set *New tabs* there too.

Chrome and Edge only let you change the new-tab page with an extension.

## What's inside

- **Shelf of links**: shows the sites you use most first, and counts each click. You can switch to *my order* (drag tiles around) or *recent*. Give links a shelf name (work, fun…) to filter them. Right-click a tile, or use ✎, to edit it.
- **Search bar**: typing filters your links. Enter opens the only match, opens an address you typed, or runs a Google search. Press `/` to jump to it.
- **Ideas to look into**: jot down notes, use `#tags` to group them, and tick them off when you're done. 🔍 / ▶ search Google or YouTube for the idea. Double-click an idea to edit it.
- **Watch later**: paste a YouTube link. Clicking the picture plays it in a pop-up, and your music pauses until you close it.
- **Little radio**: paste YouTube links, or drop audio files (mp3, m4a, ogg, flac, wav…) into the `music` folder and click ↻. It has shuffle, repeat and volume, and your keyboard's media keys work.
- **Tidy up** (`t`): straightens every crooked card.

## Keyboard shortcuts

Shortcuts are ignored while you type in a field or a dialog is open.

| Key | Action |
| --- | --- |
| `/` | Jump to the search bar |
| `Esc` | In the search bar: clear it and leave |
| `Space` | Play / pause the radio (not when a button or link has focus) |
| `n` | Next song |
| `t` | Tidy up: straighten or re-tilt every card |
| `Enter` | In the search bar: open the match, address or Google search. When you edit an idea: save |
| `Esc` | When you edit an idea: cancel |

## How it fits together

```mermaid
flowchart LR
  B["Browser<br/>public/app.js"] -->|"GET / PUT /api/data"| S["server.js"]
  B <-->|"copy of data"| L[("localStorage")]
  S -->|"1. write"| T["data.json.tmp"]
  S -->|"2. copy old file"| K["data.json.bak"]
  T -->|"3. rename"| D[("data.json")]
  S -->|"/api/music, /music/*"| M["music folder"]
  S -->|"/api/oembed"| Y["YouTube title lookup"]
```

## Why no framework

The whole app is one HTML page, one stylesheet and one script. A framework would add a build step and a long list of packages to keep up to date. Those cost more than they give for a start page you run on your own computer. With only Node's built-in modules, `node server.js` just works, and there is nothing to audit.

## Your data

Everything is saved to `data.json` in this folder, and the previous version is kept as `data.json.bak`. A save writes a temp file first and then renames it, so a crash cannot leave a half-written `data.json`. The file has a `schemaVersion`; older files are upgraded when they are read. A copy is also kept in your browser. Use *export backup* / *import* in the footer to move your data around.

## Settings and tests

The server reads three optional environment variables: `PORT` (default 4321), `DATA_FILE` (default `./data.json`) and `MUSIC_DIR` (default `./music`).

```
npm test
```

This runs the built-in Node test runner (`node --test`). It needs no packages.

## Live demo setup (owner)

The workflow `.github/workflows/pages.yml` publishes `public/` to GitHub Pages. Enable it once in the repository: *Settings → Pages → Source: GitHub Actions*. On `github.io`, or with `?demo` in the address, the page skips the server and loads sample data from `public/demo-data.json`.

## License

MIT. See LICENSE.
