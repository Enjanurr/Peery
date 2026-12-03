# Peery Frontend — Figma Redesign Handoff Guide

This document defines the boundary between **protected business/security logic** and **safe-to-restyle presentation layers** inside `Peery/frontend` so a Figma redesign can transform the visual system without risking regressions.

---

## 1. Protected Layers (DO NOT Break or Rewrite Logic)

Do **not** alter API contracts, token handling, optimistic-lock `version` forwarding, anonymity filters, or validation rules in these files during a visual redesign:

- **API Clients (`src/api/*`):**
  - `axiosClient.ts` — attaches `Authorization: Bearer <token>` and handles `401` forced logout (skipping `/auth/*`).
  - `authApi.ts`, `projectApi.ts`, `evaluationApi.ts`, `resultsApi.ts`, `gradeApi.ts`, `profileApi.ts` — typed 1:1 contracts with the Spring Boot backend.
- **Auth & Routing (`src/context/AuthContext.tsx`, `src/components/ProtectedRoute.tsx`, `src/App.tsx`):**
  - Preserves stored JWTs on transient 5xx/offline outages (`SessionRecoveryView` retry flow) and clears tokens only on `401`.
  - `AuthContext.refreshUser()` syncs profile name edits in place without hard page reloads.
  - `ProtectedRoute` enforces `STUDENT` vs `INSTRUCTOR` route isolation and passes `location` state for deep-link redirects.
- **Headless Domain Hooks (`src/hooks/*`):**
  - `useAsyncData.ts` — supports `enabled` gating (prevents `/NaN` fetches) and resets stale data when route `deps` change.
  - `useEvaluationForm.ts` — enforces complete rubric ratings, `COMMENT_MAX = 1000`, read-only `CLOSED` locking, and evaluation error mapping.
  - `useEvaluateTeammate.ts` — manages teammate lookup, create vs. update branching, and **optimistic-lock `version` forwarding**.
  - `useProjectDetail.ts` — orchestrates project edit/delete, team CRUD, and student roster assignment.
  - `useGradebook.ts` — orchestrates append-only grade overrides, revocations, and `historyVersion` refresh.
  - `useProfileForm.ts` — enforces role-scoped fields, email-change password confirmation, immediate `TOKEN_KEY` clearing, and reauth lockout timer cleanup.
  - `useChangePasswordForm.ts` — enforces current-password checks and 8–72 byte UTF-8 password limits.
  - `useAuth.ts` — safe context accessor.
- **Types & Domain Utilities (`src/types/*`, `src/utils/*`):**
  - `params.ts` (`parsePositiveIntParam`), `errors.ts`, `evaluationErrors.ts`, `gradeErrors.ts`, `profileErrors.ts` (`passwordProblem`), `resultsErrors.ts`, `scores.ts`, `grades.ts`, `dates.ts`, `countdown.ts`, `roles.ts`.

---

## 2. Safe Styling & Presentation Surface (Redesign Here)

- **Design Tokens (`src/index.css`):**
  - Update the Tailwind v4 `@theme` block (`--color-surface-*`, `--color-border-*`, `--color-text-*`, `--color-brand*`, `--color-status-*`, `--radius-*`) first to propagate palette, typography, and radii globally.
- **Shared Primitives (`src/components/*` & `src/layouts/*`):**
  - `DashboardLayout.tsx`, `AuthLayout.tsx`, `Button.tsx`, `Card.tsx`, `FormField.tsx`, `TextareaField.tsx`, `SelectField.tsx`, `ConfirmDialog.tsx`, `ErrorAlert.tsx`, `ErrorBoundary.tsx`, `StatusBadge.tsx`, `DeadlineBanner.tsx`, `ProjectCard.tsx`, `TeammateCard.tsx`, `RatingInput.tsx`, `ScoreBar.tsx`, `CriterionBreakdown.tsx`, `CommentList.tsx`, `TeamPanel.tsx`, `OverrideDialog.tsx`, `OverrideHistoryPanel.tsx`.
  - Keep `RbacProbe.tsx` gated behind `import.meta.env.DEV` in dashboards.
- **Pages (`src/pages/**`):**
  - Pages consume the headless hooks above—restyle their layout, grids, cards, spacing, and typography freely while keeping every hook callback, `error` / `loading` / empty state, and `role="alert"` / `role="status"` intact.

---

## 3. Non-Negotiable Product & Security Invariants

1. **Strict Student Anonymity:** Never add evaluator names, IDs, or comment timestamps to student results (`StudentResultsPage`, `CommentList`) and never expose instructor override reasons in student views (`StudentGrade`).
2. **Deadline Enforcement:** Keep `EvaluationForm` read-only whenever `evalWindow.state !== 'OPEN'`, and disable override actions in `InstructorGradebookPage` until `evaluationState === 'CLOSED'`.
3. **Mandatory Audit Reason:** Keep `OverrideDialog` enforcing 10–1000 Unicode code points (`[...trimmedReason].length`) on both `set` and `revoke`.
4. **Accessible & Mobile-Safe (`375px`+):** Preserve `role="dialog"` + Escape handling on `ConfirmDialog` / `OverrideDialog`, `role="radiogroup"` on `RatingInput`, `role="alert"` on errors, and responsive wrapping/truncation across headers, action bars, and tables.
5. **Charting Note (React 19.3.1):** `recharts` is intentionally not installed yet—verify React 19 peer compatibility before adding charting libraries during the Figma implementation pass.
