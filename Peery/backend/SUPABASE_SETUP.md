# Peery Backend — Supabase Setup Guide

Peery uses **Supabase PostgreSQL** as its primary database while keeping **Spring Boot + stateless JWT** as the application server and authentication authority. All tables enable Row Level Security (`RLS`) without public policies, so Supabase's public PostgREST API cannot expose application data while Spring Boot connects as the privileged Postgres role.

---

## 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com) and create a new project.
2. Save the database password you choose during project creation.
3. Wait for the database to finish provisioning.

---

## 2. Choose Your Connection String

Open **Project Settings → Database → Connection string** (or click **Connect** in the Supabase dashboard) and select **Transaction pooler** or **Session pooler**:

| Mode | Port | When to use | JDBC URL format |
| --- | --- | --- | --- |
| **Transaction pooler** | `6543` | Recommended for hosted Spring Boot backends and serverless/container deploys | `jdbc:postgresql://<pooler-host>:6543/postgres?sslmode=require&prepareThreshold=0` |
| **Session pooler** | `5432` | Recommended for direct local runs or if you want persistent session locks | `jdbc:postgresql://<pooler-host>:5432/postgres?sslmode=require` |

> **Important:**
> - `DB_URL` must start with `jdbc:postgresql://` and must **never** embed `user:password@` in the URL.
> - `DB_USERNAME` for Supabase poolers uses the project-scoped format: `postgres.<project-ref>`.
> - `prepareThreshold=0` is set by default in `application.yml` (`DB_PREPARE_THRESHOLD=0`) so PostgreSQL JDBC works cleanly with Supabase's PgBouncer Transaction Pooler.

---

## 3. Configure Environment Variables

Copy `Peery/backend/.env.example` to `Peery/backend/.env`:

```env
DB_URL=jdbc:postgresql://aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require&prepareThreshold=0
DB_USERNAME=postgres.<project-ref>
DB_PASSWORD=<your-db-password>
DB_POOL_MAX_SIZE=5
DB_POOL_MIN_IDLE=1
DB_PREPARE_THRESHOLD=0

PORT=8080
JWT_SECRET=<at-least-32-character-random-secret>
JWT_EXPIRATION_MINUTES=60
INSTRUCTOR_INVITE_CODE=<instructor-registration-code>
CORS_ALLOWED_ORIGINS=http://localhost:5173
FRONTEND_URL=http://localhost:5173
```

For production deployments, set `CORS_ALLOWED_ORIGINS` and `FRONTEND_URL` to your deployed frontend origin (for example `https://peery.example.com`).

For the frontend (`Peery/frontend/.env`), set:

```env
VITE_API_BASE_URL=https://your-backend-origin/api
```

---

## 4. Run Flyway Migrations (V1–V7)

Start the Spring Boot backend with the default profile (do **not** pass `local` when targeting Supabase):

```powershell
cd Peery/backend
.\mvnw.cmd spring-boot:run
```

Flyway runs automatically on startup (`ddl-auto: validate`) and applies `V1` through `V7`:

- `V1__init_auth.sql` — `users` table + RLS
- `V2__projects_teams.sql` — `projects`, `teams`, `team_members` + RLS
- `V3__evaluations.sql` — `criteria`, `evaluations`, `evaluation_scores` + RLS
- `V4__grade_overrides.sql` — `grade_overrides`, `attribution_access_logs` + RLS
- `V5__profiles_password_reset.sql` — `user_profiles`, `password_reset_tokens` + RLS
- `V6__fix_cascades_and_override_delete_guard.sql` — cascade & append-only delete guard
- `V7__evaluation_scale_1_to_10.sql` — updates default `criteria.max_score` to `10` and upgrades unscored `1–5` criteria

---

## 5. Verify Database & Health Endpoint

Once the server is running, verify connectivity with the public health endpoint:

```bash
curl http://localhost:8080/api/health
```

Expected response (`200 OK`):

```json
{
  "status": "UP",
  "service": "peery-backend",
  "database": "UP"
}
```

If the database is unreachable or credentials are invalid, `/api/health` returns `503 Service Unavailable` with `"database": "DOWN"`.
