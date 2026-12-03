# Peery — Software Project Increment 1 Backend Defense Reviewer

> **Goal for Increment 1 Defense (1-or-0 Oral Question):**
> Be ready to explain **how the Spring Boot backend (`com.peery.app`) is structured**, **how a request flows from Postman/React to Supabase PostgreSQL and back**, and **what breaks (compile-time, startup, or runtime HTTP error)** if any file, annotation, or configuration is removed or altered.

---

## 1. Exact Package & Layer Architecture (`com.peery.app`)

The backend (`Peery/backend`) is a **stateless, layered Spring Boot 3.2.5 (Java 17) REST API** following strict separation of concerns:

```text
Peery/backend/
├── pom.xml                                        # Maven dependencies (Web, Security, Validation, Data JPA, PostgreSQL, Flyway, JJWT 0.12.6)
├── .env                                           # Environment secrets (DB_URL, DB_USERNAME, DB_PASSWORD, JWT_SECRET, INSTRUCTOR_INVITE_CODE, CORS_ALLOWED_ORIGINS)
└── src/main/
    ├── java/com/peery/app/
    │   ├── PeeryApplication.java                  # @SpringBootApplication entry point
    │   ├── config/
    │   │   ├── SecurityConfig.java                # Stateless SecurityFilterChain, CORS, BCryptPasswordEncoder, RBAC path rules
    │   │   └── ClockConfig.java                   # Injectable UTC Clock bean (added in Phase 3+ for testable time windows)
    │   ├── security/
    │   │   ├── JwtAuthFilter.java                 # OncePerRequestFilter: reads "Authorization: Bearer <jwt>", populates SecurityContext
    │   │   ├── JwtTokenProvider.java              # Signs (HMAC-SHA256+) & parses JWTs (subject=email, claim "role"=STUDENT|INSTRUCTOR)
    │   │   ├── RestAuthenticationEntryPoint.java  # Returns JSON 401 UNAUTHENTICATED when token is missing/invalid/expired
    │   │   └── RestAccessDeniedHandler.java       # Returns JSON 403 FORBIDDEN when user's role cannot access the URL
    │   ├── controller/                            # HTTP layer (@RestController): routing, @Valid input binding, status codes, delegates to @Service
    │   │   ├── AuthController.java                # POST /api/auth/register, POST /api/auth/login
    │   │   ├── UserController.java                # GET /api/users/me
    │   │   ├── RbacProbeController.java           # GET /api/student/ping, GET /api/instructor/ping
    │   │   ├── ProjectController.java             # Instructor CRUD on /api/instructor/projects + GET /api/instructor/students
    │   │   ├── TeamController.java                # POST/DELETE teams & members under /api/instructor/projects/{projectId}/teams
    │   │   ├── StudentProjectController.java      # GET /api/student/projects
    │   │   └── (Phases 3–5): StudentEvaluationController, StudentResultsController, InstructorResultsController,
    │   │                     InstructorAttributionController, InstructorGradeController, StudentGradeController,
    │   │                     ProfileController, PasswordResetController
    │   ├── service/                               # Business logic & transaction boundary (@Service, @Transactional)
    │   │   ├── AuthService.java                   # Registration (invite code + BCrypt hashing + email normalization) & Login
    │   │   ├── CustomUserDetailsService.java      # Bridges UserRepository to Spring Security AuthenticationManager during login
    │   │   ├── UserService.java                   # Looks up signed-in user by JWT subject (email)
    │   │   ├── ProjectService.java                # Project CRUD, instructor ownership enforcement (getOwnedProject), date window check
    │   │   ├── TeamService.java                   # Team creation/deletion, student role check, duplicate team/member guards
    │   │   ├── StudentProjectService.java         # Lists a student's assigned projects & teammates (excluding caller)
    │   │   └── (Phases 3–5): EvaluationService, CriterionService, EvaluationWindowPolicy, ResultsService,
    │   │                     ScoreAggregator, AttributionService, GradeService, ProfileService, PasswordService
    │   ├── repository/                            # Data access layer (Spring Data JPA JpaRepository interfaces)
    │   │   ├── UserRepository.java                # findByEmail, existsByEmail, findByRoleOrderByFullNameAsc
    │   │   ├── ProjectRepository.java             # findByInstructorIdOrderByCreatedAtDesc, findByIdAndInstructorId
    │   │   ├── TeamRepository.java                # findByProjectIdOrderByNameAsc, findByIdAndProjectId, countByProjectIds
    │   │   └── TeamMemberRepository.java          # existsByProjectIdAndStudentId, JOIN FETCH queries for teams & students
    │   ├── entity/                                # JPA @Entity classes mapped 1-to-1 to PostgreSQL tables
    │   │   ├── RoleEntity.java                    # Enum: STUDENT, INSTRUCTOR
    │   │   ├── UserEntity.java                    # Maps to `users` table
    │   │   ├── ProjectEntity.java                 # Maps to `projects` table (cascades delete to teams)
    │   │   ├── TeamEntity.java                    # Maps to `teams` table (cascades delete to members)
    │   │   └── TeamMemberEntity.java              # Maps to `team_members` table (denormalized project_id + composite FK)
    │   ├── dto/                                   # Java records for immutable Request (@Valid) & Response payloads (never expose JPA entities)
    │   └── exception/
    │       ├── ApiException.java                  # Custom RuntimeException carrying HttpStatus + machine-readable error code
    │       ├── ApiError.java                      # Standard JSON error record (timestamp, status, code, message, fieldErrors)
    │       └── GlobalExceptionHandler.java        # @RestControllerAdvice translating exceptions into clean ApiError JSON responses
    └── resources/
        ├── application.yml                        # Spring config: imports .env, HikariCP, Hibernate ddl-auto: validate, Flyway enabled
        └── db/migration/                          # Flyway versioned SQL migrations (V1..V5)
```

### Why Do We Use DTO Records Instead of Returning JPA Entities Directly?
1. **Security & Anonymity**: Returning `UserEntity` would risk exposing `passwordHash`; returning `EvaluationEntity` in Phase 3/4 would leak `evaluator` identity to rated students. Java `record` DTOs (`UserResponse`, `ProjectResponse`, `StudentResultSummaryDTO`) guarantee only whitelisted fields are serialized.
2. **Preventing LazyInitializationException & Infinite JSON Recursion**: Because `spring.jpa.open-in-view` is set to `false` in `application.yml` and `@ManyToOne(fetch = FetchType.LAZY)` is used on entities, serializing raw entities in Jackson outside `@Transactional` would crash or loop between `ProjectEntity <-> TeamEntity`.

---

## 2. Pipeline & Data Flow Across the File Structure

Every HTTP request in Peery moves through a **strict one-way pipeline** (downward on the way in, upward on the way out). **Controllers never talk to Repositories directly, and Entities never leave the Service layer.**

```mermaid
flowchart TD
    Client["Client (React axiosClient.ts / Postman)"] -->|"1. HTTP + JSON + Bearer JWT"| Filter["security/JwtAuthFilter.java\n+ security/JwtTokenProvider.java"]
    Filter -->|"Invalid/Missing JWT on protected route"| AuthErr["security/RestAuthenticationEntryPoint.java\n(401 UNAUTHENTICATED JSON)"]
    Filter -->|"Valid JWT -> sets SecurityContext"| Sec["config/SecurityConfig.java\n(Role & URL Prefix Guard)"]
    Sec -->|"Wrong Role (e.g. STUDENT -> /api/instructor/**)"| DenyErr["security/RestAccessDeniedHandler.java\n(403 FORBIDDEN JSON)"]
    Sec -->|"Authorized -> DispatcherServlet"| Ctrl["controller/*.java (@RestController)\nValidates @Valid Request DTO"]
    Ctrl -->|"Calls Service with JWT email + Request DTO"| Svc["service/*.java (@Service, @Transactional)\nBusiness Rules, Ownership & Mapping"]
    Svc -->|"ApiException / Validation / Unexpected Error"| Advice["exception/GlobalExceptionHandler.java\n(@RestControllerAdvice -> ApiError JSON)"]
    Svc -->|"Calls JPA Interface with Entity / Params"| Repo["repository/*.java (JpaRepository)\nSpring Data Queries & JOIN FETCH"]
    Repo -->|"Hibernate ORM + HikariCP"| DB[("Supabase PostgreSQL\nSchema owned by db/migration/V1..V5")]
    DB -->|"SQL Result -> Entity"| Repo
    Repo -->|"Entity / Projection"| Svc
    Svc -->|"Maps Entity -> Immutable Response DTO"| Ctrl
    Ctrl -->|"HTTP Status + Response DTO JSON"| Client
```

### Layer-by-Layer Data Transformation (What Enters & Leaves Each Package)

| Stage | Package / Exact Files | Data Format In | Responsibility & Guardrails | Data Format Out |
| :--- | :--- | :--- | :--- | :--- |
| **1. Transport & Auth** | `security/JwtAuthFilter.java`, `JwtTokenProvider.java` | Raw HTTP + `Authorization: Bearer <jwt>` | Parses & verifies HMAC signature + expiry (`JWT_SECRET`). Extracts `email` (`sub`) and `role` claim into `SecurityContextHolder`. | `Authentication` (`email`, `ROLE_*`) |
| **2. Route Guard** | `config/SecurityConfig.java`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler` | `HttpServletRequest` + `Authentication` | Enforces CORS (`localhost:5173`), statelessness, `/api/auth/**` public, `/api/student/**` (`STUDENT`), `/api/instructor/**` (`INSTRUCTOR`). | Pass to Controller, or `401`/`403` `ApiError` JSON |
| **3. HTTP Binding** | `controller/*.java` + `dto/*Request.java` | JSON Request Body / Path / Query Params | Jackson deserializes JSON into immutable Java `record` DTOs; Jakarta `@Valid` checks `@NotBlank`, `@Email`, `@NotNull`, `@Size`. Extracts caller identity via `authentication.getName()`. | Validated `*Request` DTO + `email` |
| **4. Business Logic** | `service/*.java` | `*Request` DTO + `email` | Opens `@Transactional` boundary. Enforces ownership (`ProjectService.getOwnedProject`), date windows, role rules, BCrypt hashing, and anonymity thresholds. Maps between DTOs and Entities. | `Entity` (to Repo) / `*Response` DTO (to Controller) |
| **5. Persistence** | `repository/*.java` + `entity/*.java` | `@Entity` objects / query params | Spring Data JPA generates SQL / executes JPQL (`JOIN FETCH`, `GROUP BY` counts). Hibernate maps rows 1-to-1 to `@Entity` classes validated against Flyway. | `Entity` / `Optional<Entity>` / `List<*>` |
| **6. Database** | `resources/db/migration/V1..V5.sql` | JDBC SQL via HikariCP | Supabase PostgreSQL enforces `UNIQUE`, `CHECK`, `FOREIGN KEY ... ON DELETE CASCADE`, append-only triggers (`V4`), and RLS. | Persisted rows / constraint errors |
| **7. Error Pipeline** | `exception/GlobalExceptionHandler.java`, `ApiException.java`, `ApiError.java` | Any thrown `Exception` (`ApiException`, `MethodArgumentNotValidException`, etc.) | Intercepts exceptions across all controllers and serializes a consistent JSON `{ timestamp, status, code, message, fieldErrors }`. | Structured `ApiError` JSON (`400`–`500`) |

---

## 3. Full End-to-End Request Lifecycle Trace

Here is the exact step-by-step path when Postman or React sends **`POST http://localhost:8080/api/instructor/projects`** with header `Authorization: Bearer <jwt>`:

1. **Client (Postman / React `axiosClient.ts`)**:
   - Sends `POST http://localhost:8080/api/instructor/projects` with JSON body `{ "title": "...", "description": "...", "evalStartDate": "...", "evalEndDate": "..." }` and `Authorization: Bearer <jwt>`.
2. **Servlet Filter Chain (`SecurityConfig.java` -> `JwtAuthFilter.java`)**:
   - Before reaching any controller, `JwtAuthFilter.doFilterInternal()` intercepts the request.
   - Extracts the token after `"Bearer "` and calls `JwtTokenProvider.parse(token)` to verify the HMAC signature and expiration using `JWT_SECRET`.
   - Extracts `email = claims.getSubject()` and `role = claims.get("role", String.class)`.
   - Populates `SecurityContextHolder` with `UsernamePasswordAuthenticationToken(email, null, [SimpleGrantedAuthority("ROLE_INSTRUCTOR")])`.
3. **URL Authorization Check (`SecurityConfig.java`)**:
   - Checks `.requestMatchers("/api/instructor/**").hasRole("INSTRUCTOR")`.
   - If no valid token was set -> `RestAuthenticationEntryPoint` immediately returns **`401 UNAUTHENTICATED`** JSON.
   - If the token belongs to a `STUDENT` (`ROLE_STUDENT`) -> `RestAccessDeniedHandler` immediately returns **`403 FORBIDDEN`** JSON.
   - Since the caller has `ROLE_INSTRUCTOR`, the request proceeds to `DispatcherServlet`.
4. **Controller Layer (`ProjectController.create()`)**:
   - Spring deserializes the JSON body into `ProjectRequest` and runs Jakarta Bean Validation (`@Valid`: `@NotBlank title`, `@NotNull evalStartDate`, `@NotNull evalEndDate`).
   - If validation fails -> throws `MethodArgumentNotValidException` -> caught by `GlobalExceptionHandler.handleValidation()` -> returns **`400 VALIDATION_FAILED`** with `fieldErrors`.
   - Calls `projectService.create(authentication.getName(), request)` where `authentication.getName()` comes strictly from the verified JWT subject (never from a client-supplied parameter).
5. **Service Layer (`ProjectService.create()`)**:
   - Opens a database transaction (`@Transactional`).
   - Calls `userRepository.findByEmail(email)` to load the `UserEntity` of the instructor.
   - Calls `validateWindow(evalStartDate, evalEndDate)` — if `!end.isAfter(start)`, throws `new ApiException(HttpStatus.BAD_REQUEST, "INVALID_DATE_RANGE", ...)`.
   - Instantiates `new ProjectEntity(instructor, title, description, evalStartDate, evalEndDate)` and calls `projectRepository.save(project)`.
6. **Repository & Database Layer (`ProjectRepository` -> Hibernate -> Supabase PostgreSQL)**:
   - `@PrePersist` on `ProjectEntity` sets `createdAt = Instant.now()`.
   - Hibernate executes `INSERT INTO projects (instructor_id, title, description, eval_start_date, eval_end_date, created_at) VALUES (...)` over the HikariCP connection pool (`maximum-pool-size: 5`) to Supabase PostgreSQL.
   - PostgreSQL enforces `chk_projects_eval_window CHECK (eval_end_date > eval_start_date)` and returns the generated `id`.
7. **DTO Mapping & HTTP Response**:
   - `ProjectService` maps the saved `ProjectEntity` into a `ProjectResponse` record (`teamCount = 0`, `studentCount = 0`).
   - `ProjectController` wraps it in `ResponseEntity.status(HttpStatus.CREATED).body(...)` and returns **`201 Created`** JSON.

---

## 4. Dependency, Configuration & Database Wiring

### Key Dependencies (`Peery/backend/pom.xml`)
- **`spring-boot-starter-web`**: Embedded Tomcat (port `8080`), Spring MVC (`@RestController`), Jackson JSON serialization.
- **`spring-boot-starter-validation`**: Hibernate Validator for `@Valid`, `@NotBlank`, `@Email`, `@Size`, `@NotNull`.
- **`spring-boot-starter-security`**: `SecurityFilterChain`, `BCryptPasswordEncoder`, `AuthenticationManager`.
- **`spring-boot-starter-data-jpa`** + **`postgresql`**: Hibernate ORM, Spring Data JPA repositories, JDBC driver for Supabase PostgreSQL.
- **`flyway-core`**: Automated SQL schema migrations on application startup (`classpath:db/migration`).
- **`jjwt-api` / `jjwt-impl` / `jjwt-jackson` (`0.12.6`)**: JJWT library for signing and verifying stateless JWT tokens.

### Application Configuration (`application.yml` + `backend/.env`)
- **`spring.config.import: optional:file:.env[.properties]`**: Automatically loads `Peery/backend/.env` at startup so no credentials are hardcoded in `application.yml`.
- **Environment Variables Required in `backend/.env`**:
  - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` -> Injected into `spring.datasource.*` (Supabase PostgreSQL pooler URL).
  - `JWT_SECRET` (must be >= 32 bytes), `JWT_EXPIRATION_MINUTES` (default `60`) -> Injected into `JwtTokenProvider`.
  - `INSTRUCTOR_INVITE_CODE` -> Injected into `AuthService` (`@Value("${app.instructor-invite-code}")`), compared using constant-time `MessageDigest.isEqual()`.
  - `CORS_ALLOWED_ORIGINS` (default `http://localhost:5173`) -> Injected into `SecurityConfig.corsConfigurationSource()`.
- **`spring.jpa.hibernate.ddl-auto: validate`**: **Crucial architectural choice!** Hibernate does **NOT** create or alter tables (`update`/`create` is disabled). Flyway owns 100% of the database schema, and Hibernate only validates at startup that the Java `@Entity` classes match the PostgreSQL tables.
- **`spring.jpa.open-in-view: false`**: Disables the Open Session in View anti-pattern so all database queries must complete inside `@Transactional` service methods.

### Flyway Migrations (`src/main/resources/db/migration/`)
| Migration File | Commit Introduced | Tables Created | Key Constraints, Indexes & Security Enforced |
| :--- | :--- | :--- | :--- |
| **`V1__init_auth.sql`** | Commit #1 (`db15bab`) | `users` | `uq_users_email UNIQUE (email)`, `chk_users_role CHECK (role IN ('STUDENT', 'INSTRUCTOR'))`, `chk_users_email_lower CHECK (email = LOWER(email))`, `ENABLE ROW LEVEL SECURITY` (blocks Supabase public REST API while backend `postgres` role bypasses RLS). |
| **`V2__projects_teams.sql`** | Commit #2 (`f3cb44c`) | `projects`, `teams`, `team_members` | `chk_projects_eval_window CHECK (eval_end_date > eval_start_date)`, case-insensitive unique index `uq_teams_project_name ON teams (project_id, LOWER(name))`, composite FK `fk_team_members_team (team_id, project_id) REFERENCES teams (id, project_id) ON DELETE CASCADE`, and **`uq_team_members_project_student UNIQUE (project_id, student_id)`** (guarantees 1 team per student per project at the DB level). |
| **`V3__evaluations.sql`** | Commit #3 (`f70c0c8`) | `criteria`, `evaluations`, `evaluation_scores` | `uq_evaluation_pairing UNIQUE (project_id, evaluator_id, evaluatee_id)`, `chk_evaluation_not_self CHECK (evaluator_id <> evaluatee_id)`, `uq_score_evaluation_criterion UNIQUE (evaluation_id, criterion_id)`, plus optimistic locking `version BIGINT NOT NULL DEFAULT 0`. |
| **`V4__grade_overrides.sql`** | Commit #4 (`47e4ba8`) | `grade_overrides` | `chk_override_action` (`SET` requires 0..100 percent; `REVOKE` requires null), `chk_override_reason CHECK (char_length(btrim(reason)) >= 10)`, and PL/pgSQL trigger **`trg_grade_overrides_no_update`** (`prevent_grade_override_update()`) that raises an exception on any `UPDATE`, making the audit log **strictly append-only**. |
| **`V5__profiles_password_reset.sql`** | Commit #4 (`47e4ba8`) | `user_profiles`, `password_reset_tokens` | 1-to-1 `user_profiles (user_id PK)`, `password_reset_tokens` storing only `token_hash VARCHAR(64) UNIQUE` (SHA-256 hex, never the raw token), `expires_at`, and `used_at`. |

---

## 5. Ten Realistic "What Happens If..." Defense Scenarios

### Scenario 1: What if a Controller file (e.g., `ProjectController.java`) is deleted, or its `@RestController` / `@RequestMapping` annotation is removed/changed?
- **Exact File**: `src/main/java/com/peery/app/controller/ProjectController.java`
- **What Happens Technically**:
  - **No compile error and no startup crash** (because nothing injects a Controller into another class).
  - However, Spring MVC never registers the routes (`/api/instructor/projects`, `/api/instructor/students`).
  - When React or Postman sends a request to `GET /api/instructor/projects` with a valid Instructor JWT, `JwtAuthFilter` and `SecurityConfig` pass the request through, `DispatcherServlet` finds no matching handler and throws `NoResourceFoundException`, which `GlobalExceptionHandler.handleNotFound()` catches and returns **`404 NOT_FOUND` (`"Resource not found"`)**.
- **2-Sentence Oral Answer**:
  > *"If `ProjectController` is deleted or its `@RestController` annotation is removed, the backend still compiles and starts normally because no other bean depends on a controller. However, Spring MVC will not register the `/api/instructor/projects` endpoints, so any authenticated Instructor request will fall through to `GlobalExceptionHandler` and return a `404 NOT_FOUND` JSON response."*

---

### Scenario 2: What if a Service class (e.g., `ProjectService.java`) is deleted, OR its `@Service` annotation is removed?
- **Exact File**: `src/main/java/com/peery/app/service/ProjectService.java` (injected into `ProjectController` and `TeamService`)
- **What Happens Technically**:
  - **If `ProjectService.java` is deleted**: **Compile-time failure (`mvn compile` fails)** in `ProjectController.java` and `TeamService.java` with `cannot find symbol: class ProjectService`.
  - **If only `@Service` is removed from `ProjectService`**: It **compiles**, but **crashes at Spring Boot startup** with `NoSuchBeanDefinitionException` ("Parameter 0 of constructor in `com.peery.app.controller.ProjectController` required a bean of type `com.peery.app.service.ProjectService` that could not be found").
- **2-Sentence Oral Answer**:
  > *"Deleting `ProjectService.java` causes an immediate Java compile-time error in `ProjectController` and `TeamService` because they inject it via constructor injection. If we keep the file but remove the `@Service` annotation, the code compiles, but Spring Boot crashes on startup with a `NoSuchBeanDefinitionException` because Spring's IoC container cannot find a managed `ProjectService` bean to wire into `ProjectController`."*

---

### Scenario 3: What if a Repository interface (e.g., `TeamRepository.java`) is deleted, or a query method name is mistyped?
- **Exact File**: `src/main/java/com/peery/app/repository/TeamRepository.java` (injected into `ProjectService` and `TeamService`)
- **What Happens Technically**:
  - **If `TeamRepository.java` is deleted**: **Compile-time failure** in `ProjectService.java` and `TeamService.java`.
  - **If a derived query method is mistyped** (e.g., renaming `existsByProjectIdAndNameIgnoreCase` to `existsByProjectIdAndTeamTitle` when `TeamEntity` has no `teamTitle` field): It compiles, but **crashes at Spring Boot startup** with `PropertyReferenceException: No property 'teamTitle' found for type 'TeamEntity'` when Spring Data JPA tries to generate the proxy implementation.
- **2-Sentence Oral Answer**:
  > *"Deleting `TeamRepository` breaks compilation in `ProjectService` and `TeamService` where it is injected. If a method name inside `TeamRepository` is mistyped so it doesn't match `TeamEntity`'s fields, the project compiles, but Spring Boot fails at startup with a `PropertyReferenceException` when Spring Data JPA parses the derived query method."*

---

### Scenario 4: What if an Entity class (`ProjectEntity.java` or `UserEntity.java`) does not match a Flyway SQL table or column?
- **Exact Files**: `src/main/java/com/peery/app/entity/ProjectEntity.java` + `src/main/resources/application.yml` (`ddl-auto: validate`)
- **What Happens Technically**:
  - Because `spring.jpa.hibernate.ddl-auto` is set to **`validate`** in `application.yml`, Hibernate checks every `@Entity` and `@Column` against the actual PostgreSQL schema right after Flyway runs on startup.
  - If a column name in `ProjectEntity` (e.g., `@Column(name = "eval_start_date")`) is changed to a column that doesn't exist in `V2__projects_teams.sql`, **Spring Boot refuses to start** and throws `SchemaManagementException: Schema-validation: missing column [...] in table [projects]`.
- **2-Sentence Oral Answer**:
  > *"Because we configured `spring.jpa.hibernate.ddl-auto: validate` in `application.yml`, Hibernate never auto-modifies the database and instead validates every `@Entity` against the Flyway schema on startup. If an entity field or `@Column` doesn't match the PostgreSQL table, Spring Boot immediately aborts startup with a Hibernate `SchemaManagementException` rather than failing silently at runtime."*

---

### Scenario 5: What if a Flyway migration file (`V1__init_auth.sql` or `V2__projects_teams.sql`) is edited after it already ran, deleted, or given a duplicate version (`V2__...`)?
- **Exact Files**: `src/main/resources/db/migration/V1__init_auth.sql`, `V2__projects_teams.sql`
- **What Happens Technically**:
  - Flyway stores every applied migration's version, filename, and CRC32 checksum in the PostgreSQL table `flyway_schema_history`.
  - **If an already-applied migration is edited**: Flyway detects a checksum mismatch on startup and **crashes before the app starts** with `FlywayValidateException: Migration checksum mismatch for migration version 2`.
  - **If an applied migration file is deleted locally**: Flyway fails validation with `Validate failed: Detected applied migration not resolved locally`.
  - **If two files share the same version prefix (`V2__a.sql` and `V2__b.sql`)**: Flyway crashes on startup with `Found more than one migration with version 2`.
- **2-Sentence Oral Answer**:
  > *"Flyway tracks the version and checksum of every executed SQL script inside the `flyway_schema_history` table in PostgreSQL. If we edit or delete an already-applied migration like `V2__projects_teams.sql`, or create two migrations with the same `V2__` version number, Flyway throws a `FlywayValidateException` on startup and stops the backend from booting."*

---

### Scenario 6: What if `SecurityConfig.java` or `JwtAuthFilter.java` is removed or misconfigured?
- **Exact Files**: `src/main/java/com/peery/app/config/SecurityConfig.java`, `src/main/java/com/peery/app/security/JwtAuthFilter.java`
- **What Happens Technically**:
  - **If `JwtAuthFilter` is not added to `SecurityFilterChain`**: The `Authorization: Bearer <jwt>` header is completely ignored; `SecurityContextHolder` stays empty (`anonymousUser`), and every protected endpoint (`/api/users/me`, `/api/student/**`, `/api/instructor/**`) returns **`401 UNAUTHENTICATED`**.
  - **If `SecurityConfig.java` is deleted entirely**: First, `AuthService` fails to start (`NoSuchBeanDefinitionException` for `PasswordEncoder` and `AuthenticationManager` beans defined in `SecurityConfig`). Second, Spring Security falls back to default stateful form-login/basic-auth, blocking CORS from React (`localhost:5173`) and breaking JWT authentication.
- **2-Sentence Oral Answer**:
  > *"If `JwtAuthFilter` is removed from `SecurityConfig`, Spring Security never reads the `Authorization: Bearer` header, leaving `SecurityContextHolder` empty so every protected endpoint returns `401 Unauthorized`. If `SecurityConfig` itself is deleted, Spring Boot fails to start because `AuthService` requires the `PasswordEncoder` and `AuthenticationManager` beans declared in `SecurityConfig`."*

---

### Scenario 7: What if `GlobalExceptionHandler.java` (`@RestControllerAdvice`) is deleted?
- **Exact File**: `src/main/java/com/peery/app/exception/GlobalExceptionHandler.java`
- **What Happens Technically**:
  - The app compiles and starts, **except** whenever a service throws `ApiException` (e.g., `409 TEAM_NAME_TAKEN`, `403 INVALID_INVITE_CODE`, `404 PROJECT_NOT_FOUND`) or `BadCredentialsException` on login:
  - Without `GlobalExceptionHandler` to map `ApiException` to its `HttpStatus` and `ApiError` JSON body, uncaught `ApiException` (which extends `RuntimeException`) bubbles up to Tomcat/Spring's `BasicErrorController` as an unhandled **`500 Internal Server Error`** with a generic error shape, breaking both status codes (`400`/`403`/`404`/`409` become `500`) and the frontend's `parseApiError()` handler!
  - *(Note: Filter-level `401` and `403` from `RestAuthenticationEntryPoint` and `RestAccessDeniedHandler` still work because they run in the Security filter chain before controllers).*
- **2-Sentence Oral Answer**:
  > *"If `GlobalExceptionHandler` is deleted, custom business exceptions like `ApiException` (for example, `409 TEAM_NAME_TAKEN` or `404 PROJECT_NOT_FOUND`) are no longer translated into structured `ApiError` responses with their proper HTTP status codes. Instead, they bubble up as unhandled runtime exceptions that Spring turns into generic `500 Internal Server Error` responses, breaking the API contract and frontend error messages."*

---

### Scenario 8: What if `backend/.env` is missing, or `JWT_SECRET` is shorter than 32 characters, or changed while users are logged in?
- **Exact Files**: `Peery/backend/.env`, `src/main/resources/application.yml`, `src/main/java/com/peery/app/security/JwtTokenProvider.java`
- **What Happens Technically**:
  - **If `.env` is missing (and env vars aren't set in OS)**: Spring fails at startup with `PlaceholderResolutionException: Could not resolve placeholder 'DB_URL'` because `application.yml` references `${DB_URL}`, `${JWT_SECRET}`, etc.
  - **If `JWT_SECRET` is < 32 bytes**: `JwtTokenProvider`'s constructor explicitly checks `if (bytes.length < 32)` (line 25) and throws `IllegalStateException("app.jwt.secret must be at least 32 characters")` at startup (required for HMAC-SHA256 key strength).
  - **If `JWT_SECRET` is changed and the server restarts**: All previously issued JWTs in Postman or browser `localStorage` fail signature verification in `JwtTokenProvider.parse()`, causing `JwtAuthFilter` to reject them and return **`401 UNAUTHENTICATED`** (forcing everyone to log in again).
- **2-Sentence Oral Answer**:
  > *"If `backend/.env` is missing, Spring Boot fails on startup with a `PlaceholderResolutionException` for `${DB_URL}` and `${JWT_SECRET}`, and if `JWT_SECRET` is under 32 characters, `JwtTokenProvider`'s constructor throws an `IllegalStateException` on startup. If `JWT_SECRET` is changed while users are logged in, all existing tokens fail HMAC signature verification in `JwtAuthFilter` and immediately return `401 Unauthorized`."*

---

### Scenario 9: What if we add a new endpoint to a Controller without updating `SecurityConfig.java`?
- **Exact File**: `src/main/java/com/peery/app/config/SecurityConfig.java` (lines 47–53)
- **What Happens Technically**:
  - Because `SecurityConfig` uses **prefix-based wildcard rules** plus a **deny-by-default fallback**:
    - Any new endpoint under `/api/student/**` is **automatically** restricted to `ROLE_STUDENT`.
    - Any new endpoint under `/api/instructor/**` is **automatically** restricted to `ROLE_INSTRUCTOR`.
    - Any new endpoint under a brand-new prefix (e.g., `/api/reports/**` or `/api/users/me/profile`) hits `.anyRequest().authenticated()`, meaning **any valid JWT (`STUDENT` or `INSTRUCTOR`) is required**, while unauthenticated requests get `401`.
    - If a new endpoint is meant to be **public** (like `/api/public/health`) and is *not* under `/api/auth/**`, it will be blocked with `401 UNAUTHENTICATED` until added to `.permitAll()` in `SecurityConfig`.
- **2-Sentence Oral Answer**:
  > *"Because `SecurityConfig` uses prefix rules (`/api/student/**` -> `STUDENT`, `/api/instructor/**` -> `INSTRUCTOR`) and `.anyRequest().authenticated()` as a catch-all, any new endpoint under those prefixes automatically inherits its role protection without touching `SecurityConfig`. However, if we add an endpoint outside `/api/auth/**` that needs to be public, it will return `401 Unauthorized` until we explicitly whitelist it with `.permitAll()` in `SecurityConfig`."*

---

### Scenario 10: What if a `STUDENT` calls an `/api/instructor/**` endpoint, OR `Instructor B` requests `Instructor A`'s `projectId`?
- **Exact Files**: `SecurityConfig.java` -> `RestAccessDeniedHandler.java` (for role check) AND `ProjectService.java` line 148 (`getOwnedProject` for ownership check)
- **What Happens Technically**:
  - **Case A (`STUDENT` token -> `GET /api/instructor/projects`)**: Blocked at the **Filter layer** before the controller even runs! `SecurityConfig` sees `ROLE_STUDENT` != `ROLE_INSTRUCTOR`, invokes `RestAccessDeniedHandler`, and returns **`403 FORBIDDEN`** (`code: "FORBIDDEN"`).
  - **Case B (`Instructor B` token -> `GET /api/instructor/projects/{profAProjectId}`)**: Passes the filter layer (because Instructor B *does* have `ROLE_INSTRUCTOR`), enters `ProjectController.get()`, which calls `ProjectService.getOwnedProject(email, projectId)`. That method runs `projectRepository.findByIdAndInstructorId(projectId, instructor.getId())`, which returns `Optional.empty()`, throwing `ApiException(HttpStatus.NOT_FOUND, "PROJECT_NOT_FOUND", "Project not found")` -> **`404 NOT_FOUND`** (deliberately `404` instead of `403` so instructors cannot probe whether another instructor's project ID exists).
- **2-Sentence Oral Answer**:
  > *"A student calling `/api/instructor/**` is blocked at the Spring Security filter layer by `RestAccessDeniedHandler` with `403 FORBIDDEN` before reaching the controller. In contrast, an instructor requesting another instructor's project passes the role filter but is stopped in `ProjectService.getOwnedProject()` via `findByIdAndInstructorId`, which deliberately returns `404 PROJECT_NOT_FOUND` so project IDs cannot be enumerated across instructors."*

---

## 6. Endpoint-to-Code Cheat Sheet (For Live Postman Demo)

### Phase 1 & 2 Endpoints (Active at Commit #2 `f3cb44c` & Full HEAD)

| HTTP Method & URL | Controller & Method | Service & Method | Repository & SQL Table(s) | Security / Business Rule |
| :--- | :--- | :--- | :--- | :--- |
| **`POST /api/auth/register`** | `AuthController.register()` | `AuthService.register()` | `UserRepository.existsByEmail()`, `.saveAndFlush()` -> `users` | Public (`permitAll`). If `role == INSTRUCTOR`, verifies `inviteCode` (`403 INVALID_INVITE_CODE`). Hashes password with BCrypt; returns `201` + JWT. |
| **`POST /api/auth/login`** | `AuthController.login()` | `AuthService.login()` + `CustomUserDetailsService` | `UserRepository.findByEmail()` -> `users` | Public (`permitAll`). Authenticates via `AuthenticationManager`; returns `200` + JWT (`401 INVALID_CREDENTIALS` on bad email/password). |
| **`GET /api/users/me`** | `UserController.me()` | `UserService.getByEmail()` | `UserRepository.findByEmail()` -> `users` | Authenticated (`anyRequest().authenticated()`). Reads email from JWT `Authentication.getName()`; never accepts a user ID param. |
| **`GET /api/student/ping`** | `RbacProbeController.studentPing()` | *(Direct in controller)* | *(None)* | Requires `ROLE_STUDENT` (`401` if no token, `403` if `INSTRUCTOR`). |
| **`GET /api/instructor/ping`** | `RbacProbeController.instructorPing()` | *(Direct in controller)* | *(None)* | Requires `ROLE_INSTRUCTOR` (`401` if no token, `403` if `STUDENT`). |
| **`GET /api/instructor/projects`** | `ProjectController.list()` | `ProjectService.list()` | `ProjectRepository.findByInstructorIdOrderByCreatedAtDesc()`, `TeamRepository.countByProjectIds()`, `TeamMemberRepository.countByProjectIds()` -> `projects`, `teams`, `team_members` | Requires `ROLE_INSTRUCTOR`. Scoped strictly to projects owned by the logged-in instructor. Uses batch `GROUP BY` count queries to prevent N+1 queries. |
| **`POST /api/instructor/projects`** | `ProjectController.create()` | `ProjectService.create()` | `ProjectRepository.save()` -> `projects` | Requires `ROLE_INSTRUCTOR`. Validates `evalEndDate > evalStartDate` (`400 INVALID_DATE_RANGE`). Returns `201 Created`. |
| **`GET /api/instructor/projects/{projectId}`** | `ProjectController.get()` | `ProjectService.get()` | `ProjectRepository.findByIdAndInstructorId()`, `TeamRepository`, `TeamMemberRepository.findByProjectIdWithStudent()` -> `projects`, `teams`, `team_members`, `users` | Requires `ROLE_INSTRUCTOR` + Ownership (`getOwnedProject` returns `404 PROJECT_NOT_FOUND` if owned by another instructor). |
| **`PUT /api/instructor/projects/{projectId}`** | `ProjectController.update()` | `ProjectService.update()` | `ProjectRepository.findByIdAndInstructorId()` -> `projects` | Requires `ROLE_INSTRUCTOR` + Ownership + valid date window (`400 INVALID_DATE_RANGE`). |
| **`DELETE /api/instructor/projects/{projectId}`** | `ProjectController.delete()` | `ProjectService.delete()` | `ProjectRepository.delete()` -> `projects` (cascades to `teams` & `team_members`) | Requires `ROLE_INSTRUCTOR` + Ownership. Returns `204 No Content`. |
| **`GET /api/instructor/students`** | `ProjectController.listStudents()` | `ProjectService.listStudents()` | `UserRepository.findByRoleOrderByFullNameAsc(STUDENT)` -> `users` | Requires `ROLE_INSTRUCTOR`. Returns student roster for team assignment dropdown. |
| **`POST /api/instructor/projects/{projectId}/teams`** | `TeamController.createTeam()` | `TeamService.createTeam()` | `TeamRepository.existsByProjectIdAndNameIgnoreCase()`, `.saveAndFlush()` -> `teams` | Requires `ROLE_INSTRUCTOR` + Project Ownership. Rejects duplicate team name in project (`409 TEAM_NAME_TAKEN`). |
| **`DELETE /api/instructor/projects/{projectId}/teams/{teamId}`** | `TeamController.deleteTeam()` | `TeamService.deleteTeam()` | `TeamRepository.findByIdAndProjectId()`, `.delete()` -> `teams` | Requires `ROLE_INSTRUCTOR` + Project Ownership. Cascades delete to `team_members` (students become unassigned). |
| **`POST /api/instructor/projects/{projectId}/teams/{teamId}/members`** | `TeamController.addMember()` | `TeamService.addMember()` | `UserRepository.findById()`, `TeamMemberRepository.existsByProjectIdAndStudentId()`, `.saveAndFlush()` -> `team_members` | Requires `ROLE_INSTRUCTOR` + Project Ownership. Target user must be `STUDENT` (`400 NOT_A_STUDENT`) and not already on a team in the project (`409 STUDENT_ALREADY_ASSIGNED`). |
| **`DELETE /api/instructor/projects/{projectId}/teams/{teamId}/members/{studentId}`** | `TeamController.removeMember()` | `TeamService.removeMember()` | `TeamMemberRepository.findByTeamIdAndStudentId()`, `.delete()` -> `team_members` | Requires `ROLE_INSTRUCTOR` + Project Ownership. Returns `204 No Content` (`404 MEMBER_NOT_FOUND` if not on team). |
| **`GET /api/student/projects`** | `StudentProjectController.myProjects()` | `StudentProjectService.listMyProjects()` | `TeamMemberRepository.findByStudentIdWithTeamAndProject()`, `.findByTeamIdsWithStudent()` -> `team_members`, `teams`, `projects`, `users` | Requires `ROLE_STUDENT`. Returns only projects the caller is assigned to (sorted by soonest deadline) and filters the caller out of `teammates`. |

### Phases 3–5 Endpoints (Active on Full `master` HEAD `0ac23ca`)

| HTTP Method & URL | Controller & Method | Service & Method | Repository & SQL Table(s) | Security / Business Rule |
| :--- | :--- | :--- | :--- | :--- |
| **`GET /api/student/projects/{projectId}/criteria`** | `StudentEvaluationController.criteria()` | `EvaluationService.getCriteria()` -> `CriterionService.getOrSeed()` | `CriterionRepository` -> `criteria` | Requires `ROLE_STUDENT` + Team Membership in project (`403 NOT_TEAM_MEMBER`). Seeds 4 default rubric criteria on first read. |
| **`GET /api/student/evaluations/pending?projectId=`** | `StudentEvaluationController.pending()` | `EvaluationService.getPending()` | `EvaluationRepository`, `TeamMemberRepository` -> `evaluations`, `team_members` | Requires `ROLE_STUDENT` + Team Membership. Lists teammates with `NOT_STARTED` or `SUBMITTED` status. |
| **`POST /api/student/evaluations`** | `StudentEvaluationController.create()` | `EvaluationService.create()` | `EvaluationRepository.saveAndFlush()` -> `evaluations`, `evaluation_scores` | Requires `ROLE_STUDENT` + Same Team (`403 NOT_A_TEAMMATE`) + No self-rating (`400 SELF_EVALUATION`) + Window `OPEN` (`422`) + No duplicate (`409`). |
| **`PUT /api/student/evaluations/{evaluationId}`** | `StudentEvaluationController.update()` | `EvaluationService.update()` | `EvaluationRepository.findOwnedWithDetails()` -> `evaluations`, `evaluation_scores` | Requires `ROLE_STUDENT` + Evaluator Owner + Window `OPEN` (`422`) + Optimistic lock `version` match (`409 STALE_VERSION`). |
| **`GET /api/student/projects/{projectId}/results`** | `StudentResultsController.myResults()` | `ResultsService.getStudentSummary()` | `ResultsRepository` -> `evaluations`, `evaluation_scores`, `criteria` | Requires `ROLE_STUDENT` + Team Membership + Window `CLOSED` (`422`). Hides scores/comments if `< 2` responses (`INSUFFICIENT_RESPONSES`); zero rater fields in DTO. |
| **`GET /api/instructor/projects/{projectId}/attribution`** | `InstructorAttributionController.attribution()` | `AttributionService.getAttribution()` | `AttributionRepository.findAllWithDetails()` -> `evaluations`, `users` | Requires `ROLE_INSTRUCTOR` + Project Owner + Window `CLOSED` (`422 ATTRIBUTION_NOT_AVAILABLE`). Reveals rater -> ratee pairs and logs audit event. |
| **`PUT /api/instructor/projects/{projectId}/students/{studentId}/override`** | `InstructorGradeController.setOverride()` | `GradeService.setOverride()` | `GradeOverrideRepository.save()` -> `grade_overrides` | Requires `ROLE_INSTRUCTOR` + Project Owner + Window `CLOSED` (`422`) + `reason >= 10 chars` (`400`). Appends `SET` row to append-only `grade_overrides`. |
| **`POST /api/instructor/projects/{projectId}/students/{studentId}/override/revoke`** | `InstructorGradeController.revokeOverride()` | `GradeService.revokeOverride()` | `GradeOverrideRepository.save()` -> `grade_overrides` | Requires `ROLE_INSTRUCTOR` + Project Owner + Window `CLOSED` + Active override (`409 NO_ACTIVE_OVERRIDE`). Appends `REVOKE` row. |
| **`GET /api/student/projects/{projectId}/grade`** | `StudentGradeController.myGrade()` | `GradeService.getStudentGrade()` | `GradeOverrideRepository`, `ResultsService` -> `grade_overrides` | Requires `ROLE_STUDENT` + Team Membership + Window `CLOSED`. Returns `computedPercent`, `finalPercent`, `adjusted`—never exposes instructor's `reason`. |
| **`GET/PUT /api/users/me/profile` & `PUT /api/users/me/password`** | `ProfileController` | `ProfileService` / `PasswordService` | `UserProfileRepository`, `UserAccountRepository` -> `user_profiles`, `users` | Authenticated (`STUDENT` or `INSTRUCTOR`). Enforces role-specific profile fields (`400 FIELD_NOT_FOR_ROLE`) and requires `currentPassword` when changing email. |
| **`POST /api/auth/password/forgot` & `/reset`** | `PasswordResetController` | `PasswordService` | `PasswordResetTokenRepository` -> `password_reset_tokens` | Public. Stores SHA-256 hash of reset token, enforces 1-req/min rate limit, and prevents email enumeration (`202 Accepted` always). |
