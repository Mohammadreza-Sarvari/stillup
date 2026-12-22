import asyncio

import httpx

import db
from location import get_location

SITES = [
    "https://github.com",
    "https://google.com",
    "https://youtube.com",
    "https://nodejs.org",
    "https://developer.mozilla.org",
    "https://react.dev",
    "https://python.org",
    "https://vite.dev",
    "https://tailwindcss.com",
    "https://news.ycombinator.com",
    "https://vercel.com",
    "https://figma.com",
]


def all_sites(database):
    """Sites added from the page, newest first, then the default ones."""
    return db.added_sites(database) + SITES


def new_client():
    return httpx.AsyncClient(timeout=5, follow_redirects=True)


async def check(client, url):
    try:
        response = await client.get(url)
        return {
            "url": url,
            "is_up": response.status_code < 400,
            "status": response.status_code,
            "ms": round(response.elapsed.total_seconds() * 1000),
            "error": None,
        }
    except httpx.HTTPError as error:
        reason = str(error) or type(error).__name__
        return {"url": url, "is_up": False, "status": None, "ms": None, "error": reason}


def show(result):
    if result["is_up"]:
        print(f"UP {result['url']} {result['status']} {result['ms']} ms")
    else:
        print(f"DOWN {result['url']} {result['error'] or result['status']}")


async def check_all(database):
    async with new_client() as client:
        location = await get_location(client, db.get_location(database))
        db.set_location(database, location)

        for site in all_sites(database):
            result = await check(client, site)
            show(result)
            db.save(database, result)


if __name__ == "__main__":
    database = db.connect()
    asyncio.run(check_all(database))
    database.close()
