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
