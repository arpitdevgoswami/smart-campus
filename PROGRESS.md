# Progress Log

**Project:** Smart Campus Management & Intelligent Operations Platform (PS-01)
**Repo:** https://github.com/arpitdevgoswami/smart-campus
**Started:** Dec 18, 2026
**Feature freeze:** Jan 15, 2027
**Final deadline:** Jan 21, 2027

---

## Stack (actual)

- Next.js 16.5.3 (App Router, TypeScript, Turbopack) — installed by create-next-app (newer than planned 14, working fine)
- Tailwind CSS + shadcn/ui
- Prisma 6 + SQLite (dev) — **downgraded from Prisma 8** (v8 changed init command + removed --datasource-provider; v6 is stable and well-documented)
- `jose` v6 for JWT (custom auth, no NextAuth — avoids version surprises)
- `bcryptjs` for password hashing
- `recharts` for charts
- `lucide-react` for icons
- `tsx` for running seed script
- Groq/OpenAI for chatbot — planned Day 23

## Seed data summary (Day 2)

- 8 departments · 41 faculty · 497 students · 40 courses
- 2,249 enrollments · 67,470 attendance records
- 250 fees · 50 assets · 300 tickets · 10 announcements · 10 KPI definitions

Demo accounts:
- admin@campus.edu / Admin@123 (ADMIN)
- faculty@campus.edu / Faculty@123 (FACULTY)
- student@campus.edu / Student@123 (STUDENT)

---

## Day 1 — Dec 18, 2026 ✅ (committed)

- Next.js app created (created with `--src-dir`, TypeScript, Tailwind, App Router)
- shadcn/ui initialized + 13 components installed (button, card, table, input, label, select, badge, dialog, dropdown-menu, toast, tabs, skeleton, separator, avatar)
- Prisma installed → **Prisma 8 caused `--datasource-provider` error → downgraded to Prisma 6**
- `prisma init --datasource-provider sqlite` succeeded; placeholder schema (2 models: User, Department)
- Folder skeleton created (`src/app/(app)/*`, `src/lib`, `src/types`, `src/components/shared`, `prisma/seed`, `docs`)
- **Fixed duplicate `app/` trap**: create-next-app created root `app/`, my mkdir created `src/app/` → moved all files from root `app/` into `src/app/`, deleted root `app/`
- **Fixed tsconfig alias**: `"@/*": ["./*"]` → `["./src/*"]` (was causing "Can't resolve '@/components/ui/button'")
- Cleared `.next` cache after alias fix
- `src/lib/db.ts` — Prisma singleton
- `src/app/page.tsx` — "Smart Campus" landing page
- `src/app/login/page.tsx` + `src/app/(app)/dashboard/page.tsx` — placeholders
- `README.md` + `PROGRESS.md` written
- `.gitignore`: added `.env*`, `prisma/dev.db`, `prisma/dev.db-journal` (fixed `dev.db` being staged repeatedly)
- Deleted leftover `prisma.config.ts` (Prisma 8 artifact)
- Moved `lib/utils.ts` → `src/lib/utils.ts`
- **GitHub repo created + pushed** (branch master → main)
- First commit: "Day 1: Next.js skeleton, Tailwind, shadcn/ui, Prisma 6 + SQLite"

## Day 2 — Dec 20, 2026 ✅ (committed b4ff2f0 includes)

- Installed `bcryptjs`, `tsx`, `@types/bcryptjs`
- **Full 15-table Prisma schema**: User, Department, Student, Faculty, Course, Enrollment, Attendance, Fee, Ticket, Asset, Announcement, KpiDefinition, KpiSnapshot, Alert, AuditLog
- Wiped old `init` migration + dev.db → fresh migration `20261220040433_full_schema`
- Wrote `prisma/seed.ts`:
  - 8 departments, 1 admin, 41 faculty (incl. demo), 497 students (incl. demo)
  - 40 courses, 2,249 enrollments
  - 67,470 attendance records (30 weekdays, 10% students at-risk 45–72%, rest 78–95%)
  - 250 fees (55% paid, 20% partial, 15% pending, 10% overdue)
  - 50 assets, 300 tickets (60% resolved, mixed priority/status, SLA hours per priority)
  - 10 announcements, 10 KPI definitions
- Added npm scripts: `db:seed`, `db:reset`
- Ran seed successfully: **8 depts · 41 faculty · 497 students · 40 courses · 2249 enrollments · 67470 attendance · 250 fees · 300 tickets**
- Commit: "Day 2: full 15-table schema + seed script (497 students, 67k attendance, 300 tickets, 10 KPIs)"

## Day 3 — Dec 20, 2026 ✅ (pushed)

- Installed `jose`
- Added `JWT_SECRET` to `.env` (local only — not committed)
- `src/lib/auth.ts`: `signToken` + `verifyToken` (HS256, 7-day expiry, jose)
  - **TS type error fix**: `JWT_SECRET` typed as `any` to bypass `Uint8Array<ArrayBuffer>` vs `Uint8Array<ArrayBufferLike>` mismatch (TS 5.7+ / jose v6)
- `src/lib/session.ts`: `SESSION_COOKIE = "sc_session"`, `getSession()`
- `src/app/api/auth/login/route.ts`: POST — bcrypt.compare, sign JWT, set httpOnly cookie
- `src/app/api/auth/logout/route.ts`: POST — delete cookie
- `src/middleware.ts`: protects `/dashboard`, `/attendance`, `/tickets`, `/fees`, `/students`, `/alerts`, `/chatbot`; redirects logged-in users away from `/login`
- `src/app/login/page.tsx`: real login form + demo accounts panel
- `src/app/(app)/dashboard/page.tsx`: shows logged-in user
- Tested: admin/faculty/student all log in, wrong password → "Invalid credentials", protected routes redirect to /login, already-logged-in redirects away from /login
- Commit: "Day 3: JWT auth with 3 roles, protected routes, login/logout"

## Day 4 — Dec 21, 2026 ✅ (pushed)

- `src/app/(app)/layout.tsx`: app shell (sidebar + topbar + main), session guard
- `src/components/shared/sidebar.tsx`: role-aware nav, active link highlight, 7 items
  - ADMIN: all 7 · FACULTY: 6 (no Fees) · STUDENT: 4 (Dashboard, Attendance, Tickets, Fees)
- `src/components/shared/topbar.tsx`: user name + email + role badge (color-coded) + Sign out button
- `src/app/(app)/dashboard/page.tsx`: cleaned to work inside shell
- 6 placeholder pages created: attendance, tickets, fees, students, alerts, chatbot
- **Next.js 16.5.3 "Blocking Route" / Instant Navigation error** (`Next.js encountered uncached data during prerendering...` pointing at `jwtVerify`):
  - Applied **Stream fix**: moved `await getSession()` into async `AuthenticatedDashboard` wrapped in `<Suspense fallback={...}>` inside the page
- Tested: shell renders for all 3 roles, sidebar nav works, logout button works, role-based nav filtering works
- Commit: "Day 4: app shell + Suspense fix for Next.js 16 instant navigation"

## Day 5 — Dec 21, 2026 ✅ (pushed)

- `src/app/api/dashboard/overview/route.ts`: computes 6 KPIs + trend + dept chart
  - attendanceRate · atRiskStudents · feeCollectionRate · openCriticalTickets · slaCompliance · healthScore
  - Health score = 0.4×attendance + 0.3×fees + 0.3×SLA
  - Returns attendanceTrend (~30 daily points) + departmentAttendance (8 depts)
- `src/app/(app)/dashboard/page.tsx`: client component
  - 6 KPI cards (value, unit, icon, status badge green/amber/red, skeleton loading)
  - Line chart: attendance trend (recharts)
  - Bar chart: department attendance
  - Thresholds per KPI (higher/lower direction)
- Tested: admin/faculty/student all see live dashboard with realistic values, auth gate returns 401 without session
- Commit: "Day 5: real dashboard with 6 KPI cards + attendance trend + dept chart"

## Day 6 — Dec 21, 2026 ✅ (commit b4ff2f0, pushed)

- `src/app/api/auth/me/route.ts`: returns current session user
- `src/app/api/attendance/summary/route.ts`: campus overview (totalStudents, atRisk, avgRate, totalRecords) + department breakdown + daily trend
- `src/app/api/attendance/students/route.ts`: student list with search / department / atRisk filters (403 for STUDENT role)
- `src/app/api/attendance/me/route.ts`: student self-view (exports `buildDetail` helper reused by detail route)
- `src/app/api/attendance/student/[id]/route.ts`: single student detail (students can only view own)
- `src/app/(app)/attendance/page.tsx`: role-aware
  - STUDENT → "My Attendance" self view (overall, per-course table, recent 40 records)
  - ADMIN/FACULTY → tabs: Overview (4 stat cards, dept table, trend chart) + Students (search, dept filter, at-risk toggle, table with View → links)
- `src/app/(app)/attendance/[studentId]/page.tsx`: student detail (overall rate, eligibility badge, per-course breakdown, recent 40 records)
- Tested: all 4 role paths work, RBAC returns 403 for students hitting `/api/attendance/students`
- Commit: **b4ff2f0** "Day 6: attendance module — overview, student list, at-risk filter, student detail, RBAC"

---

## Calendar status — Dec 21, 2026

| Planned day | Planned date | Actual | Status |
|---|---|---|---|
| Day 1–2 | Dec 18–19 | Dec 18–20 | ✅ |
| Day 3 | Dec 20 | Dec 20 | ✅ |
| Day 4 | Dec 21 | Dec 21 | ✅ |
| Day 5 | Dec 22 | Dec 21 | ✅ early |
| Day 6 | Dec 23–25 | Dec 21 | ✅ 2–3 days early |

**Ahead of plan by ~2–3 days. ~6 days buffer before Jan 15 freeze.**

---

## Next — Day 7 (resume here)

- [ ] `POST /api/attendance/mark` — faculty marks a course's attendance for a date (array of {studentId, status})
- [ ] Mark UI: pick course + date → list enrolled students → mark PRESENT/ABSENT/LATE → save
- [ ] RBAC: FACULTY + ADMIN only; faculty sees only own courses
- [ ] Course-level attendance summary (per-course rate) added to Overview tab
- [ ] Commit: "Day 7: faculty attendance marking + course-level view"

## Remaining roadmap

- Day 7–8: attendance marking (write path)
- Day 9–10: tickets module (create, assign, status flow, SLA)
- Day 11–12: fees module
- Day 13–14: students module + drill-downs
- Day 15–16: dashboard v2 (role-aware views) + feature freeze prep
- Day 17–19: **KPI Engine** (hardest)
- Day 20–22: **Alert Engine** (second hardest — explainable alerts)
- Day 23–25: **AI Chatbot** (8–10 questions, RBAC-scoped: ADMIN/FACULTY only)
- Day 26–27: Wow features (Campus Health Score gauge, live threshold-breach demo)
- Day 28–29: UI polish
- Day 30: **FEATURE FREEZE — Jan 15, 2027**
- Day 31–35: demo video, slides, rehearsals, buffer
- **Final deadline: Jan 21, 2027**

---

## Known issues / notes for future self

- Next.js 16.5.3 (not 14/15 as planned) — request-time data in pages/layouts needs `<Suspense>` or `export const instant = false`
- Prisma 6 (not 8) — keep on v6, don't upgrade mid-project
- `.env` is local-only (contains `DATABASE_URL` + `JWT_SECRET`); not committed
- `prisma/dev.db` is local-only; `.gitignore` protects it
- Seed is idempotent — `npm run db:seed` clears all data first, safe to re-run
- `npm run db:reset` = migrate reset + seed
- TS 5.7+ / jose v6: `JWT_SECRET` typed `any` in `src/lib/auth.ts`
- SLA compliance currently ~20–30% (seed generates random resolution times) → expected red KPI; may tweak seed on Day 8 or use as alert-trigger story
## Day 7 � Dec 23, 2026 ? (pushed)
- Fixed seed.ts demoFaculty variable + assigned 2 CSE courses to faculty@campus.edu
- Created /api/attendance/courses, /api/attendance/course/[courseId]/roster, /api/attendance/mark
- Patched /api/attendance/summary to include courses list
- Replaced /attendance page: added Courses tab + Mark Attendance tab (P/L/A buttons, save, roster)
- Faculty mark attendance works; admin can mark any course; student view unchanged
- Note: PowerShell treats [courseId] as wildcard � use -LiteralPath for Test-Path
- Commit: Day 7 faculty attendance marking + course-level summary + RBAC

## Day 8 � Dec 24, 2026 (in progress)
- Tickets module: list, filters, create, detail, status flow, SLA, assignment

## Day 8 � Dec 24, 2026 ? (pushed)
- Tickets module: /api/tickets (GET/POST), /api/tickets/[id] (GET/PATCH), /api/tickets/stats
- /tickets page: 4 stat cards, 300-ticket table, search + status/priority/category filters, New Ticket dialog
- /tickets/[id] page: detail, SLA banner, assign dropdown, status flow buttons
- Fixed Base UI DialogTrigger nested button hydration error (removed DialogTrigger, controlled Dialog)
- Commit: Day 8: tickets module � list, filters, create, detail, status flow, assignment, SLA

## Day 9 � Dec 24, 2026 ? (pushed)
- Fees module: /api/fees (GET), /api/fees/stats, /api/fees/[id] (GET/PATCH), /api/fees/me
- /fees page: role-aware � Admin (4 stats + dept collection table + 250-record table + filters), Student (My Fees self-view)
- /fees/[id] page: summary card, progress bar, Record Payment form, overdue/default-risk banners
- Commit: Day 9: fees module � list, filters, department collection, payment recording, student self-view

## Day 10 � TOMORROW
- Students module: /api/students (list + filters), /api/students/[id] (360 profile)
- /students page + /students/[id] page
- Wire dashboard KPIs to drill-down into student list / detail
- Commit: Day 10: students module + 360 profile + drill-downs

## Day 10 � Dec 25, 2026 ? (pushed)
- /api/students (list, search, dept/semester/status/atRisk filters; faculty scoped to own dept)
- /api/students/[id] (360 profile: attendance, fees, tickets, enrollments, flags)
- /students page + /students/[id] 360 profile with 4 tabs
- Dashboard KPI cards now Link-wrapped and clickable -> /attendance, /students?atRisk=1, /fees, /tickets
- Commit: Day 10 students module + 360 profile + faculty dept-scope + dashboard KPI drill-downs

## Day 11 � TOMORROW (Dec 26)
- Dashboard v2: role-aware views
- Announcements module (API + page)

## Calibration � Dec 25
- Ahead of plan by ~3-5 days
- 21 days to feature freeze (Jan 15), 27 days to deadline (Jan 21)
- Hardest blocks ahead: KPI Engine (Dec 28-30), Alert Engine (Dec 31-Jan 3), Chatbot (Jan 4-7)
