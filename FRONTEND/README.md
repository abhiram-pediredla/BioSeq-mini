# BioSeq-Mini Frontend

The frontend is a React, TypeScript, and TanStack Start application. Install
Bun before starting development. It calls
the FastAPI service at `http://127.0.0.1:8000` by default.

## Local development

```powershell
bun install --frozen-lockfile
bun run dev -- --host 127.0.0.1 --port 8080
```

Set `VITE_API_BASE_URL` before building to point at a deployed backend. Copy
`.env.example` to `.env.local` for local overrides; do not commit `.env.local`.
The variable is embedded at build time and must contain the backend URL.

## Checks and production build

```powershell
bun run test
bun run lint
bun run build
```

The production build currently uses the Cloudflare-compatible Nitro target.
