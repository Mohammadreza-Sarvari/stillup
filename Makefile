.PHONY: install dev start check api web history

install:
	python3 -m venv .venv
	.venv/bin/pip install -r requirements.txt
	cd web && pnpm install

dev:
	@$(MAKE) -j3 start api web

start:
	@.venv/bin/watchfiles --filter python ".venv/bin/python monitor.py" .

check:
	@.venv/bin/python check.py

api:
	@.venv/bin/uvicorn api:app --reload --port 8000

web:
	@cd web && pnpm dev

history:
	@sqlite3 -box stillup.db "SELECT checked_at, url, is_up, status, ms, error FROM checks ORDER BY id DESC LIMIT 20"
