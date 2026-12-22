import asyncio
import signal
import time
from datetime import datetime, timedelta, timezone

import check
import db

INTERVAL = 30


async def monitor(database):
    while True:
        start = time.monotonic()
        print(f"\n--- {time.strftime('%H:%M:%S')} ---")
        db.set_monitor(database, None)
        await check.check_all(database)

        wait = max(0, INTERVAL - (time.monotonic() - start))
        next_check = datetime.now(timezone.utc) + timedelta(seconds=wait)
        db.set_monitor(database, next_check.isoformat())
        await asyncio.sleep(wait)


if __name__ == "__main__":
    database = db.connect()
    try:
        asyncio.run(monitor(database))
    except KeyboardInterrupt:
        # Ctrl+C can arrive twice under `make start`; ignore the second one while closing.
        signal.signal(signal.SIGINT, signal.SIG_IGN)
        print("\nStopped.")
    finally:
        db.clear_monitor(database)
        database.close()
