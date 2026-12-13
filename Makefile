.PHONY: setup migrate seed dev-backend dev-frontend test report smoke

setup:
	cd backend && python -m venv .venv && .venv/Scripts/pip install -r requirements.txt
	cd frontend && npm install

migrate:
	cd backend && .venv/Scripts/alembic upgrade head

seed:
	cd backend && .venv/Scripts/python scripts/seed.py

dev-backend:
	cd backend && .venv/Scripts/python -m uvicorn app.main:create_app --factory --reload --port 8000

dev-frontend:
	cd frontend && npm run dev

test:
	cd backend && .venv/Scripts/pytest --cov=app --cov-report=term-missing --cov-fail-under=90
	cd frontend && npm run test -- --run

report:
	cd backend && .venv/Scripts/pytest --cov=app --cov-report=term-missing --cov-report=html --cov-fail-under=90 --html=report.html --self-contained-html

smoke:
	cd backend && .venv/Scripts/python scripts/smoke_test.py
