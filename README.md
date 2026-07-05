# LazyMind

Personal productivity tracker for Windows. A background desktop agent records your active window, syncs sessions to a NestJS API, and a React dashboard shows scores, charts, and optional Gemini-generated reports.

| | |
|---|---|
| **Platform** | Windows (desktop tracker) |
| **Stack** | NestJS · PostgreSQL · Drizzle · React · Vite |
| **Monorepo** | pnpm workspace |

---

## Architecture

```mermaid
flowchart LR
  subgraph desktop ["Desktop (Node.js)"]
    W[watcher.ps1]
    E[engine.js]
    S[sync.js]
    W --> E --> S
  end

  subgraph server ["Backend (NestJS)"]
    API[REST + WebSocket]
    DB[(PostgreSQL)]
    G[Gemini API]
    API --> DB
    API --> G
  end

  subgraph web ["Frontend (React)"]
    UI[Dashboard / Goals / Reports]
  end

  S -->|batch activities| API
  E -->|live status| API
  UI -->|HTTP + socket.io| API
```

### Components

| Path | Role |
|------|------|
| `desktop/` | Tracks active window, buffers offline data, syncs to API |
| `backend/` | Auth, activities, scoring, categories, reports |
| `frontend/` | Dashboard, goals, report viewer |

---

## Quick start

### Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL

### 1. Install

```bash
pnpm install
```

### 2. Configure

Copy env examples and fill in values:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp desktop/.env.example desktop/.env
```

`desktop/.env`:

```env
API_URL=http://localhost:3000/api
```

### 3. Database

```bash
pnpm run db:migrate
```

### 4. First-time desktop login

The desktop client prompts for credentials on first run. Start the backend alone, then the desktop in a **separate terminal**:

```bash
pnpm run dev:backend
pnpm -C desktop start
```

After login, tokens are stored in the OS credential vault (keytar).

### 5. Run everything

```bash
pnpm run dev              # backend + frontend
pnpm run dev:desktop      # desktop tracker (separate terminal)
```

| Command | Description |
|---------|-------------|
| `pnpm run dev` | Backend + frontend |
| `pnpm run dev:backend` | API only |
| `pnpm run dev:frontend` | Web UI only |
| `pnpm run dev:desktop` | Window tracker |
| `pnpm run build` | Production build (all packages) |
| `pnpm run db:migrate` | Apply Drizzle migrations |

---

## API

Base URL: `http://localhost:3000/api`

| Endpoint | Auth | Description |
|----------|------|-------------|
| `GET /health` | Public | Health check |
| `POST /auth/register` | Public | Create account |
| `POST /auth/login` | Public | Get JWT tokens |
| `GET /activities` | JWT | List activities |
| `POST /activities/batch` | JWT | Bulk insert (desktop sync) |
| `GET /productivity/today` | JWT | Today's score |
| `POST /reports/generate` | JWT | Generate AI report |

Errors return `{ success: false, message, error: { code, details? } }`.

---

## Known limitations

- **Windows only** for the desktop tracker
- **Goals** are stored but progress is not shown on the dashboard yet
- **Password reset** logs the code to the server console (dev stub, no email)
- **Daily rollups** write summary rows; reports still read raw activities
- **Gemini** is used for unknown app categories and report text (requires `GEMINI_API_KEY`)

---

## Project layout

```
LazyMind/
├── desktop/     # Window tracker + sync
├── backend/     # NestJS API
├── frontend/    # React dashboard
└── package.json # workspace scripts
```

---

## License

Private — UNLICENSED
