# stillup

A small website uptime monitor. It checks a list of sites every 30 seconds, saves the results, and shows them on a live page.

![The stillup page: a grid of cards, one per site, with response time, recent checks and uptime](docs/screenshot.png)

## Features

- Checks every site every 30 seconds and records its status, response time and any error
- Keeps the full history in a single SQLite file
- Shows the latest result, the last 30 checks, uptime, average and slowest response for each site
- Add your own sites from the page, and remove them again
- Shows the public IP address and rough location the checks are sent from
- Updates by itself, with a countdown to the next check
- Says so when the monitor or the API isn't running, instead of showing old results as current

## Run it

You need Python 3.12+, Node.js 22.12+, [pnpm](https://pnpm.io) and `make`.

```bash
make install
make dev
```

The page opens at http://localhost:5173. Press Ctrl+C to stop everything.

Add a site by typing its address on the page. The default sites are in `SITES` in `check.py`; they can't be removed from the page.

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
| `monitor.py` | Starts a new round every 30 seconds |
| `db.py` | Reads and writes the SQLite database |
| `api.py` | Serves the results as JSON |
| `location.py` | Looks up this computer's public IP and location |
| `web/` | The page, built with React, TypeScript and Vite |

The monitor and the API are separate processes that share only the database, so either one can restart without affecting the other.

A site counts as up when it answers with a status below 400. It counts as down on an error status, a failed connection, or 5 seconds of silence. A slow site that keeps responding can take longer than 5 seconds and still be up.

### API

| Address | Returns |
|---|---|
| `GET /api/sites` | Each site's latest check and its last 30 checks |
| `POST /api/sites` | Adds a site, sent as `{"url": "example.com"}`, and returns its first check |
| `DELETE /api/sites?url=...` | Removes an added site; its saved checks are kept |
| `GET /api/history?url=...` | The last 60 checks of one site |
| `GET /api/monitor` | Whether the monitor is running, and when the next round starts |
| `GET /api/location` | This computer's public IP, city, country and provider |

Each round, the monitor asks [ipify](https://www.ipify.org) for the public IP. Only when it has changed does it ask [ipwho.is](https://ipwho.is) for the location, which allows 1,000 free lookups a day. Both see your IP address, as any website does. Behind a VPN, it reports the VPN's location.

While the API is running, interactive docs are at http://localhost:8000/docs.

## Known limits

- Sites are checked one after another. If a round takes longer than 30 seconds, the next one starts late.
- Some large sites refuse automated requests with status 403, so they show as down even though they work in a browser.
- Checks run from your own computer, so a problem with your connection looks like the sites are down.
