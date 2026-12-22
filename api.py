import re
from contextlib import closing

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

import db
from check import SITES, all_sites, check, new_client

app = FastAPI(title="stillup")


class NewSite(BaseModel):
    url: str


def clean_url(text):
    """Turn what the user typed, like "Example.com/", into "https://example.com"."""
    text = text.strip()
    if "://" not in text:
        text = f"https://{text}"
    try:
        url = httpx.URL(text)
    except httpx.InvalidURL:
        return None

    host = url.raw_host.decode()
    if url.scheme not in ("http", "https") or url.userinfo:
        return None
    if not re.fullmatch(r"[a-z0-9-]+(\.[a-z0-9-]+)+", host):
        return None
    return str(url.copy_with(fragment=None)).rstrip("/")


@app.get("/api/sites")
def sites():
    """Each site's newest check, plus its last 30 checks as "history"."""
    with closing(db.connect()) as database:
        histories = [db.history(database, url, limit=30) for url in all_sites(database)]
    return [
        {**checks[0], "history": checks, "removable": checks[0]["url"] not in SITES}
        for checks in histories
        if checks
    ]


@app.post("/api/sites", status_code=201)
async def add_site(site: NewSite):
    url = clean_url(site.url)
    if url is None:
        raise HTTPException(400, "That doesn't look like a website address. Try something like example.com.")

    with closing(db.connect()) as database:
        if url in all_sites(database):
            raise HTTPException(409, f"{url} is already on the page.")

        # Check it now, so the page has something to show before the next round.
        async with new_client() as client:
            result = await check(client, url)
        db.add_site(database, url)
        db.save(database, result)
    return result


@app.delete("/api/sites", status_code=204)
def remove_site(url: str):
    if url in SITES:
        raise HTTPException(403, "Default sites can't be removed.")
    with closing(db.connect()) as database:
        if not db.remove_site(database, url):
            raise HTTPException(404, "That site isn't on the page.")


@app.get("/api/history")
def history(url: str):
    with closing(db.connect()) as database:
        return db.history(database, url)


@app.get("/api/monitor")
def monitor():
    with closing(db.connect()) as database:
        return db.get_monitor(database)


@app.get("/api/location")
def location():
    with closing(db.connect()) as database:
        return db.get_location(database)
