# AFTERHOURS

**THE SNEAKER CULTURE. AFTER DARK.**

A full-stack sneaker e-commerce platform: React + TypeScript frontend, FastAPI backend, PostgreSQL database.

> Status: Phase 1 (backend foundation) in progress. The full README with screenshots,
> architecture and API docs is written at the end of the project.

## Run the backend (Phase 1)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # then edit DATABASE_URL and SECRET_KEY
uvicorn app.main:app --reload
```

- API docs (Swagger UI): http://localhost:8000/docs
- Health check: http://localhost:8000/api/v1/health
- Database check: http://localhost:8000/api/v1/health/db

## Run the tests

```bash
cd backend
pytest
```
