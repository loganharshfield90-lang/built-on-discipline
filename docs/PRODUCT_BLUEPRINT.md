# Built on Discipline — Product Blueprint

## Product direction
A mobile-first fitness coaching platform for an owner, coaches, and trainees. The product must support real accounts, secure role-based access, durable cloud data, and reliable reporting. The existing static HTML prototype is a reference only; do not treat its sample data or localStorage behavior as production functionality.

## Roles and permissions
- **Owner:** platform-wide administration, coach management, trainee oversight, program templates, and reporting.
- **Coach:** manage only assigned trainees, programs, check-ins, and progress reports.
- **Trainee:** view assigned training, log sessions, record conditioning and body-composition entries, and view their own progress.

Enforce permissions on the server/database, not only by hiding interface controls.

## Core product modules
1. **Dashboard:** role-specific overview, today's priorities, recent activity, adherence, and alerts.
2. **Training programs:** weekly schedules, exercise prescriptions, sets/reps/rest, coaching notes, substitutions, and program progression.
3. **Workout logging:** actual performed sets, reps, load, per-hand loads where relevant, completion state, session notes, and timestamps.
4. **Progressive overload:** configurable progression rules that suggest next-session targets from completed logs; never silently overwrite coach prescriptions.
5. **Conditioning:** running distance, duration, pace, effort/zone, preset Monday–Friday sessions, custom sessions, and extra activity entries. Support Saturday long-run entries and weekly mileage totals.
6. **Body composition:** dated Seca scan entries and trend history, including weight, body-fat percentage, fat mass, and lean/muscle measures when available.
7. **Reports:** weekly and date-range summaries derived from persisted records, including completed workouts, running mileage, conditioning sessions, adherence, and progress. Reports must not show hardcoded/sample totals as real data.
8. **People and assignments:** coach-to-trainee assignments, invitations, account status, and trainee history.
9. **Community:** optional team challenges, opt-in leaderboards, and motivational content.

## Experience and design
- Mobile-first, responsive, installable web app.
- Professional, high-contrast visual identity: charcoal/black foundation, warm gold accent, bright readable text.
- Fast workout logging with minimal taps and clear completion feedback.
- Accessible labels, keyboard support, and clear empty/loading/error states.
- Keep shareable program views clean and standard; do not expose internal training labels that are not useful to trainees.

## Data integrity and privacy
- Use authenticated accounts and server-side role checks.
- Store user-owned data in a persistent database with explicit relationships and ownership.
- Keep an audit trail for important program changes and coach edits.
- Validate inputs and use timezone-aware timestamps.
- Provide export and backup strategy before production launch.
- Do not use seeded demo metrics in live dashboards; clearly label any demo environment.

## Suggested implementation sequence
1. Repository and app foundation, environment configuration, linting, tests, and deployment preview.
2. Authentication, profiles, role-based access, and database schema.
3. Trainee/coach assignments and program builder.
4. Workout execution and reliable logging.
5. Conditioning and body-composition tracking.
6. Dashboards, aggregation, and reporting.
7. Community features, notifications, and polish.
8. Security review, backup/restore test, and production release checklist.

## Initial acceptance criteria
- A trainee can sign in on a second device and see the same saved program and logs.
- A coach cannot access trainees outside their assignments.
- An owner can manage coaches and view platform-wide activity.
- Completing a workout creates persisted session and set records.
- Weekly reports calculate from those records and reconcile with the underlying logs.
- Running mileage and conditioning totals include all valid entries in the selected date range without double counting.
- A Seca scan can be entered, edited with an audit trail, and viewed as a trend.
- Demo data is visibly separated from real user data.

## Open architecture decisions
Choose the frontend framework, backend/database/auth provider, hosting, and notification provider before implementing production authentication or storing sensitive trainee data. Keep provider-specific code behind a small service layer to reduce lock-in.
