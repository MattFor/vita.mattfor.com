# Vita Website

[![CI](https://github.com/MattFor/vita.mattfor.com/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/MattFor/vita.mattfor.com/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![|](https://img.shields.io/badge/-6e7681?style=flat)
[![Discord](https://img.shields.io/badge/Discord-5865F2?logo=discord&logoColor=white)](https://discord.gg/T2yNra8A9x)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/mattfor)

The website of Vita Desktop, Vita Driver, Vita MCP and Vita Setup, free programs that control a modded PlayStation Vita from a computer.

![Four pages of vita.mattfor.com in the dark theme: the window of Vita Desktop at work, console set-up, the drive and command line, and the server for AI agents](docs/images/showcase.gif)

## Features

- A working copy of the Vita Desktop window in the page, with a simulated console: files, screen, applications and transfers
- The set-up of a console, with a QR code that installs Vita Setup from VitaShell
- The command line and the drive of Vita Driver, and the 14 tools of Vita MCP
- Light and dark. No cookie, no tracker, no request to another host. Plain HTML, CSS and scripts, without a build
- Open to every search engine, AI crawler and archive: `robots.txt`, `sitemap.xml`, `llms.txt` and JSON-LD

## Requirements

- Any static HTTP server (such as Python 3) to preview `site/` locally.
- Node.js to run the test suite and Prettier formatting check.

## Building

No build step is needed; the files in `site/` are served directly.

```sh
git clone https://github.com/MattFor/vita.mattfor.com
cd vita.mattfor.com
python3 -m http.server 8000 --bind 127.0.0.1 -d site
```

Open `http://127.0.0.1:8000/` in a browser.

The link preview `site/share.gif` is a recording of `share/index.html`, which drives the window of the start page.

Run the checks:

```sh
node --test test/site.test.mjs
npx --yes prettier@3.9.6 --check .
```

## License

MIT, see [LICENSE](LICENSE). By [MattFor](https://github.com/MattFor).

[Barlow Semi Condensed](https://github.com/jpt/barlow) is licensed under the [SIL Open Font License](site/fonts/OFL.txt). PlayStation and PS Vita are trademarks of [Sony Interactive Entertainment](https://sonyinteractive.com/en/) Inc. This project is not affiliated with or endorsed by Sony.
