# stillup

A small website uptime monitor. It checks a list of sites every minute, saves the results, and shows them on a live page.

![The stillup page: a grid of cards, one per site, with response time, recent checks and uptime](docs/screenshot.png)

## Features

- Checks every site once a minute and records its status, response time and any error
- Keeps the full history in a single SQLite file
- Shows the latest result, the last 30 checks, uptime, average and slowest response for each site
- Updates by itself, with a countdown to the next check
- Says so when the monitor or the API isn't running, instead of showing old results as current

## Run it

You need Python 3.12+, Node.js 22.12+, [pnpm](https://pnpm.io) and `make`.

```bash
make install
make dev
```

The page opens at http://localhost:5173. Press Ctrl+C to stop everything.

To choose which sites are checked, edit `SITES` in `check.py`, then restart.

## Commands

| Command | What it does |
|---|---|
| `make dev` | Runs the monitor, API and page together |
| `make start` | Runs only the monitor |
| `make api` | Runs only the API, on port 8000 |
| `make web` | Runs only the page, on port 5173 |
| `make check` | Checks every site once, then exits |
| `make history` | Prints the last 20 saved checks |

## How it works

```
monitor.py  →  stillup.db  →  api.py  →  web/
 (checks)      (SQLite)      (FastAPI)   (React)
```

| File | Job |
|---|---|
| `check.py` | Checks one site, or all of them in turn |
| `monitor.py` | Starts a new round every 60 seconds |
| `db.py` | Reads and writes the SQLite database |
| `api.py` | Serves the results as JSON |
| `web/` | The page, built with React, TypeScript and Vite |

The monitor and the API are separate processes that share only the database, so either one can restart without affecting the other.

A site counts as up when it answers with a status below 400. It counts as down on an error status, a failed connection, or 5 seconds of silence. A slow site that keeps responding can take longer than 5 seconds and still be up.

### API

| Address | Returns |
|---|---|
| `/api/sites` | Each site's latest check and its last 30 checks |
| `/api/history?url=...` | The last 60 checks of one site |
| `/api/monitor` | Whether the monitor is running, and when the next round starts |

While the API is running, interactive docs are at http://localhost:8000/docs.

## Known limits

- Sites are checked one after another. If a round takes longer than a minute, the next one starts late.
- Some large sites refuse automated requests with status 403, so they show as down even though they work in a browser.
- Checks run from your own computer, so a problem with your connection looks like the sites are down.
