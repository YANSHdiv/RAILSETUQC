# RAILSETU — Indian Railways AI Corridor Block Planning System

Unified automated maintenance block planning platform for Indian Railways with role-based departmental consoles, conflict detection, Google OR-Tools CP-SAT corridor bundling, Leaflet Political Line Map, Gantt & String Charts, and SHA-256 Integrity Ledger.

## Tech Stack
- **Backend**: Java 25, Spring Boot 3.5.16, Spring Security (stateless HMAC-SHA256 JWT + role isolation), Spring Data JPA, H2 (zero-config local default) / PostgreSQL (`postgres` profile), Google OR-Tools CP-SAT (`ortools-java` with pure-Java constraint-solver fallback), Server-Sent Events (`/api/stream/events`), SHA-256 Integrity Ledger.
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Leaflet + OpenStreetMap, Lucide Icons, jsPDF.

## Quick Start (Local Development)
- **Backend (`:8080`)**: `mvn -f c:\RSF\backend\pom.xml spring-boot:run`
- **Frontend (`:5173`)**: `cd c:\RSF\frontend; npm install; npm run dev` (Vite proxies `/api` to `http://localhost:8080`)

## Cloud Deployment (Vercel Frontend + Render / Railway Backend)
1. **Backend (`backend/Dockerfile` or `render.yaml`)**:
   - On Render or Railway, connect the GitHub repository with Root Directory `backend` (Docker runtime).
   - Set environment variables: `RAILSETU_JWT_SECRET` (random secret) and `CORS_ALLOWED_ORIGINS` (e.g. `https://your-app.vercel.app,https://*.vercel.app`).
   - Optional PostgreSQL: set `SPRING_PROFILES_ACTIVE=postgres`, `SPRING_DATASOURCE_URL`, `DB_USER`, `DB_PASSWORD`.
   - Optional Gemini AI Chat: set `GEMINI_API_KEY`.
2. **Frontend (`frontend/vercel.json`)**:
   - On Vercel, import the GitHub repository with **Root Directory** = `frontend` (`Framework Preset: Vite`).
   - Add environment variable: `VITE_API_BASE_URL=https://<your-backend-url>` and deploy.

## Demo Portal Accounts (Also available via Login Modal `Auto Fill`)
| Console | User ID | Password | Authority |
|---|---|---|---|
| Engineering (P-Way) | `eng` | `eng@1234` | File & close ENG blocks only |
| S&T (Signalling & Telecom) | `st` | `st@1234` | File & close S&T blocks only |
| TRD (Traction & 25kV OHE) | `trd` | `trd@1234` | File & close TRD blocks only |
| Main Control (Section Controller) | `admin` | `admin@1234` | Pan-dept visibility, Approve/Modify/Reject, CP-SAT, Rules Engine |
