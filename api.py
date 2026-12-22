from contextlib import closing

from fastapi import FastAPI

import db
from check import SITES

app = FastAPI(title="stillup")


@app.get("/api/sites")
def sites():
    """Each site's newest check, plus its last 30 checks as "history"."""
    with closing(db.connect()) as database:
        histories = [db.history(database, url, limit=30) for url in SITES]
    return [{**checks[0], "history": checks} for checks in histories if checks]


@app.get("/api/history")
def history(url: str):
    with closing(db.connect()) as database:
        return db.history(database, url)


@app.get("/api/monitor")
def monitor():
    with closing(db.connect()) as database:
        return db.get_monitor(database)
