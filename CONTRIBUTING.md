# Contributing and Git Collaboration Workflow

This repository uses a branch-and-PR workflow to keep `main` stable across all three developers during the hackathon.

## 1. Branching Rules

- **Never push directly to `main`.**
- Create a dedicated feature or fix branch from the latest `main`:
  - `feat/backend` (API, database, auth, audit log)
  - `feat/resource-engine` (efficiency calculator, DSCR math, scenarios)
  - `feat/ml` (dataset exploration, distress screening model)
  - `feat/frontend` (Next.js pages, components, styling)
  - `feat/reviewer-dashboard` (reviewer queue, decision & audit UI)
  - `fix/<short-description>` (bug fixes)
- Commit and push your branch regularly so teammates can see progress and avoid large merge conflicts.

## 2. Commit Message Convention

Use concise, imperative commit messages with a type prefix:

- `feat: add DSCR scenario calculation to resource engine`
- `fix: enforce integer minor units in loan amortization`
- `docs: update API contract in ARCHITECTURE.md`
- `test: add unit tests for zero-debt DSCR edge case`
- `chore: configure backend dependencies with uv`

## 3. Pull Request Process

1. Pull the latest `main` and rebase or merge into your feature branch before opening a PR:
   ```bash
   git checkout main
   git pull origin main
   git checkout feat/your-branch
   git merge main
   ```
2. Run local checks (tests, lint, build) before pushing.
3. Open a Pull Request into `main` with a brief summary of what changed and how it was tested.
4. At least one teammate reviews the PR before merging. Use **Squash and merge** or standard merge commit, and delete merged feature branches if no longer needed.

## 4. Running Locally

### Backend (`backend/`)
```bash
cd backend
cp ../.env.example .env
uv sync
uv run uvicorn app.main:app --reload --port 8000
```

### Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

## 5. Security Hygiene Checklist Before Every Commit

- Never commit `.env`, API keys, tokens, or real business financial files.
- Never commit large raw CSVs inside `ml/data/` if they are restricted or unnecessary; keep `ml/data/` ignored except for small, verified sample/config files.
- Ensure all new API inputs use strict Pydantic validation.

