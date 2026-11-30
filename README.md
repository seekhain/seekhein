# Seekhein

**A guided programming lab platform that connects coding practice, contextual AI help, and teacher review.**

Seekhein gives students a browser-based Python workspace where they can read lab instructions, write and run code, understand execution results, ask for guidance, and submit their work. Teachers organize courses, enroll students, publish validated labs, and review both submitted code and recorded learning activity.

Built as a hackathon project, Seekhein focuses on a practical classroom problem: helping students make progress while giving teachers enough context to support an entire class.

## Demo User
email: demo@email.com
password: demouser

## The problem

Programming classes often spread assignments, editors, execution tools, help channels, and submissions across different systems. Students switch between tools and can remain stuck on an error without useful feedback. Teachers spend time collecting files, running submissions, and trying to understand where students need help.

A final code file shows the outcome, but little of the process. Seekhein brings practice attempts, automated feedback, guided assistance, versioned submissions, and teacher reporting into one workflow.

## What students and teachers can do

### Students

- Access courses they are enrolled in and open their coding labs.
- Work with instructions, a Monaco Python editor, and resizable code/output panels.
- Keep editor drafts on their device and switch between light and dark themes.
- Run code repeatedly and inspect console output, test results, expected/actual values, exceptions, and available tracebacks.
- Open a resizable AI assistant panel from a compact floating button.
- Ask questions with the current editor snapshot and the relevant saved execution as context.
- Restore conversations, recover interrupted answers, and delete or reset a chat.
- Submit passing work or explicitly use **Submit anyway** to hand in unfinished work for teacher review.
- Recover uncertain submission requests without replacing the original code or consuming another slot for a replay.

### Teachers

- Create courses and enroll existing student accounts individually or through CSV import.
- Upload instructions, starter code, tests, and a reference solution as a lab.
- Validate the reference solution against the tests before the lab is saved.
- Set or update the maximum number of saved final versions, including an unlimited option.
- Use a dedicated lab-management view and an unrestricted execution preview that does not record student activity.
- Search and paginate student reports, distinguish practice from final submissions, and inspect exact submitted code.
- Review automated test performance separately from current integrity activity and pending-review status.

## How it works

### 1. Publish a lab

A teacher creates a course, enrolls students, and uploads four files: instructions, starter code, tests, and a reference solution. The backend checks ownership and file limits, then asks the runner to validate the solution against the tests. A lab is saved only when validation succeeds with at least one test.

### 2. Practice and inspect feedback

The student opens a lab and edits the starter code. Run sends the exact accepted editor value to the backend, which supplies the lab's tests to the code runner. The runner executes Python inside a resource-limited Docker container.

One execution produces both student-facing output and tutor diagnostics through `/run?view=both`. The backend stores the execution and returns only the student view, together with its saved `attempt_id`. Teacher preview runs do not create student execution records.

The console shows setup/import output and per-test output, not just a pass/fail percentage. Execution errors are distinct from network or service failures.

### 3. Ask for guidance

The browser sends a question, the editor's current code, and an optional saved execution ID. It never supplies hidden tests, a reference solution, or AI credentials.

The backend verifies student ownership and enrollment, selects the execution, and freezes the request context. It sends the authorized lab context and tutor diagnostics to the AI service. The AI service stores its model history and pinned lab context in SQLite, and uses an OpenRouter-hosted model to produce Socratic guidance.

The backend separately stores browser-visible messages in PostgreSQL. This separation supports access control, recovery, and coordinated deletion. The tutor is prompted to guide reasoning rather than provide complete solutions; this is a teaching design, not a guarantee about every model response.

### 4. Submit a version

Ordinary Submit saves a final only when every discovered test passes. **Submit anyway** can save an unfinished execution as **Pending teacher review**. Each saved version consumes one submission slot; practice runs and rejected ordinary submissions do not.

The browser persists the exact action before sending it. Backend idempotency and database concurrency controls make committed outcomes replayable and prevent simultaneous requests from exceeding the submission allowance. Retries after an uncommitted execution may execute code again.

### 5. Review progress

Teachers can inspect practice counts, saved final versions, execution details, exact submitted source, and activity timelines. Automatic test percentages are not teacher-assigned grades. Integrity scores describe current recorded lab activity, not an immutable submission-time assessment.

## Architecture

```mermaid
flowchart LR
    Browser[React student and teacher frontend] --> Auth[Supabase Auth]
    Browser -->|Bearer token and API requests| Backend[Next.js API]
    Backend --> DB[(PostgreSQL application data)]
    Backend -->|Validate or execute code| Runner[Go code runner]
    Runner --> Sandbox[Docker Python sandbox]
    Backend -->|Frozen lab and execution context| Tutor[FastAPI tutor]
    Tutor --> Sessions[(SQLite sessions and replay data)]
    Tutor --> Model[LLM through OpenRouter]
    Tutor -. Optional retrieval .-> RAG[(ChromaDB learning materials)]
```

| Component | Responsibility |
| --- | --- |
| `frontend/` | Student/teacher UI, editor, console, telemetry collection, local drafts, and durable pending actions |
| `backend/` | Authentication, course access, lab validation, execution persistence, submissions, reporting, chat orchestration, and recovery |
| `runner/` | Python execution and lab validation in Docker; student, tutor, full, and combined response views |
| `ai-server/` | Stateful Socratic tutoring, context preparation, execution-feedback sanitization, model calls, and optional retrieval |
| `scripts/` | Deployment automation for the runner and tutor on an EC2 host |

There is no root package manager workspace or single command that starts every service. Each service has its own dependencies and runtime.

## Technology stack

Versions below describe the checked-in manifests, not a requirement to install the newest release of each tool.

| Layer | Technologies | Use |
| --- | --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8 | Browser application and build pipeline |
| UI | Tailwind CSS 4, shadcn/ui, Base UI, Hugeicons | Components, styling, themes, and accessible controls |
| Editor and navigation | Monaco Editor, React Router, React Markdown | Python editing, client-side routing, and lab instructions |
| Authentication | Supabase Auth, Supabase JavaScript client, `jose` | Login/session management and backend JWT verification |
| Backend | Next.js 16 App Router, TypeScript, Node.js | HTTP API route handlers |
| Application database | PostgreSQL, `pg`, SQL migrations | Courses, labs, executions, finals, telemetry, and browser-visible chat |
| Code runner | Go, Go HTTP server, Docker Engine SDK | Execution orchestration and concurrency control |
| Sandbox | Docker, Python 3.12, `unittest` | Isolated test execution |
| AI service | Python 3.14+, FastAPI, Uvicorn, OpenAI Python SDK | Tutor API and OpenRouter model access |
| AI persistence | SQLite | Sessions, pinned lab context, completed exchanges, and replay responses |
| Optional RAG | PyMuPDF, Sentence Transformers, ChromaDB | PDF/structured-material ingestion, local embeddings, and retrieval |
| Testing | Node.js test runner, Playwright, pytest, Go tests/race detector | Contracts, browser workflows, service behavior, and integration checks |
| Deployment | Vercel, AWS EC2, Caddy, systemd | Frontend/API hosting and persistent runner/tutor services |

The OpenRouter model is configured through `OPENROUTER_MODEL`; the application does not require one hard-coded model. RAG is disabled by default. Its local embedding implementation uses `all-MiniLM-L6-v2`; enabling retrieval requires the optional dependencies and an indexed collection. Uploading a course lab does not automatically index a RAG knowledge base.

## Repository layout

```text
seekhein/
├── frontend/
│   ├── src/components/       # UI, editor controls, assistant, notifications
│   ├── src/pages/            # Courses, labs, uploads, and reports
│   ├── src/lib/              # API contracts, persistence, integrity utilities
│   ├── tests/                # Unit and Playwright browser tests
│   └── docs/                 # Frontend implementation notes
├── backend/
│   ├── app/api/              # Next.js HTTP routes
│   ├── lib/                  # Authorization, execution, submissions, and chat
│   ├── db/migrations/        # Ordered application migrations
│   ├── tests/                # Unit and integration tests
│   ├── demo-lab/             # Sample upload files
│   └── docs/                 # Frontend/backend API contracts
├── runner/
│   ├── cmd/runner/           # HTTP server entry point
│   ├── internal/sandbox/     # Docker lifecycle and resource controls
│   ├── docker/python-sandbox/# Python image and test harness
│   └── docs/                 # Runner specification and API
├── ai-server/
│   ├── api/                  # Stateful tutor HTTP API
│   ├── agent/                # Context, sessions, sanitization, Socratic engine
│   ├── rag/                  # Ingestion, embeddings, vector storage, retrieval
│   ├── config/               # Environment-based settings
│   └── tests/                # AI service and retrieval tests
└── scripts/deploy-ec2.sh     # Combined runner/tutor deployment helper
```

## Local development

### Prerequisites

- Node.js **22.18 or newer** and npm for the frontend/backend.
- The Go toolchain specified by [`runner/go.mod`](runner/go.mod), currently **1.27.4**.
- A working Docker Engine accessible to the runner process.
- Python **3.14 or newer** and `uv` for the AI service. Student sandbox code runs on Python **3.12**.
- A Supabase project, a compatible PostgreSQL application schema, and teacher/student profiles.
- An OpenRouter API key and model slug for live AI responses.

```bash
git clone https://github.com/seekhain/seekhein.git
cd seekhein
```

### Database and account preparation

The migration chain assumes `public.profiles` and `public.labs` already exist. A historical labs-table migration is available at [`frontend/src/db/migrations/002_create_labs.sql`](frontend/src/db/migrations/002_create_labs.sql), but the repository does **not** contain a complete fresh-database bootstrap or profile-provisioning migration. Prepare that base schema before applying the feature migrations; do not treat the first course migration as an empty-database installer.

Users need a Supabase Auth account and a matching `public.profiles` record containing `id`, `email`, `full_name`, and the `student` or `teacher` role. The current UI provides login; enrollment expects an existing student profile. Backend token verification accepts ES256/RS256 tokens using the Supabase project's JWKS endpoint.

Apply each file under `backend/db/migrations/` once, in this order:

| Order | Migration | Adds |
| --- | --- | --- |
| 1 | `20261126_001_courses.sql` | Courses, enrollment, and course/lab ownership |
| 2 | `20261127_001_integrity.sql` | Append-only activity and stored executions |
| 3 | `20261127_002_final_submissions.sql` | Final versions and source-bound idempotency |
| 4 | `20261127_003_submission_limits.sql` | Numeric submission limits |
| 5 | `20261127_004_lab_validation.sql` | Reference-solution validation audit |
| 6 | `20261128_001_runner_output.sql` | Complete stored execution diagnostics |
| 7 | `20261128_002_submit_anyway.sql` | Unfinished final submissions |
| 8 | `20261128_003_ai_chat.sql` | Tutor output, conversations, turns, and dispatch records |
| 9 | `20261128_004_stateful_tutor.sql` | Stateful protocol, context acknowledgement, recovery, and cleanup |

For an existing installation, finish/recover processing chat turns and drain old backend workers before applying the stateful-tutor migration. Existing version 1 chats remain readable; new chats use version 2. Integration tests use isolated schemas and do not migrate the application's public schema.

### Start the code runner

In a terminal at the repository root:

```bash
cd runner
make sandbox-image
RUNNER_ADDR=127.0.0.1:8081 go run ./cmd/runner
```

Check `http://127.0.0.1:8081/health`. The standalone server can also build its embedded image automatically; the explicit image-build step makes setup easier to diagnose.

Default sandbox limits include 128 MiB memory, 0.5 CPU, 64 processes, a two-second per-test timeout, and a six-second container deadline. Containers run as a non-root user with networking disabled, a read-only root filesystem, dropped Linux capabilities, and `no-new-privileges`. The default standalone concurrency is four; the EC2 helper defaults to two.

### Start the AI service

Create `ai-server/.env` locally:

```dotenv
OPENROUTER_API_KEY=your-openrouter-key
OPENROUTER_MODEL=your-provider/model-slug
ENABLE_RAG=false
SESSION_DB_PATH=./data/sessions.db
MAX_HISTORY_TURNS=3
```

```bash
cd ai-server
uv sync
uv run uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Check `http://127.0.0.1:8000/health`; interactive API documentation is at `/docs`.

`MAX_HISTORY_TURNS=3` sends the last three completed question/answer exchanges to the model. The AI service and deployment script default to **6**, so set this explicitly to retain the three-exchange window. SQLite must remain on persistent storage in deployment; PostgreSQL chat history does not automatically rebuild a lost AI session database.

For optional retrieval, install `uv sync --extra rag`, index approved learning material using the ingestion functions, and enable `ENABLE_RAG=true`. See the [RAG documentation](ai-server/docs/rag_pipeline.md). The current tutor context builder does not supply lab/task filters to retrieval, so do not assume automatic per-course retrieval isolation.

### Start the backend

Copy `backend/.env.example` to `backend/.env.local` and fill in:

```dotenv
DATABASE_URL=postgresql://user:password@database-host:5432/database
SUPABASE_URL=https://your-project.supabase.co
RUNNER_URL=http://127.0.0.1:8081
RUNNER_INTERNAL_KEY=
TUTOR_API_URL=http://127.0.0.1:8000
TUTOR_API_TOKEN=
```

Blank runner/tutor credentials are for locally bound, unauthenticated development services. Deployed gateways require the corresponding secrets. Service URLs are origins, without `/run` or `/api/v1/tutor` appended.

```bash
cd backend
npm ci
npm run dev
```

The backend starts at `http://localhost:3000`; its liveness endpoint is `/api/health`. That endpoint alone does not verify the database, runner, or tutor.

### Start the frontend

Create `frontend/.env.local`:

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
BACKEND_URL=http://localhost:3000
```

Use the same Supabase project as the backend.

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to `BACKEND_URL`; restart it after changing this value. The publishable Supabase key is a client configuration value. Database passwords, runner secrets, tutor tokens, and OpenRouter keys must remain server-side.

### Try the teacher/student workflow

1. Sign in with a prepared teacher account and create a course.
2. Enroll an existing student by email.
3. Upload the files from [`backend/demo-lab/`](backend/demo-lab/) and choose a submission limit.
4. Sign in as that student, open the course lab, and run the code.
5. Inspect the console, ask the assistant a question, and submit a version.
6. Return to the teacher account and inspect the student's report and submitted source.

Tests should use compatible Python `unittest.TestCase` methods; the bundled examples import the student's functions from `solution`. Bare test functions and older custom `expect(...)` formats are not supported by the current runner.

## Deployment

The frontend and backend can be separate Vercel projects with roots `frontend` and `backend`. Build the frontend with `npm run build` and serve `dist/`; use the Next.js deployment configuration for the backend.

For the deployed frontend, [`frontend/vercel.json`](frontend/vercel.json) routes `/api/*` to the backend and other paths to the SPA. Update that rewrite when changing backend deployments. `BACKEND_URL` affects the local Vite development proxy, not the deployed rewrite. Backend previews must be reachable through the chosen deployment-protection configuration; a redirect to Vercel login is not an API response.

The runner needs Docker, and the AI service needs persistent SQLite storage. The repository includes [`scripts/deploy-ec2.sh`](scripts/deploy-ec2.sh) for installing both on an EC2 host with systemd and Caddy. Inspect its options with:

```bash
bash scripts/deploy-ec2.sh --help
```

The script configures separate HTTPS hostnames, loopback-bound services, runner `X-Internal-Key` authentication, and tutor Bearer authentication, while allowing `/health`. Authentication is enforced by the deployed gateway; the standalone runner and FastAPI development entry point do not implement those gateway checks themselves. Do not expose their unauthenticated ports directly.

Configure backend hosting for the documented 60-second chat route budget; tutor requests have a 45-second deadline and recovery/cleanup leases last 120 seconds. Verify migration state, token configuration, persistent storage, and live service integration before release. The deployment helper's basic smoke check is not a substitute for the stateful replay-and-cleanup integration test.

## Testing and verification

Run commands from the indicated service directory.

| Service | Commands |
| --- | --- |
| Frontend | `npm test`, `npm run lint`, `npx tsc -p tsconfig.app.json --incremental false`, `npm run build` |
| Frontend browser workflows | `npm run test:browser` |
| Backend | `npm test`, `npm run lint`, `npx tsc --noEmit --incremental false`, `npm run build` |
| Runner | `make test`, `make vet`, `make build` |
| AI service | `uv run pytest` |

The Playwright configuration uses locally installed Chrome, starts Vite on port 5178, and mocks application APIs. Runner tests include Docker integration cases that can be skipped when Docker or the sandbox image is unavailable. The full AI test suite includes optional RAG imports and tests needing local PDF materials/model assets; install RAG extras and provide those fixtures for those cases. Do not assume every service's full suite runs from a clean clone without its prerequisites.

Backend integration checks are separate from `npm test`:

```bash
# From backend/, using a configured development environment:
node --env-file=.env.local --test tests/integration/courses.test.mjs
node --env-file=.env.local --test tests/integration/final-submissions.test.mjs
node --env-file=.env.local --test tests/integration/chat.test.mjs

# Live service checks with synthetic data:
node --env-file=.env.local --test tests/integration/runner-output.test.mjs
node --env-file=.env.local --test tests/integration/runner-validation.test.mjs
node --env-file=.env.local --test tests/integration/tutor.test.mjs
```

The database suites exercise real PostgreSQL behavior with mocked external boundaries and isolated test data. The live tutor check creates a fresh synthetic session, verifies completed-turn replay, and cleans it up. It needs the configured service/token and can incur model usage; never reuse a real student's conversation for testing.

## Integrity, privacy, and current boundaries

- Course ownership, enrollment, and role checks are enforced by the backend. Students cannot inspect another student's chat; accepted-source inspection is restricted to the course owner.
- The editor restricts external paste/drop and large insertions under the current policy, while allowing supported internal editor copy/paste. Tab visibility and window focus events are recorded for review.
- Integrity flags describe browser-observed activity, not proof of cheating. Missing telemetry does not prove clean activity, and current scores can change as delayed events arrive.
- Reference solution and test source files are not returned by student lab routes. Student execution diagnostics intentionally include test labels, inputs, expected/actual values, and available errors.
- Authorized lab context, including private tests/reference material, is sent server-to-server to the tutor and can enter model context. Prompt instructions alone do not guarantee model-level confidentiality.
- Current code and executed code are tracked separately. Editing after a run does not relabel old output as a result of the new code.
- Submission and chat replay protect committed outcomes. They do not establish exactly-once code execution or model invocation across every crash or overlapping retry.
- Student execution currently targets Python. There is no teacher grade-entry endpoint or complete empty-database/account bootstrap in this repository.

## Further documentation

- [Backend overview and routes](backend/README.md)
- [Final submissions and limits](backend/docs/frontend-final-submissions.md)
- [Console and runner output](backend/docs/frontend-runner-output.md)
- [Teacher upload validation](backend/docs/frontend-lab-validation.md)
- [Integrity and telemetry](backend/docs/frontend-integrity.md)
- [Stateful student assistant API](backend/docs/frontend-ai-assistant.md)
- [Frontend assistant implementation](frontend/docs/student-assistant-integration.md)
- [Runner API](runner/docs/code-runner-api.md) and [runner specification](runner/docs/code-runner-spec.md)
- [AI service setup](ai-server/README.md), [backend integration](ai-server/docs/backend_integration.md), and [RAG pipeline](ai-server/docs/rag_pipeline.md)
