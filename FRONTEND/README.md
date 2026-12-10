# BioSeq-Mini Frontend

The frontend is a React, TypeScript, and TanStack Start application. Install
Bun before starting development. In local development it calls the FastAPI
service at `http://127.0.0.1:8000` by default. Production builds use same-origin
API paths, routed to the backend by the root `vercel.json`.

## Local development

```powershell
bun install --frozen-lockfile
bun run dev -- --host 127.0.0.1 --port 8080
```

Copy `.env.example` to `.env.local` for local overrides; do not commit
`.env.local`. Set `VITE_API_BASE_URL` only when intentionally targeting a
different API origin. The variable is embedded at build time; Vercel production
deployments use same-origin rewrites and do not need this variable.

## Checks and production build

```powershell
bun run test
bun run lint
bun run build
```

The production build currently uses the Cloudflare-compatible Nitro target.
Deploy the repository root as a Vercel project to deploy the frontend and
FastAPI backend together. API paths `/analyze`, `/analyze-fasta`, `/history`,
and `/history/*` route to the backend; other paths route to the frontend.
