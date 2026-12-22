import sqlite3


def connect(path="stillup.db"):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.execute("""
        CREATE TABLE IF NOT EXISTS checks (
            id INTEGER PRIMARY KEY,
            checked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            url TEXT NOT NULL,
            is_up INTEGER NOT NULL,
            status INTEGER,
            ms INTEGER,
            error TEXT
        )
    """)
    # Holds one row while the monitor runs. next_check_at is NULL during a round.
    db.execute("CREATE TABLE IF NOT EXISTS monitor (id INTEGER PRIMARY KEY, next_check_at TEXT)")
    # Sites added from the page. The default ones are in check.py.
    db.execute("CREATE TABLE IF NOT EXISTS sites (id INTEGER PRIMARY KEY, url TEXT NOT NULL UNIQUE)")
    # Holds one row: where the checks are sent from. Empty if the last lookup failed.
    db.execute("""
        CREATE TABLE IF NOT EXISTS location (
            id INTEGER PRIMARY KEY, ip TEXT NOT NULL, city TEXT, country TEXT, provider TEXT
        )
    """)
    return db


def save(db, result):
    db.execute(
        "INSERT INTO checks (url, is_up, status, ms, error) VALUES (?, ?, ?, ?, ?)",
        (result["url"], result["is_up"], result["status"], result["ms"], result["error"]),
    )
    db.commit()


def history(db, url, limit=60):
    rows = db.execute("SELECT * FROM checks WHERE url = ? ORDER BY id DESC LIMIT ?", (url, limit))
    return [to_dict(row) for row in rows]


def to_dict(row):
    result = dict(row)
    result["is_up"] = bool(result["is_up"])
    result["checked_at"] = result["checked_at"].replace(" ", "T") + "Z"
    return result


def set_monitor(db, next_check_at):
    db.execute("INSERT OR REPLACE INTO monitor (id, next_check_at) VALUES (1, ?)", (next_check_at,))
    db.commit()


def clear_monitor(db):
    db.execute("DELETE FROM monitor")
    db.commit()


def get_monitor(db):
    row = db.execute("SELECT next_check_at FROM monitor").fetchone()
    return {"running": row is not None, "next_check_at": row["next_check_at"] if row else None}


def added_sites(db):
    return [row["url"] for row in db.execute("SELECT url FROM sites ORDER BY id DESC")]


def add_site(db, url):
    db.execute("INSERT OR IGNORE INTO sites (url) VALUES (?)", (url,))
    db.commit()


def remove_site(db, url):
    """Stop checking a site. Its old checks stay saved. Returns False if it wasn't there."""
    removed = db.execute("DELETE FROM sites WHERE url = ?", (url,)).rowcount
    db.commit()
    return removed > 0


def get_location(db):
    row = db.execute("SELECT ip, city, country, provider FROM location").fetchone()
    return dict(row) if row else None


def set_location(db, location):
    if location is None:
        db.execute("DELETE FROM location")
    else:
        db.execute(
            "INSERT OR REPLACE INTO location (id, ip, city, country, provider) VALUES (1, ?, ?, ?, ?)",
            (location["ip"], location["city"], location["country"], location["provider"]),
        )
    db.commit()
