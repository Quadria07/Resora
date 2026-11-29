# VerdantCredit frontend

Green SME financing intelligence. React 18 + Vite + Tailwind CSS, with React Router, Recharts, Lucide icons, Framer Motion and Axios. No Next.js.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
```

Demo logins (password `demo1234`): `owner@verdant.demo`, `analyst@verdant.demo`, `underwriter@verdant.demo`. Or register your own account.

## Pages

Landing, Login, Register, then (after login) Dashboard, Business assessment, Risk analysis, Green savings simulator, DSCR calculator, Financing readiness, Audit logs (analyst and underwriter only).

## How it works today

- Data is kept in the browser (`src/context/AppContext.jsx`, localStorage). Passwords are plain text: this is a demo, not real authentication.
- `src/lib/finance.js` holds all the maths. DSCR = (revenue - operating expenses) / (existing monthly repayments + new loan repayment). The risk score is a transparent rule-based placeholder for the future ML model.
- `src/lib/api.js` holds the Axios client and endpoint paths. Set `VITE_API_URL` (see `.env.example`) and new assessments are also POSTed to `/assessments`. Login, reads and the audit log are still local until the backend schemas exist.

## Connecting the backend

1. FastAPI should return `{score, level, factors, dscr, ...}` for an assessment; replace `evaluate()` calls with that response.
2. Replace login/register in `AppContext.jsx` with `/auth/*` calls and JWT storage.
3. Read and write the audit log from `/audit-logs`.
