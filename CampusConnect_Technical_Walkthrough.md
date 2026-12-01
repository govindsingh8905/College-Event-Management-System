# CampusConnect — Full-Stack Technical Walkthrough & Viva Preparation Guide

> **Purpose:** This document is a codebase-verified technical manual explaining how **CampusConnect** is engineered internally across every tier (`client-side/`, `server-side/`, and MongoDB/Razorpay). Every file name, route path, schema field, middleware signature, controller function, limitation, and verification count in this walkthrough reflects the actual source code in this repository.

---

## Table of Contents

- [CHAPTER 1: PROJECT OVERVIEW AND ARCHITECTURE](#chapter-1-project-overview-and-architecture)
- [CHAPTER 2: COMPLETE PROJECT STRUCTURE EXPLANATION](#chapter-2-complete-project-structure-explanation)
- [CHAPTER 3: FRONTEND ARCHITECTURE](#chapter-3-frontend-architecture)
- [CHAPTER 4: BACKEND ARCHITECTURE](#chapter-4-backend-architecture)
- [CHAPTER 5: COMPLETE MIDDLEWARE EXPLANATION](#chapter-5-complete-middleware-explanation)
- [CHAPTER 6: COMPLETE CONTROLLER EXPLANATION](#chapter-6-complete-controller-explanation)
- [CHAPTER 7: COMPLETE API AND ROUTE FLOW](#chapter-7-complete-api-and-route-flow)
- [CHAPTER 8: AUTHENTICATION — DEEP TECHNICAL EXPLANATION](#chapter-8-authentication--deep-technical-explanation)
- [CHAPTER 9: ROLE-BASED ACCESS CONTROL](#chapter-9-role-based-access-control)
- [CHAPTER 10: DATABASE AND MONGOOSE](#chapter-10-database-and-mongoose)
- [CHAPTER 11: EVENT MANAGEMENT FLOW](#chapter-11-event-management-flow)
- [CHAPTER 12: REGISTRATION SYSTEM](#chapter-12-registration-system)
- [CHAPTER 13: RAZORPAY PAYMENT INTEGRATION](#chapter-13-razorpay-payment-integration)
- [CHAPTER 14: NOTIFICATION SYSTEM](#chapter-14-notification-system)
- [CHAPTER 15: ADMIN CONTROL CENTER](#chapter-15-admin-control-center)
- [CHAPTER 16: SECURITY IMPLEMENTATION](#chapter-16-security-implementation)
- [CHAPTER 17: ENVIRONMENT VARIABLES AND CONFIGURATION](#chapter-17-environment-variables-and-configuration)
- [CHAPTER 18: TESTING AND DEBUGGING](#chapter-18-testing-and-debugging)
- [CHAPTER 19: COMPLETE END-TO-END REQUEST FLOW EXAMPLES](#chapter-19-complete-end-to-end-request-flow-examples)
- [CHAPTER 20: VIVA AND FACULTY QUESTION PREPARATION](#chapter-20-viva-and-faculty-question-preparation)
- [CHAPTER 21: CODE EXPLANATION AND IMPORTANT IMPLEMENTATION DECISIONS](#chapter-21-code-explanation-and-important-implementation-decisions)

---

## CHAPTER 1: PROJECT OVERVIEW AND ARCHITECTURE

### 1.1 What CampusConnect Is and What Problem It Solves

**CampusConnect** is a centralized, role-based college event management platform built on the **MERN stack with Vite and Tailwind CSS** (`client-side/` + `server-side/`). It replaces fragmented campus workflows—disjointed messaging announcements, registration forms, spreadsheets, and unverified payment screenshots—with a unified system serving **Public Visitors**, **Students**, **Organizers**, and **Administrators**.

Core problems solved by the actual codebase:
1. **Fragmented Event Discovery:** Public and student views (`ExploreEventsPage`, `GET /api/events`) show only administrator-approved (`published`) events with server-side search, category, date horizon, fee type, sorting, and pagination.
2. **Unvetted / Conflicting Submissions:** Organizer-created events (`POST /api/events`) default to `pending` status so an administrator must inspect and approve (`PUT /api/admin/events/:id/approve`) or reject with feedback (`PUT /api/admin/events/:id/reject`) before students can register.
3. **Seat Overbooking & Duplicate Registrations:** Free (`registerFree`) and paid (`verifyPayment`) registration paths enforce capacity atomically via `Event.findOneAndUpdate(..., { $expr: { $lt: ['$registeredCount', '$capacity'] } }, { $inc: { registeredCount: 1 } })` and database-level uniqueness (`{ student: 1, event: 1 }` on `Registration`).
4. **Unverified Fee Payments:** Paid events create server-side Razorpay orders (`createOrder`) and verify Razorpay's callback signature using HMAC-SHA256 (`crypto.timingSafeEqual`) in `verifyPayment` before creating any `Registration` record or occupying a seat.
5. **Manual Attendance & Delayed Updates:** Organizers view confirmed participants (`GET /api/events/:id/participants`), toggle `present`/`absent` (`PUT /api/registrations/:id/attendance`), and automatically trigger bulk in-app notifications when published events are updated or cancelled.
6. **Lack of Administrative Governance:** Admins gain a consolidated dashboard (`GET /api/admin/dashboard`), organizer provisioning (`POST /api/admin/organizers`), user activation/deactivation (`PUT /api/admin/users/:id/status`), transaction ledger auditing (`GET /api/admin/payments`), CSV ledger export (`PaymentRecordsPage`), and aggregation reports (`GET /api/admin/reports`).

### 1.2 Overall Application Architecture Across Tiers

1. **Frontend Architecture (`client-side/`):**
   - A Single Page Application (SPA) built with **React 19** (`19.3.1`) and bundled by **Vite 8** (`8.4.0`), styled using **Tailwind CSS 3** (`3.4.19`) tokens derived from `design-reference/.../DESIGN.md` ("Academic Kinetic").
   - Routing (`App.jsx`) uses `React.lazy()` and `Suspense` across three layout zones (`PublicLayout`, `AuthShell` inside `GuestOnlyRoute`, and `DashboardLayout` inside `ProtectedRoute`).
   - Session state lives in `AuthContext.jsx` (persisting `campusconnect_token` and `campusconnect_user` in `localStorage`) and alerts live in `NotificationContext.jsx`.
   - All network communication goes through modular service files (`client-side/src/services/*.js`) backed by a single Axios instance (`api.js`). On Vercel production hosting, `client-side/vercel.json` rewrites every URL (`/(.*)`) to `/index.html` so direct browser refreshes on routes like `/student/dashboard` load the React bundle instead of 404ing.

2. **Backend Architecture (`server-side/`):**
   - A modular **Node.js ESM (`"type": "module"`) + Express 4 (`4.21.2`)** JSON REST API.
   - `server.js` loads `.env` (`dotenv/config`), validates and connects to MongoDB (`connectDB()`), ensures an idempotent Root Admin exists (`seedAdmin()`), and binds the Express app (`app.js`) to `PORT || 5000`.
   - `app.js` establishes an ordered request pipeline: `helmet()` -> `cors()` (allowlisting `CLIENT_URL`) -> body parsers (`express.json({ limit: '2mb' })`, `express.urlencoded`) -> `morgan('dev')` (outside `test` mode) -> `/api/health` -> six domain route modules (`/api/auth`, `/api/events`, `/api/registrations`, `/api/payments`, `/api/notifications`, `/api/admin`) -> `notFound` -> `errorHandler`.

3. **Database Architecture (MongoDB + Mongoose `8.9.5`):**
   - Five normalized collections with `ObjectId` references (`ref`), validation rules, `toJSON` transforms, and query/uniqueness indexes:
     - `users` (`User`)
     - `events` (`Event`)
     - `registrations` (`Registration`)
     - `payments` (`Payment`)
     - `notifications` (`Notification`)

### 1.3 Role of Every Core Technology in This Codebase

- **React (`19.3.1`):** Builds declarative, stateful views across 20 pages and 16 reusable components (`EventCard`, `RegistrationModal`, `MetricCard`, `Modal`, `ConfirmDialog`, etc.), using hooks (`useState`, `useEffect`, `useCallback`, `useMemo`, `useContext`) and `React.lazy` route code splitting.
- **Express (`4.21.2`):** Routes HTTP verbs/paths to domain controllers via modular `express.Router()` instances while composing cross-cutting security (`helmet`, `cors`), rate limiting (`authLimiter`), authentication (`protect`/`optionalAuth`), authorization (`authorize`), and centralized error handling (`errorHandler`).
- **MongoDB:** Stores flexible JSON/BSON documents across five collections and executes fast server-side aggregation pipelines (`$match`, `$group`, `$lookup`, `$unwind`, `$expr` capacity guard) for dashboards, attendance summaries, and reports.
- **Mongoose (`8.9.5`):** Enforces schemas, field types, enums (`USER_ROLES`, `EVENT_CATEGORIES`, `EVENT_STATUSES`, `NOTIFICATION_TYPES`), regex validations, `pre('save')` password hashing hooks, instance methods (`comparePassword`), compound unique indexes (`{ student: 1, event: 1 }`), `.populate()` joins, and `toJSON` response sanitization.
- **Axios (`1.21.1`):** Centralizes HTTP calls in `client-side/src/services/api.js` with `baseURL`, 15s timeout, outbound Bearer token injection via request interceptor, and global `401` session clearing + error message normalization via response interceptor.
- **JWT (`jsonwebtoken` `9.0.2`):** Provides stateless authentication tokens signed in `server-side/utils/token.js` containing `{ id: String(userId), role }` with configurable expiry (`JWT_EXPIRES_IN || '7d'`).
- **Middleware:** Executes reusable pipeline logic before or after controllers—verifying JWTs (`protect`), attaching optional identity (`optionalAuth`), checking user roles (`authorize`), throttling auth abuse (`authLimiter`), hardening headers (`helmet`), enforcing allowed origins (`cors`), and converting thrown/Mongoose/JWT errors into consistent JSON responses (`notFound`, `errorHandler`).

### 1.4 Actual Request Flow Diagram & Step-by-Step Explanation

```mermaid
sequenceDiagram
    autonumber
    participant UI as React Page / Component
    participant Svc as Service (e.g. eventService)
    participant Axios as Axios api.js Interceptors
    participant Express as Express Pipeline (app.js)
    participant Route as Domain Router
    participant MW as auth / role Middleware
    participant Ctrl as Domain Controller
    participant DB as MongoDB via Mongoose

    UI->>Svc: Trigger action (e.g. createEvent payload)
    Svc->>Axios: api.post('/events', payload)
    Axios->>Axios: Request interceptor reads localStorage token & sets Authorization Bearer header
    Axios->>Express: HTTPS POST /api/events + JSON body
    Express->>Express: helmet() -> cors(CLIENT_URL) -> express.json(2mb) -> morgan
    Express->>Route: Match /api/events -> eventRoutes
    Route->>MW: Run protect(req, res, next)
    MW->>DB: User.findById(decoded.id).select('-password')
    DB-->>MW: Active User doc (status === 'active')
    MW->>MW: Attach req.user -> next()
    MW->>MW: Run authorize('organizer', 'admin')
    MW->>Ctrl: Role permitted -> invoke createEvent(req, res, next)
    Ctrl->>DB: Validate payload -> Event.create({ ..., status: pending|published })
    DB-->>Ctrl: Created Event document
    Ctrl-->>Express: res.status(201).json({ success: true, event })
    Express-->>Axios: HTTP 201 JSON response
    Axios-->>Svc: response.data
    Svc-->>UI: Resolve promise & update UI state
```

**Step-by-step explanation:**
1. A React component (for instance `CreateEventPage` or `RegistrationModal`) calls a dedicated service method instead of calling Axios directly.
2. The Axios request interceptor reads `localStorage.getItem('campusconnect_token')` (`STORAGE_KEYS.TOKEN`) and attaches `Authorization: Bearer <token>` if present.
3. In Express (`app.js`), the request first passes global middleware: `helmet()` adds security headers, `cors()` verifies the `Origin` header against `CLIENT_URL`, and `express.json({ limit: '2mb' })` parses the JSON payload.
4. `app.use('/api/events', eventRoutes)` delegates to `eventRoutes.js`, which runs `protect` (decoding JWT and confirming the user exists and has `status === 'active'`) and `authorize('organizer', 'admin')`.
5. The controller (`createEvent`) validates business rules, persists through Mongoose (`Event.create`), and sends HTTP 201 JSON. On any error, either the controller returns a structured 4xx JSON error or calls `next(err)` to invoke `errorHandler`.
6. Back in the browser, `api.js`'s response interceptor either returns the response or catches errors: on non-login `401`, it wipes `localStorage` and fires `campusconnect:unauthorized` so `AuthContext` clears user state immediately.

---

## CHAPTER 2: COMPLETE PROJECT STRUCTURE EXPLANATION

Below is a file-by-file breakdown of **every actual file** in `server-side/` and `client-side/` (plus root config/reference files). Excluded runtime directories are `node_modules/`, `client-side/dist/`, and local `.env` files.

### 2.1 Root Workspace Files

| File | Responsibility & Purpose |
| :--- | :--- |
| `PRD.md` | Original Product Requirements Document defining CampusConnect user roles, functional modules, workflows, and planned REST endpoints. |
| `implementation-plan.md` | Multi-phase engineering architecture and verification blueprint used to structure backend phases and frontend screens. |
| `frontend-audit.md` | Audit snapshot documenting client layout/route verification (note: the later production codebase removed demo login prefill buttons and offline registration simulation that existed during early UI previewing). |
| `design-reference/stitch_campusconnect_event_management_system/academic_kinetic/DESIGN.md` | Google Stitch design specification defining the Academic Kinetic color palette, Plus Jakarta Sans / Inter typography, spacing, and shadows mirrored in `tailwind.config.js`. |
| `.gitignore` | Prevents tracking `node_modules/`, `.env`, `.env.*`, `*.local` (exception `!.env.example`), `dist/`, logs, coverage, and `.DS_Store`. |
| `README.md` | GitHub repository documentation (pushed to `main`). |
| `CampusConnect_Technical_Walkthrough.md` | This comprehensive internal architecture and viva guide. |

### 2.2 Backend Structure (`server-side/`)

#### Entry & Configuration
1. **`server-side/package.json`**
   - *Responsibility:* Declares ESM (`"type": "module"`), scripts (`start`, `dev`, `seed:admin`, `test`), 10 runtime dependencies (`bcryptjs`, `cors`, `dotenv`, `express`, `express-rate-limit`, `helmet`, `jsonwebtoken`, `mongoose`, `morgan`, `razorpay`), and `nodemon` dev dependency.
2. **`server-side/server.js`**
   - *Responsibility:* Production/development process entry point.
   - *Imports:* `dotenv/config`, `./app.js`, `./config/db.js`, `./seeds/adminSeed.js`.
   - *Flow:* Awaits `connectDB()`, runs idempotent `seedAdmin()`, and binds `app.listen(process.env.PORT || 5000)`. Terminates (`process.exit(1)`) if database boot or seeding throws. Why separate from `app.js`? So tests can import `app` without auto-connecting to live MongoDB.
3. **`server-side/app.js`**
   - *Responsibility:* Builds and exports the configured Express application without opening a network socket.
   - *Imports:* `cors`, `express`, `helmet`, `morgan`, `notFound`, `errorHandler`, and all 6 route modules (`authRoutes`, `eventRoutes`, `registrationRoutes`, `paymentRoutes`, `notificationRoutes`, `adminRoutes`).
   - *Flow:* Applies global security/parsing middleware, exposes `GET /api/health`, mounts all `/api/*` routers, and finishes with `notFound` + `errorHandler`.
4. **`server-side/config/db.js`**
   - *Responsibility:* Establishes and validates MongoDB connectivity (`connectDB()`).
   - *Imports:* `mongoose`.
   - *Functionality:* Rejects unset `MONGO_URI` or unedited placeholder strings (`<username>`, `<cluster>`), binds connection listeners (`connected`, `error`, `disconnected`) once via `listenersBound`, and sets `serverSelectionTimeoutMS: 8000`.
5. **`server-side/config/razorpay.js`**
   - *Responsibility:* Lazy singleton factory (`getRazorpayClient()`) returning a configured `Razorpay` SDK instance.
   - *Imports:* `razorpay`.
   - *Communicates with:* `paymentController.js` (`createOrder`). Fails loudly if `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` are missing/placeholders.
6. **`server-side/utils/token.js`**
   - *Responsibility:* Signs and verifies authentication JWTs (`generateToken(userId, role)`, `verifyToken(token)`).
   - *Imports:* `jsonwebtoken`.
   - *Communicates with:* `authController.js`, `authMiddleware.js`, and tests. Enforces `JWT_SECRET` presence via `getJwtSecret()`.
7. **`server-side/seeds/adminSeed.js`**
   - *Responsibility:* Provisions the Root Admin user (`seedAdmin()`) idempotently from `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME`.
   - *Imports:* `dotenv/config`, `node:path`, `node:url`, `mongoose`, `../config/db.js`, `../models/User.js`.
   - *Flow:* Runs automatically during `server.js` boot and also supports standalone execution (`npm run seed:admin`) checked via `path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)`.
8. **`server-side/services/notificationService.js`**
   - *Responsibility:* Encapsulates single and bulk in-app notification persistence (`createNotification`, `createBulkNotifications`).
   - *Imports:* `../models/Notification.js`.
   - *Communicates with:* `eventController.js`, `registrationController.js`, `paymentController.js`, and `adminController.js`. Uses `Notification.insertMany(docs, { ordered: false })` and `new Set(...)` deduplication for bulk fan-outs.

#### Middleware (`server-side/middleware/`)
9. **`authMiddleware.js`** — Exports `protect` (mandatory Bearer JWT verification + active user lookup) and `optionalAuth` (best-effort user attachment for public endpoints like `GET /api/events` and `GET /api/events/:id`). Imports `User`, `verifyToken`.
10. **`roleMiddleware.js`** — Exports `authorize(...allowedRoles)` returning an Express handler verifying `req.user` (401) and `allowedRoles.includes(req.user.role)` (403). Zero external imports.
11. **`rateLimiter.js`** — Exports `authLimiter` using `express-rate-limit` (15-min window, max 30 requests per IP, skipped when `NODE_ENV === 'test'`). Applied in `authRoutes.js`.
12. **`errorMiddleware.js`** — Exports `notFound` (generates 404 Error) and `errorHandler` (normalizes `CastError`, duplicate key `11000`, `ValidationError`, and JWT errors into uniform JSON; hides stack traces outside `development`).

#### Mongoose Models (`server-side/models/`)
13. **`User.js`** — Exports `User` plus constants `USER_ROLES` and `USER_STATUSES`. Imports `bcryptjs`, `mongoose`. Hashes passwords on save, exposes `comparePassword`, and strips `password`/`__v` in `toJSON`.
14. **`Event.js`** — Exports `Event`, `EVENT_CATEGORIES`, `EVENT_STATUSES`. References `User` (`organizer`), defaults `status` to `'pending'`, enforces capacity/fee constraints, and defines text + `{ status: 1, date: 1 }` indexes.
15. **`Registration.js`** — Bridges `User` (`student`), `Event` (`event`), and optional `Payment` (`payment`); tracks `registrationStatus`, `paymentStatus`, `attendanceStatus`, `attendedAt`; enforces unique compound index `{ student: 1, event: 1 }`.
16. **`Payment.js`** — Stores Razorpay order/payment metadata (`razorpayOrderId` unique, `razorpayPaymentId`, `razorpaySignature`, `amount`, `currency`, `status`, `failureReason`), referencing `User`, `Event`, and `Registration`.
17. **`Notification.js`** — Exports `Notification` and `NOTIFICATION_TYPES` (7 types). Stores per-user alerts (`read` default `false`, `relatedEvent`) indexed by `{ user: 1, read: 1, createdAt: -1 }`.

#### Routes & Controllers (`server-side/routes/` & `server-side/controllers/`)
- `authRoutes.js` <-> `authController.js`: Public `/register`, `/login`, `/institutional-login` (rate-limited) + protected `/me` (`GET`/`PUT`), `/logout`.
- `eventRoutes.js` <-> `eventController.js` & `registrationController.js` (`getEventParticipants`): Public/optional-auth discovery + organizer/admin CRUD & cancellation.
- `registrationRoutes.js` <-> `registrationController.js`: Student free registration (`/` and `/free` alias), `/my-events`, organizer/admin attendance (`/:id/attendance`).
- `paymentRoutes.js` <-> `paymentController.js`: Student Razorpay `/create-order`, `/verify`, `/my-payments`.
- `notificationRoutes.js` <-> `notificationController.js`: Protected `/`, `/read-all`, `/:id/read`.
- `adminRoutes.js` <-> `adminController.js`: Router-wide `router.use(protect, authorize('admin'))` guarding dashboard, event list/approve/reject, students/organizers directory, organizer creation, user status toggle, payments ledger, and platform reports.

#### Tests (`server-side/tests/`)
- `authAndModels.test.js`, `events.test.js`, `registrationsPaymentsNotifications.test.js`, `admin.test.js`: Automated suites using Node's `node:test` and `node:assert/strict` with `mock.method` stubs on Mongoose models and live ephemeral `http.createServer(app)` HTTP tests.

---

### 2.3 Frontend Structure (`client-side/`)

#### Build, Hosting & Entry Files
1. **`client-side/package.json`** — Configures React 19.3.1, React Router DOM 7.18.7, Axios 1.21.1, Lucide React 1.82.0, Vite 8.4.0, Tailwind 3.4.19, Oxlint 1.94.0, and scripts (`dev`, `build`, `lint`, `preview`).
2. **`client-side/index.html`** — Loads Google Fonts (`Inter`, `Plus Jakarta Sans`, `Material Symbols Outlined`), sets `<div id="root">`, and loads `/src/main.jsx`.
3. **`client-side/vite.config.js`**, **`postcss.config.js`**, **`.oxlintrc.json`**, **`tailwind.config.js`** — Vite React plugin setup, Tailwind/Autoprefixer, Oxlint React Hooks rules, and Academic Kinetic design tokens.
4. **`client-side/vercel.json`** — Rewrites `/(.*)` to `/index.html` on Vercel deployments so SPA routes survive browser refreshes.
5. **`client-side/src/main.jsx`** — Mounts React `StrictMode` wrapping `AuthProvider` -> `NotificationProvider` -> `<App />`.
6. **`client-side/src/App.jsx`** — Declares `BrowserRouter`, lazy-imports all 20 pages, wraps routes in `PageSuspense`, and composes layout/guard routes (`PublicLayout`, `GuestOnlyRoute`, `ProtectedRoute` + `DashboardLayout`).
7. **`client-side/src/index.css`** — Imports Tailwind layers and configures surface background, typography defaults, `.tabular-nums`, and `.no-scrollbar`.

#### Contexts & Hooks (`client-side/src/context/`)
- `authContextInstance.js` & `notificationContextInstance.js`: Isolated `createContext(null)` instances (separated cleanly so `oxlint`'s `react/only-export-components` passes without warnings!).
- `AuthContext.jsx` & `useAuth.js`: Hydrates session from `localStorage`, validates session via `GET /api/auth/me` on mount, listens for `campusconnect:unauthorized`, exposes `register`, `login`, `institutionalLogin`, `logout`, `updateUser`.
- `NotificationContext.jsx` & `useNotifications.js`: Loads user notifications when `isAuthenticated` is true, computes `unreadCount` via `useMemo`, and provides optimistic `markAsRead`, `markAllAsRead`, and `refreshNotifications`.

#### API Service Layer (`client-side/src/services/`)
- `api.js`: Pre-configured Axios client injecting Bearer tokens and dispatching `campusconnect:unauthorized` on `401` (except auth login/register/institutional-login calls).
- `authService.js`, `eventService.js`, `registrationService.js`, `paymentService.js`, `notificationService.js`: Typed/documented REST wrappers over `/auth`, `/events`, `/registrations`, `/payments`, and `/notifications`. `eventService.getEvents` strips empty/`'all'` params automatically.
- `adminService.js`: Wraps `/admin/*` endpoints and falls back to in-memory preview datasets (`mockPendingProposals`, `mockStudentsList`, `mockOrganizersList`, `mockPaymentLedger`) **only on network errors** (calls `rethrowIfServerResponded(err)` when `err?.status || err?.response` exists).

#### Utilities & Offline Data (`client-side/src/utils/`, `src/data/`)
- `constants.js`: Shared `STORAGE_KEYS`, `USER_ROLES`, `EVENT_CATEGORIES`, `EVENT_STATUS`, `PAYMENT_STATUS`, `ATTENDANCE_STATUS`, `ROUTES`, and `getDashboardPathByRole(role)`.
- `protectedRoute.jsx`: `ProtectedRoute` (enforces authentication + `allowedRoles`) and `GuestOnlyRoute` (redirects signed-in users away from `/login`, `/signup`, `/portal-login`).
- `validators.js`: Client-side regex helpers (`isValidEmail`, `isValidEnrollmentNumber`, `validatePassword`) mirrored with backend validation.
- `formatters.js`: INR currency formatter (`formatCurrency`, returning `'Free'` for `<= 0`), `formatDate`, `getDateBadgeParts`, `formatRelativeTime`, `getInitials`.
- `client-side/src/data/mockEvents.js`: Inline-SVG banner generator (`createBannerSvg`), `FALLBACK_EVENT_IMAGE`, and `SAMPLE_EVENTS` used in discovery/organizer fallbacks when the API is unreachable.

#### Reusable Components (`client-side/src/components/`)
- **Layouts (`layout/`):**
  - `PublicLayout.jsx`: Sticky `<Navbar variant="public" />` + `<Outlet />` + `<Footer />`.
  - `DashboardLayout.jsx`: Mobile drawer state wrapping `<Sidebar />` and `<Navbar variant="dashboard" />` with `unreadCount`.
  - `AuthShell.jsx`: Split/centered card wrapper with `<BrandLogo />` and Back-to-Home header used on auth pages.
- **Common (`common/`):** `Navbar.jsx` (global search redirect to `/events?search=...`, unread bell badge, profile dropdown, mobile menu), `Sidebar.jsx` (role-specific nav items for `student`, `organizer`, `admin` + Logout), `Footer.jsx`, `BrandLogo.jsx`, `Modal.jsx` (accessible Escape/backdrop modal), `ConfirmDialog.jsx`, `AlertBanner.jsx`, `Loader.jsx` (`Loader`, `CardSkeleton`, `TableSkeleton`), `EmptyState.jsx`, `Pagination.jsx`, `MetricCard.jsx`, `StatusBadge.jsx`, `CapacityMeter.jsx`.
- **Events (`events/`):** `EventCard.jsx` (grid/list modes, image fallback to `FALLBACK_EVENT_IMAGE`, capacity bar), `EventFilterBar.jsx` (search, category pills, date horizon, free/paid filter, sort), `RegistrationModal.jsx` (free pass booking & Razorpay Checkout + backend signature verification).

#### Pages (`client-side/src/pages/`)
- **Public (`public/`):** `LandingPage.jsx`, `ExploreEventsPage.jsx`, `EventDetailsPage.jsx`, `StudentLoginPage.jsx`, `StudentSignupPage.jsx`, `InstitutionalLoginPage.jsx`.
- **Student (`student/`):** `StudentDashboardPage.jsx`, `MyRegistrationsPage.jsx`, `NotificationsPage.jsx`, `StudentProfilePage.jsx`.
- **Organizer (`organizer/`):** `OrganizerDashboardPage.jsx`, `CreateEventPage.jsx` (handles both Create and `?edit=<id>`), `ManageEventsPage.jsx`, `ParticipantsAttendancePage.jsx`, `OrganizerReportsPage.jsx`.
- **Admin (`admin/`):** `AdminDashboardPage.jsx`, `EventApprovalsPage.jsx`, `UserManagementPage.jsx`, `PaymentRecordsPage.jsx` (includes browser CSV export), `AdminReportsPage.jsx` (includes `window.print()`).

---

## CHAPTER 3: FRONTEND ARCHITECTURE

### 3.1 React Component Hierarchy & Routing Architecture

At bootstrap (`client-side/src/main.jsx`), the React tree wraps the router inside context providers so authentication and notifications persist across route changes:

```text
<StrictMode>
  <AuthProvider>               (Manages token, user, loading, isAuthenticated)
    <NotificationProvider>     (Subscribes to isAuthenticated, caches notifications)
      <App />                  (BrowserRouter + PageSuspense + Role Route Trees)
```

In `App.jsx`, all 20 pages are loaded via `React.lazy(() => import(...))` inside `<Suspense fallback={<Loader label="Loading campus portal..." />}>`. Vite splits each lazy page into its own JS chunk (`dist/assets/*.js`), keeping the initial entry bundle small (`361.40 kB` built, `116.12 kB` gzipped).

Routes are grouped by layout and guard:
- **Public Tree (`<PublicLayout />`):** `/`, `/events`, `/events/:id` (accessible to everyone; uses `Navbar` in `public` mode and `Footer`).
- **Guest-Only Tree (`<GuestOnlyRoute />`):** `/login`, `/signup`, `/portal-login` (if `isAuthenticated`, immediately `<Navigate>` to `getDashboardPathByRole(user?.role)` so signed-in users cannot reopen login/signup screens).
- **Role-Protected Trees (`<ProtectedRoute allowedRoles={[...]} />` wrapped around `<DashboardLayout />`):**
  - Student (`[USER_ROLES.STUDENT]`): `/student/dashboard`, `/student/my-events`, `/student/notifications`, `/student/profile`.
  - Organizer (`[USER_ROLES.ORGANIZER]`): `/organizer/dashboard`, `/organizer/create-event`, `/organizer/events`, `/organizer/participants`, `/organizer/reports`.
  - Admin (`[USER_ROLES.ADMIN]`): `/admin/dashboard`, `/admin/approvals`, `/admin/users`, `/admin/payments`, `/admin/reports`.
- **Catch-All:** `<Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />`.

### 3.2 State Management & Context Synchronization

CampusConnect deliberately avoids Redux or Zustand in favor of two focused React Contexts plus local page state:
- **`AuthContext.jsx`:**
  - Hydrates `token` and `user` synchronously from `localStorage` (`campusconnect_token`, `campusconnect_user`) using lazy `useState` initializers so page refreshes don't flash logged-out state, while setting `loading = Boolean(localStorage.getItem(STORAGE_KEYS.TOKEN))`.
  - Runs `syncSession()` (`GET /api/auth/me`) in `useEffect` whenever `token` is set, refreshing `user` metadata (e.g., if an admin deactivated the account or profile changed in another tab) and calling `clearSession()` on `401`.
  - Subscribes to the DOM CustomEvent `'campusconnect:unauthorized'` dispatched by Axios (`api.js`), decoupling Axios interceptors from React hooks cleanly.
- **`NotificationContext.jsx`:**
  - Watches `isAuthenticated` from `useAuth()`. When logged in, loads notifications via `GET /api/notifications`; when logged out, derives `visibleNotifications = []` and `unreadCount = 0`.
  - Implements **optimistic UI updates** in `markAsRead(id)` and `markAllAsRead()`, updating state immediately while firing `PUT /api/notifications/:id/read` or `PUT /api/notifications/read-all`.

### 3.3 Axios Configuration, Base URL, Interceptors & Error Handling

In `client-side/src/services/api.js`:
- **API Base URL:** Uses `import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api'`. Must include `/api` when deployed (for example `https://your-backend.onrender.com/api`), matching Express route mounting in `server-side/app.js`.
- **Request Interceptor:** Reads `STORAGE_KEYS.TOKEN` from `localStorage` on every request and injects `config.headers.Authorization = 'Bearer ' + token`.
- **Response Interceptor:** Checks `error.response?.status`. If `401` occurs on any endpoint *other than* `/auth/login`, `/auth/register`, or `/auth/institutional-login`, clears `localStorage` token/user and fires `'campusconnect:unauthorized'`. Every rejected error is normalized to `{ ...error, status, message: error.response?.data?.message || error.message || 'An unexpected network error occurred.' }`.

### 3.4 Form Validation, Modals, Loading States & Responsive UI

- **Form Validation:** Client pages (`StudentSignupPage`, `CreateEventPage`, `UserManagementPage`, `AdminDashboardPage`) validate required fields, email/enrollment formats (`validators.js`), future event dates, deadline-before-event-date, positive capacities, non-negative fees, and mandatory rejection reasons before submitting to the API.
- **Modals & Dialogs:** `Modal.jsx` and `ConfirmDialog.jsx` standardize backdrop clicks, Escape-key closing, and accessible titles. `RegistrationModal.jsx` manages an explicit multi-step UI state (`'review' | 'verifying' | 'success'`) plus `processing` lock to avoid accidental closing mid-verification.
- **Loading & Empty States:** Components use `<Loader />`, `<CardSkeleton />`, `<TableSkeleton />`, and `<EmptyState />` cleanly.
- **Responsive Design:** `tailwind.config.js` defines semantic Academic Kinetic colors (`#faf8ff` surface, `#3525cd` primary, `#4f46e5` primary-container, `#131b2e` on-surface), shadows, and typography (`Plus Jakarta Sans` + `Inter`). Desktop renders a fixed `w-64` sidebar (`Sidebar.jsx`); mobile collapses into an off-canvas slide-over drawer toggled from `Navbar.jsx`.

### 3.5 Navigation Flow & Frontend vs. Backend Responsibility Split

When a user navigates between pages (e.g., `/events` -> click EventCard -> `/events/:id` -> click Register -> `/student/my-events`), React Router swaps components in memory without full browser reloads. Only **after** a route's `<ProtectedRoute>` passes `loading === false`, `isAuthenticated`, and `allowedRoles` does the page's `useEffect` fetch protected JSON from Express.

| Concern | Handled by Frontend (`client-side/`) | Handled by Backend (`server-side/`) |
| :--- | :--- | :--- |
| **Route Gating** | UI UX convenience redirects (`ProtectedRoute`, `GuestOnlyRoute`) | Cryptographic enforcement (`protect` + `authorize(...roles)` returning 401/403) |
| **Validation** | Immediate inline feedback (`validators.js`, form guards) | Authoritative business/type validation (controllers + Mongoose schemas) |
| **Role Assignment** | Sends form fields (`register` omits role) | Forces `role: 'student'` on `/register`; blocks `student` on `/institutional-login` |
| **Event Visibility** | Passes query params (`category`, `search`, `feeType`) | Filters `status: 'published'` unless verified owner/Admin |
| **Seat Capacity** | Disables UI button if `isSoldOut` / `deadline` passed | Atomic MongoDB conditional update `$expr: { $lt: ['$registeredCount', '$capacity'] }` |
| **Payments** | Loads Razorpay Web Checkout modal using `VITE_RAZORPAY_KEY_ID` | Creates Razorpay Order, computes HMAC-SHA256 using `RAZORPAY_KEY_SECRET`, saves `Payment` |
| **Offline Resilience** | Discovery screens & `adminService` gracefully show preview data when server unreachable | Strictly persists real MongoDB records (zero fake persistence) |

---

## CHAPTER 4: BACKEND ARCHITECTURE

### 4.1 Boot Sequence (`server.js`) and Express Setup (`app.js`)

When Node runs `server-side/server.js`:
1. `import 'dotenv/config'` immediately loads `server-side/.env` into `process.env` before modules read secrets.
2. `startServer()` calls `await connectDB()` (`config/db.js`) to validate `MONGO_URI` and open the Mongoose connection pool.
3. Calls `await seedAdmin()` (`seeds/adminSeed.js`) so a fresh database automatically receives the Root Admin account without manual intervention.
4. Calls `app.listen(PORT)` (`PORT = process.env.PORT || 5000`). If any boot step fails, it logs the error message and calls `process.exit(1)`.

Separating `app.js` from `server.js` allows integration tests in `tests/*.test.js` to import `app` directly, mount it onto `http.createServer(app)` on an ephemeral port (`listen(0, '127.0.0.1')`), and test real HTTP middleware chains without booting `connectDB()` or binding production ports.

### 4.2 Express Middleware Order & Response Convention

In `server-side/app.js`:
1. `app.use(helmet())` — HTTP security headers first.
2. `app.use(cors({ origin(origin, callback) { ... }, credentials: true }))` — rejects browser origins outside comma-separated `CLIENT_URL` with a `403` error forwarded to `errorHandler`.
3. `app.use(express.json({ limit: '2mb' }))` & `app.use(express.urlencoded({ extended: true }))` — parses request bodies safely within 2 MB.
4. `if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'))` — clean request logging skipped in automated tests.
5. `GET /api/health` — unauthenticated health probe returning `{ success: true, status: 'ok', service: 'campusconnect-api', timestamp }`.
6. Six mounted routers (`/api/auth`, `/api/events`, `/api/registrations`, `/api/payments`, `/api/notifications`, `/api/admin`).
7. Terminal handlers: `app.use(notFound)` -> `app.use(errorHandler)`.

Every response follows a predictable contract: `{ success: true, ...data }` on 2xx responses, or `{ success: false, message: '...' }` (plus `stack` only when `NODE_ENV === 'development'`) on errors.

### 4.3 Layer Distinction Using Actual CampusConnect Examples

| Layer | Directory / File | Responsibility | Actual CampusConnect Example |
| :--- | :--- | :--- | :--- |
| **Route** | `server-side/routes/*.js` | Maps HTTP verb + URL path to middleware chain + controller | `eventRoutes.js`: `router.post('/', protect, authorize('organizer', 'admin'), createEvent)` |
| **Middleware** | `server-side/middleware/*.js` | Cross-cutting request interception (`req`/`res`), auth, RBAC, rate limits, errors | `authMiddleware.js` (`protect` verifies Bearer JWT & attaches `req.user`) and `roleMiddleware.js` (`authorize('admin')`) |
| **Controller** | `server-side/controllers/*.js` | HTTP request validation, business workflow coordination, DB queries, response status | `paymentController.js` (`verifyPayment` verifies HMAC, reserves seat atomically, creates `Registration`) |
| **Model** | `server-side/models/*.js` | Mongoose schema definitions, constraints, hooks, methods, indexes | `User.js` (hashes `password` in `pre('save')` hook & provides `comparePassword`) |
| **Service** | `server-side/services/*.js` | Reusable domain helper logic shared across multiple controllers | `notificationService.js` (`createNotification`, `createBulkNotifications` used by Events, Registrations, Payments, Admin) |
| **Utility** | `server-side/utils/*.js` | Stateless pure/config-backed technical helper functions | `utils/token.js` (`generateToken`, `verifyToken` wrapping `jsonwebtoken`) |
| **Config** | `server-side/config/*.js` | Infrastructure client connections & validation | `config/db.js` (`connectDB`) and `config/razorpay.js` (`getRazorpayClient`) |

---

## CHAPTER 5: COMPLETE MIDDLEWARE EXPLANATION

Every custom middleware and Express pipeline layer in `server-side/` is documented below. **Note:** CampusConnect does *not* use a separate input-validation middleware package such as `express-validator` or `joi`; input validation lives directly inside controllers and Mongoose schema validators.

### 5.1 Request Lifecycle Diagram Across Middleware

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> Helmet["1. helmet() - Security Headers"]
    Helmet --> Cors["2. cors() - Check Origin against CLIENT_URL"]
    Cors -- "Origin rejected" --> ErrHandler
    Cors -- "Allowed" --> Body["3. express.json(2mb) & urlencoded"]
    Body --> Morgan["4. morgan('dev') if NODE_ENV !== 'test'"]
    Morgan --> Health{"GET /api/health?"}
    Health -- "Yes" --> ResHealth["200 OK JSON"]
    Health -- "No" --> RouterMatch{"Route Match?"}
    RouterMatch -- "No match" --> NotFound["notFound (creates 404 Error)"] --> ErrHandler
    RouterMatch -- "/api/auth/register|login|institutional-login" --> RateLimit["authLimiter (max 30 / 15m)"] --> Ctrl
    RouterMatch -- "Public GET /api/events*" --> OptAuth["optionalAuth (attaches req.user if valid Bearer)"] --> Ctrl
    RouterMatch -- "Protected Route" --> Protect["protect (verify JWT + DB active status)"]
    Protect -- "No/Bad/Expired Token" --> Res401["401 Unauthorized JSON"]
    Protect -- "User deactivated" --> Res403A["403 Forbidden JSON"]
    Protect -- "Active user" --> RoleCheck{"Uses authorize(...roles)?"}
    RoleCheck -- "No" --> Ctrl["Controller Handler"]
    RoleCheck -- "Yes" --> Authorize["authorize(...allowedRoles)"]
    Authorize -- "Wrong role" --> Res403B["403 Forbidden JSON"]
    Authorize -- "Allowed role" --> Ctrl
    Ctrl -- "next(err) / thrown error" --> ErrHandler["errorHandler (CastError/11000/Validation/JWT -> JSON)"]
```

### 5.2 Custom & Built-in Middleware Breakdown

#### 1. `protect` (`server-side/middleware/authMiddleware.js`)
1. **Purpose:** Enforces mandatory JWT authentication and live active-account verification before protected handlers run.
2. **Why required:** Prevents unauthenticated requests, forged tokens, deleted users, or admin-deactivated users from executing protected actions.
3. **Execution steps:** Calls `extractBearerToken(req)` (`req.headers.authorization`), verifies token with `verifyToken(token)`, queries `await User.findById(decoded.id).select('-password')`, checks `user.status !== 'active'`, attaches `req.user = user`, and calls `next()`.
4. **Request data read:** `req.headers.authorization` (must begin with `'Bearer '`).
5. **Request/response mutations:** Mutates `req.user = user` (excluding password field); on failure writes HTTP response directly and stops pipeline.
6. **Calls `next()`?** Only when token is valid, user exists in DB, and `user.status === 'active'`.
7. **Failure behavior:** Missing/bad token or deleted user -> `401`; expired JWT (`TokenExpiredError`) -> `401` (`'Your session has expired...'`); `user.status !== 'active'` -> `403` (`'Your account has been deactivated...'`).
8. **Used by routes:** `/api/auth/me` (`GET`/`PUT`), `/api/auth/logout`, `/api/events/:id/participants`, `/api/events` (`POST`/`PUT`/`DELETE`), all `/api/registrations/*`, all `/api/payments/*`, all `/api/notifications/*`, and all `/api/admin/*` (`router.use(protect, authorize('admin'))`).
9. **Protection provided:** Verifies identity against live MongoDB user state (not blindly trusting stale JWT claims if a user was suspended).

#### 2. `optionalAuth` (`server-side/middleware/authMiddleware.js`)
1. **Purpose:** Opportunistically identifies a logged-in visitor on public event endpoints without rejecting anonymous guests.
2. **Why required:** On `GET /api/events`, signed-in organizers/admins querying `?organizer=me` need `req.user`, and on `GET /api/events/:id`, signed-in students need personalized `isRegistered` status while owners/admins need access to `pending`/`rejected` drafts—yet public browsers without tokens must still see `published` events cleanly.
3. **Execution steps:** Extracts Bearer token; if present, verifies JWT and loads active `User` (`status === 'active'`) into `req.user`. Wraps verification in `try/catch` and swallows errors silently so expired tokens simply degrade to guest view.
4. **Request data read:** `req.headers.authorization` (optional).
5. **Mutations:** Sets `req.user` when valid and active; leaves `req.user` undefined otherwise.
6. **Calls `next()`?** Always calls `next()`.
7. **Failure behavior:** Never blocks requests on invalid/missing tokens; downstream controllers inspect `req.user` if privileged parameters (`?organizer=me` or non-published event visibility) are requested.
8. **Used by routes:** `GET /api/events` and `GET /api/events/:id`.
9. **Support role:** Enables hybrid public + personalized API responses on single REST endpoints.

#### 3. `authorize(...allowedRoles)` (`server-side/middleware/roleMiddleware.js`)
1. **Purpose:** Role-based authorization middleware factory enforcing which user roles may access a route.
2. **Why required:** Authentication (`protect`) proves *who* the user is; authorization (`authorize`) enforces *what role* is allowed (separation of identity from privilege).
3. **Execution steps:** Higher-order function returning `(req, res, next)` closure. Checks `!req.user` first, then `!allowedRoles.includes(req.user.role)`.
4. **Request data read:** `req.user` (populated earlier by `protect`) and `req.user.role`.
5. **Mutations:** None on success; sends `401` or `403` JSON on failure.
6. **Calls `next()`?** Yes, only when `allowedRoles.includes(req.user.role)`.
7. **Failure behavior:** Missing `req.user` -> `401`; disallowed role -> `403` (`"Access denied. Role '<role>' is not permitted to access this resource."`).
8. **Used by routes:**
   - `authorize('student')`: `POST /api/registrations`, `POST /api/registrations/free`, `GET /api/registrations/my-events`, `/api/payments/*`.
   - `authorize('organizer', 'admin')`: `POST/PUT/DELETE /api/events*`, `GET /api/events/:id/participants`, `PUT /api/registrations/:id/attendance`.
   - `authorize('admin')`: `router.use(protect, authorize('admin'))` across all `/api/admin/*` endpoints.
9. **Protection provided:** Stops vertical/horizontal privilege escalation across roles at the router boundary before controllers even run.

#### 4. `authLimiter` (`server-side/middleware/rateLimiter.js`)
1. **Purpose:** Throttles repeated authentication attempts from a single IP address.
2. **Why required:** Mitigates brute-force password guessing, credential stuffing, and mass automated student signup spam.
3. **Execution steps:** Configured via `express-rate-limit` with `windowMs: 15 * 60 * 1000` (15 min), `limit: 30`, `standardHeaders: true`, `legacyHeaders: false`, and `skip: () => process.env.NODE_ENV === 'test'`.
4. **Request data read:** Client IP address (`req.ip`) and request counter within window.
5. **Mutations:** Adds standard `RateLimit-*` response headers; increments store count; returns HTTP `429` JSON message once >30 hits in 15 min.
6. **Calls `next()`?** Yes while below 30 requests or when `NODE_ENV === 'test'`.
7. **Failure behavior:** Responds with `429 Too Many Requests` and `{ success: false, message: 'Too many authentication attempts...' }`.
8. **Used by routes:** `authRoutes.js` on `POST /register`, `POST /login`, and `POST /institutional-login`.

#### 5. `notFound` & `errorHandler` (`server-side/middleware/errorMiddleware.js`)
1. **Purpose:** Catches unmatched routes (`notFound`) and normalizes all synchronous/asynchronous errors (`errorHandler`) into safe JSON responses.
2. **Why required:** Express's default HTML error handler exposes stack traces and breaks JSON clients. Centralizing Mongoose (`CastError`, duplicate key `11000`, `ValidationError`) and JWT error formatting keeps controllers concise.
3. **Execution steps:** `notFound` creates an `Error("Route not found: <METHOD> <URL>")` with `statusCode = 404` and passes `next(error)`. `errorHandler(err, _req, res, _next)` uses Express's 4-argument error middleware signature to inspect `err.name`/`err.code` and map HTTP status (`400`, `401`, `403`, `404`, `500`), adding `stack` only when `NODE_ENV === 'development'`.
4. **Request/Error data read:** `req.method`, `req.originalUrl`, `err.statusCode`, `err.name`, `err.code`, `err.keyPattern`/`err.keyValue`, `err.errors`, `err.message`, `err.stack`.
5. **Mutations & `next()`:** Terminal handlers mounted last in `app.js`; `notFound` calls `next(error)`, `errorHandler` ends the response with `res.status(statusCode).json(payload)`.
6. **Routes using it:** Global fallback across the entire Express app (`app.js`).

#### 6. Global App Middleware in `server-side/app.js`
- **`helmet()`:** Sets HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, etc.).
- **`cors(...)`:** Parses `process.env.CLIENT_URL` (comma-separated list defaulting to `http://localhost:5173`), allows server-to-server/curl calls (`!origin`) and allowlisted browser origins with `credentials: true`, and passes `err.statusCode = 403` to `errorHandler` for unauthorized origins.
- **`express.json({ limit: '2mb' })` & `express.urlencoded({ extended: true })`:** Caps request JSON bodies at 2 MB (allowing base64/SVG/image payloads without excessive DoS risk) and populates `req.body`.
- **`morgan('dev')`:** Logs HTTP method, route, status, and response time during local/production runs (`NODE_ENV !== 'test'`).

---

## CHAPTER 6: COMPLETE CONTROLLER EXPLANATION

Every controller file in `server-side/controllers/` and every exported function is detailed below directly from source code.

### 6.1 `authController.js` (`server-side/controllers/authController.js`)

**Purpose:** Handles account onboarding (`register`), credential authentication (`login`, `institutionalLogin`), authenticated profile reads/edits (`getMe`, `updateProfile`), and stateless logout (`logout`).  
**Models/Utils used:** `User`, `generateToken`.  
**Routes:** Mounted under `/api/auth` (`authRoutes.js`).

1. **`register(req, res, next)` (`POST /api/auth/register`, behind `authLimiter`)**
   - *Inputs:* `req.body` -> `name`, `email`, `enrollmentNumber`, `department`, `semester`, `contactNumber`, `password`, `confirmPassword`.
   - *Validations:* `trimmedName.length >= 2`, `EMAIL_REGEX`, `ENROLLMENT_REGEX` (`^[A-Za-z0-9-]{4,24}$`), `password.length >= 8`, matching `confirmPassword` if provided, and explicit duplicate checks (`User.findOne({ email })`, `User.findOne({ enrollmentNumber })`).
   - *DB Operations:* `User.create({ ..., role: 'student', status: 'active' })`. Even if an attacker sends `{ role: 'admin' }`, the controller hardcodes `role: 'student'`. The `User` `pre('save')` hook hashes `password` via `bcryptjs`.
   - *Response:* HTTP `201` `{ success: true, token: generateToken(user._id, user.role), user: user.toJSON() }`.
   - *Errors:* `400` on validation/duplicate failures; forwards unexpected errors to `next(err)`.

2. **`login(req, res, next)` (`POST /api/auth/login`, behind `authLimiter`)**
   - *Inputs:* `email`, `password`.
   - *Validations & DB:* Normalizes email, checks format & password presence (`400`). Fetches `User.findOne({ email: normalizedEmail }).select('+password')` (required because `User.password` sets `select: false`). Compares plaintext via `await user.comparePassword(password)` (`401` on mismatch). Checks `user.status !== 'active'` (`403` for deactivated users).
   - *Response:* HTTP `200` `{ success: true, token, user: user.toJSON() }`.

3. **`institutionalLogin(req, res, next)` (`POST /api/auth/institutional-login`, behind `authLimiter`)**
   - *Purpose:* Separate sign-in endpoint used by `/portal-login` for Organizers and Administrators.
   - *Logic difference from `login`:* After verifying password (`401`), explicitly checks `if (user.role === 'student')` -> returns `403` (`'Please use the Student Portal to log in.'`), then checks `user.status !== 'active'` -> `403`. Issues JWT `200` only for active `organizer` or `admin` accounts.

4. **`getMe(req, res)` (`GET /api/auth/me`, behind `protect`)**
   - *Logic:* Returns HTTP `200` `{ success: true, user: req.user }` directly from `protect` middleware without an extra database round trip.

5. **`updateProfile(req, res, next)` (`PUT /api/auth/me`, behind `protect`)**
   - *Allowed fields whitelist:* `name` (>=2 chars), `department`, `contactNumber`, `semester` (integer 1–12). **Crucially:** `role`, `status`, `email`, and `enrollmentNumber` are never read from `req.body`, preventing privilege escalation via profile update.
   - *DB:* `User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true, runValidators: true })`.
   - *Response:* HTTP `200` `{ success: true, user: updatedUser }`.

6. **`logout(_req, res)` (`POST /api/auth/logout`, behind `protect`)**
   - *Logic:* Stateless endpoint returning HTTP `200` `{ success: true, message: 'Logged out successfully.' }`; actual session clearing happens client-side (`AuthContext.clearSession`).

---

### 6.2 `eventController.js` (`server-side/controllers/eventController.js`)

**Purpose:** Manages event discovery (`getEvents`, `getEventById`), proposal creation (`createEvent`), editing (`updateEvent`), and cancellation (`cancelEvent`).  
**Internal Helpers:** `parseDateValue(value, { endOfDayIfDateOnly })` (parses `YYYY-MM-DD` deadlines/event dates to end-of-day UTC so same-day registration stays valid), `escapeRegex(text)` (prevents ReDoS/regex injection on search queries), `buildDateFilter(dateParam)` (`today`, `week`, `month`, or ISO day range), and `buildSortOption(sortParam)` (`popular`, `price-low`, or default chronological `date: 1`).  
**Models/Services used:** `Event`, `Registration`, `User`, `createBulkNotifications`.

1. **`getEvents(req, res, next)` (`GET /api/events`, uses `optionalAuth`)**
   - *Two operational modes via `?organizer=me`:*
     - **Organizer Workspace (`organizer === 'me'`):** Checks `req.user` (`401` if absent) and `['organizer', 'admin'].includes(req.user.role)` (`403` if student). Filters `filter.organizer = req.user._id`. Allows `?status=...` or `?includeAllStatuses=true` to show `pending`/`rejected`/`cancelled` drafts; otherwise defaults to `published`. For returned events, runs a `Registration.aggregate` pipeline grouping by `$event` to compute `presentCount` and `absentCount` per event.
     - **Public / Student Discovery (default):** Hardcodes `filter.status = 'published'` so unapproved or rejected proposals never leak publicly.
   - *Filtering & Search:* Supports `category` (validated against `EVENT_CATEGORIES`), `feeType` (`'free'` -> `0`, `'paid'` -> `{ $gt: 0 }`), `date` (`buildDateFilter`), and `search` (case-insensitive escaped regex matching `title`, `venue`, `description`, or matching `organizer` `organizationName`/`name` IDs in public mode).
   - *Pagination:* `pageNum >= 1`, `limitNum` clamped `1..50`, executes `Event.find(...).populate('organizer', 'name email organizationName').sort(...).skip(...).limit(...).lean()` alongside `Event.countDocuments(filter)` in `Promise.all`.
   - *Response:* `200` `{ success: true, events: enrichedEvents, total, totalPages, currentPage }`.

2. **`getEventById(req, res, next)` (`GET /api/events/:id`, uses `optionalAuth`)**
   - *Validations:* Validates ObjectId (`400`), loads `Event.findById(id).populate('organizer', ...)` (`404` if missing).
   - *Visibility Guard:* If `event.status` is `'pending'` or `'rejected'`, rejects with `403` unless `req.user` is `'admin'` or the owning organizer (`String(event.organizer._id) === String(req.user._id)`).
   - *Derived Metadata:* If `req.user` exists, runs `Registration.exists({ student: req.user._id, event: event._id, registrationStatus: 'confirmed' })` to compute `isRegistered`; calculates `remainingSeats = Math.max(0, event.capacity - event.registeredCount)` and `isSoldOut`.
   - *Response:* `200` `{ success: true, event, isRegistered, isSoldOut, remainingSeats }`.

3. **`createEvent(req, res, next)` (`POST /api/events`, behind `protect`, `authorize('organizer', 'admin')`)**
   - *Validations:* Ensures required strings (`title`, `description`, `category`, `image`, `startTime`, `endTime`, `venue`) and dates (`date`, `registrationDeadline`), valid category, valid future `eventDate >= startOfToday`, `deadlineDate <= eventDate`, integer `capacity >= 1`, finite `fee >= 0`.
   - *Role-Sensitive Default Status:* `initialStatus = req.user.role === 'admin' ? 'published' : 'pending'`. Organizers must go through Dean/Admin clearance; Admins can publish directly.
   - *Response:* `201` `{ success: true, message, event }`.

4. **`updateEvent(req, res, next)` (`PUT /api/events/:id`, behind `protect`, `authorize('organizer', 'admin')`)**
   - *Authorization & Guards:* Validates ID (`400`), fetches event (`404`), checks `isAdmin || isOwner` (`403` otherwise), blocks editing `'cancelled'` or `'completed'` events (`400`).
   - *Updates & Integrity:* Whitelists 11 editable fields (`title`, `description`, `category`, `image`, `date`, `startTime`, `endTime`, `venue`, `registrationDeadline`, `fee`, `capacity`), prevents `nextDeadline > nextDate`, and protects existing bookings via `capNum < event.registeredCount` (`400`). If a non-Admin edits a `'rejected'` event, resets `status = 'pending'` and clears `rejectionReason = null` so the organizer resubmits for review instead of self-publishing.
   - *Side Effect:* If the event `wasPublished`, finds all `confirmed` student IDs in `Registration` and calls `createBulkNotifications` with type `'event_updated'` (catching notification errors silently so event updates don't fail on alert errors).
   - *Response:* `200` `{ success: true, message: 'Event updated successfully.', event: updatedEvent }`.

5. **`cancelEvent(req, res, next)` (`DELETE /api/events/:id`, behind `protect`, `authorize('organizer', 'admin')`)**
   - *Logic:* Validates ID (`400`), checks event exists (`404`), enforces `isAdmin || isOwner` (`403`), prevents double cancellation (`400` if already `'cancelled'` or `'completed'`).
   - *Soft Cancellation:* Sets `event.status = 'cancelled'` and saves (`await event.save()`) rather than deleting the document (preserving audit history, registrations, and payment records).
   - *Side Effect:* Queries confirmed `Registration` students and dispatches `createBulkNotifications(..., type: 'event_cancelled')`.
   - *Response:* `200` `{ success: true, message: 'Event cancelled successfully.', event }`.

---

### 6.3 `registrationController.js` (`server-side/controllers/registrationController.js`)

**Purpose:** Handles free event registration, student booking lookup, organizer participant rosters, and manual attendance marking.  
**Models/Services used:** `Event`, `Registration`, `createNotification`.

1. **`registerFree(req, res, next)` (`POST /api/registrations` and alias `/free`, behind `protect`, `authorize('student')`)**
   - *Pre-checks:* Validates `eventId` ObjectId (`400`), finds `Event` (`404`), requires `event.status === 'published'` (`400`), rejects paid events (`Number(event.fee || 0) > 0` -> `400`), enforces `new Date() <= event.registrationDeadline` (`400`), checks duplicate registration (`Registration.exists` -> `400`).
   - *Atomic Seat Reservation & Rollback Compensation:* Runs `Event.findOneAndUpdate({ _id: event._id, status: 'published', $expr: { $lt: ['$registeredCount', '$capacity'] } }, { $inc: { registeredCount: 1 } }, { new: true })`. If null, capacity was reached concurrently -> `400`. Sets local flag `seatReserved = true`; if `Registration.create(...)` subsequently fails (including `11000` race condition duplicate index violation), the `catch` block decrements `registeredCount` by `-1` before returning `400` or forwarding `next(err)`.
   - *Side Effect & Response:* Fires `'registration_confirmation'` notification via `createNotification`, populates `event`, returns `201` `{ success: true, message, registration }`.

2. **`getMyEvents(req, res, next)` (`GET /api/registrations/my-events`, behind `protect`, `authorize('student')`)**
   - *Logic:* Queries `Registration.find({ student: req.user._id })` with deep nested `.populate({ path: 'event', populate: { path: 'organizer', select: 'name email organizationName' } })` and `.populate('payment', 'razorpayOrderId razorpayPaymentId amount status createdAt')`, sorted by `registrationDate: -1`. Returns `200` `{ success: true, registrations }`.

3. **`getEventParticipants(req, res, next)` (`GET /api/events/:id/participants`, behind `protect`, `authorize('organizer', 'admin')`)**
   - *Ownership Check:* Validates event ID (`400`), checks event exists (`404`), enforces `isAdmin || isOwner` (`403`).
   - *Query & Summary:* Loads `Registration` records where `registrationStatus: 'confirmed'`, populates `student` (`name`, `email`, `enrollmentNumber`, `department`, `semester`), and computes `summary: { totalRegistered, totalPresent, totalAbsent, unmarked }`. Returns `200`.

4. **`markAttendance(req, res, next)` (`PUT /api/registrations/:id/attendance`, behind `protect`, `authorize('organizer', 'admin')`)**
   - *Validations:* Checks valid registration ID (`400`), restricts `attendanceStatus` to `['present', 'absent']` (`400`), loads `Registration.findById(id).populate('event')` (`404` if registration or parent event missing), enforces `isAdmin || isOwner` on `registration.event.organizer` (`403`), requires `registration.registrationStatus === 'confirmed'` (`400`).
   - *Mutation:* Updates `registration.attendanceStatus = attendanceStatus` and `registration.attendedAt = attendanceStatus === 'present' ? new Date() : null`, saves, returns `200` `{ success: true, message, registration }`.

---

### 6.4 `paymentController.js` (`server-side/controllers/paymentController.js`)

**Purpose:** Integrates Razorpay order creation, server-side cryptographic signature verification, atomic seat booking, and student receipt queries.  
**Config/Models/Services:** `getRazorpayClient`, `node:crypto`, `Event`, `Payment`, `Registration`, `createNotification`.

1. **`createOrder(req, res, next)` (`POST /api/payments/create-order`, behind `protect`, `authorize('student')`)**
   - *Validations:* Valid `eventId` (`400`), Event exists (`404`), `status === 'published'` (`400`), `fee > 0` (`400` if free), deadline not passed (`400`), seats remaining (`event.registeredCount >= event.capacity` -> `400`), not already registered (`400`).
   - *Razorpay Call & Record:* Computes `amountInPaise = Math.round(feeInr * 100)`, calls `getRazorpayClient().orders.create({ amount: amountInPaise, currency: 'INR', receipt, notes: { eventId, studentId } })`, and inserts `Payment.create({ ..., razorpayOrderId: order.id, amount: feeInr, status: 'pending' })`.
   - *Response:* Returns `201` `{ success: true, orderId: order.id, amount: order.amount, currency, key: process.env.RAZORPAY_KEY_ID }`. Notice `RAZORPAY_KEY_SECRET` never leaves the server.

2. **`verifyPayment(req, res, next)` (`POST /api/payments/verify`, behind `protect`, `authorize('student')`)**
   - *Inputs:* `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`, `eventId`.
   - *Ownership & Match Checks:* Loads `Payment.findOne({ razorpayOrderId })` (`404`), confirms `String(payment.student) === String(req.user._id)` (`403`), confirms `String(payment.event) === String(eventId)` (`400`).
   - *Idempotency Guard:* If `payment.status === 'successful' && payment.registration`, fetches the existing populated `Registration` and returns `200` cleanly without reserving another seat or creating a duplicate booking.
   - *HMAC-SHA256 Signature Check:* Requires `RAZORPAY_KEY_SECRET` (`500` if unconfigured). Computes `crypto.createHmac('sha256', keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex')`, compares buffers via constant-time `crypto.timingSafeEqual(expectedBuffer, providedBuffer)`. If invalid, sets `payment.status = 'failed'`, `failureReason = 'HMAC-SHA256 signature mismatch'`, saves, and returns `400`.
   - *Atomic Seat & Confirmation:* Guards against duplicate confirmed `Registration`, atomically increments `Event.registeredCount` using `$expr: { $lt: ['$registeredCount', '$capacity'] }` (rolling back via `-1` if `Registration.create` throws, or marking `payment.status = 'failed'` if full). Creates `Registration` (`paymentStatus: 'successful'`), updates `Payment` (`status: 'successful'`, links `registration._id`, stores `razorpayPaymentId`/`razorpaySignature`), and sends two notifications (`'payment_confirmation'` and `'registration_confirmation'`). Returns `200`.

3. **`getMyPayments(req, res, next)` (`GET /api/payments/my-payments`, behind `protect`, `authorize('student')`)**
   - *Logic:* Queries `Payment.find({ student: req.user._id }).populate('event', 'title category date venue fee status').sort({ createdAt: -1 })`. Returns `200` `{ success: true, payments }`.

---

### 6.5 `notificationController.js` (`server-side/controllers/notificationController.js`)

**Purpose:** Provides notification feed retrieval and read-state transitions scoped strictly to `req.user._id`.

1. **`getNotifications(req, res, next)` (`GET /api/notifications`, behind `protect`)**
   - Runs `Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50)` and `Notification.countDocuments({ user: req.user._id, read: false })` in parallel; returns `200` `{ success: true, notifications, unreadCount }`.
2. **`markAsRead(req, res, next)` (`PUT /api/notifications/:id/read`, behind `protect`)**
   - Validates notification ID (`400`), executes `Notification.findOneAndUpdate({ _id: id, user: req.user._id }, { $set: { read: true } }, { new: true })` (ensuring users cannot mark another user's notification read -> `404` if unmatched). Returns `200` `{ success: true, notification }`.
3. **`markAllAsRead(req, res, next)` (`PUT /api/notifications/read-all`, behind `protect`)**
   - Calls `Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } })`; returns `200`.

---

### 6.6 `adminController.js` (`server-side/controllers/adminController.js`)

**Purpose:** Powers the Administrative Control Center behind router-level `protect, authorize('admin')`.  
**Helper:** `escapeRegex(text)` for safe search queries.

1. **`getDashboardMetrics(_req, res, next)` (`GET /api/admin/dashboard`)** — Executes 11 concurrent queries (`Promise.all`) for counts (`totalStudents`, `activeOrganizers`, `totalOrganizers`, `platformEvents`, `publishedEvents`, `pendingApprovals`, `totalRegistrations`, `successfulPaymentsCount`), gross revenue aggregation (`Payment.aggregate` summing `'successful'` `amount`), top 5 pending approvals, and 5 latest successful payments.
2. **`getAdminEvents(req, res, next)` (`GET /api/admin/events`)** — Filters by optional `status` (`EVENT_STATUSES`), `category`, regex `search` (matching event title/venue or matching organizer name/organization), and paginates (`limit` capped `1..100`).
3. **`approveEvent(req, res, next)` (`PUT /api/admin/events/:id/approve`)** — Validates ID (`400`), loads Event (`404`), blocks approving `'cancelled'`/`'completed'` events (`400`), updates `status = 'published'` & `rejectionReason = null`, sends `'event_approved'` notification to `event.organizer`, returns `200`.
4. **`rejectEvent(req, res, next)` (`PUT /api/admin/events/:id/reject`)** — Validates ID (`400`), reads `req.body?.reason ?? req.body?.rejectionReason`, requires non-empty trimmed reason (`400`), loads Event (`404`), blocks `'cancelled'`/`'completed'` (`400`), updates `status = 'rejected'` & `rejectionReason = reason`, sends `'event_rejected'` notification to organizer, returns `200`.
5. **`getStudents(req, res, next)` (`GET /api/admin/students`)** — Filters `role: 'student'`, maps optional `'inactive'` query param to `'deactivated'`, searches name/email/enrollment/department, runs `Registration.aggregate` to enrich each student with `registrationsCount` while explicitly stripping `password` and `__v`.
6. **`getOrganizers(req, res, next)` (`GET /api/admin/organizers`)** — Filters `role: 'organizer'`, maps `'inactive'` to `'deactivated'`, searches name/email/organizationName, aggregates `Event` counts per organizer into `eventsCount`, strips `password` and `__v`.
7. **`createOrganizer(req, res, next)` (`POST /api/admin/organizers`)** — Validates `name >= 2`, `EMAIL_REGEX`, non-empty `organizationName`, `password >= 8`, unique email (`400`), creates user with `role: 'organizer'`, `status: 'active'`, returns `201` with `eventsCount: 0`.
8. **`toggleUserStatus(req, res, next)` (`PUT /api/admin/users/:id/status`)** — Enforces self-protection (`String(id) === String(req.user._id)` -> `400`), normalizes `'inactive'` -> `'deactivated'`, validates target in `['active', 'deactivated']` (`400`), checks target user exists (`404`), forbids modifying other `admin` accounts (`403`), updates and saves `user.status`.
9. **`getPaymentLedger(req, res, next)` (`GET /api/admin/payments`)** — Filters by status and search (matching Razorpay IDs, matched student name/email/enrollment, or matched event title), paginates (`1..100`), populates student and event fields.
10. **`getPlatformReports(_req, res, next)` (`GET /api/admin/reports`)** — Runs 11 parallel queries/aggregations computing summary metrics (`totalFootfall: totalPresent || totalRegistrations`, `averageTurnoutRate` guarded against division by zero when `totalRegistrations === 0`, `totalRevenueGross`, `activeDepartmentsCount`), `categoryBreakdown` (combining `Event` counts/footfall with `Payment` `$lookup` category revenue), and `departmentActivity` (`Registration` `$lookup` grouped by student department defaulting blank departments to `'General Studies'`).

---

## CHAPTER 7: COMPLETE API AND ROUTE FLOW

### 7.1 Route Mounting and Complete Endpoint Matrix

In `server-side/app.js`, routers are mounted under `/api`:

| Method | Full Endpoint | Auth (`protect`/`optionalAuth`) | Role (`authorize`) | Extra Middleware | Controller Handler | Key Request Inputs | Success Status & Shape | Common Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | None | Public | — | Inline handler (`app.js`) | — | `200 { success, status: 'ok', service, timestamp }` | — |
| `POST` | `/api/auth/register` | None | Public (assigns `student`) | `authLimiter` | `authController.register` | Body: `name, email, enrollmentNumber, department?, semester?, contactNumber?, password, confirmPassword?` | `201 { success, token, user }` | `400` validation/duplicate, `429` rate limit |
| `POST` | `/api/auth/login` | None | Public | `authLimiter` | `authController.login` | Body: `email, password` | `200 { success, token, user }` | `400`, `401`, `403` (deactivated), `429` |
| `POST` | `/api/auth/institutional-login` | None | `organizer`, `admin` | `authLimiter` | `authController.institutionalLogin` | Body: `email, password` | `200 { success, token, user }` | `400`, `401`, `403` (student/deactivated), `429` |
| `GET` | `/api/auth/me` | `protect` | Any active user | — | `authController.getMe` | Header: Bearer JWT | `200 { success, user }` | `401`, `403` |
| `PUT` | `/api/auth/me` | `protect` | Any active user | — | `authController.updateProfile` | Body: `name?, department?, contactNumber?, semester?` | `200 { success, user }` | `400`, `401`, `403` |
| `POST` | `/api/auth/logout` | `protect` | Any active user | — | `authController.logout` | Header: Bearer JWT | `200 { success, message }` | `401`, `403` |
| `GET` | `/api/events` | `optionalAuth` | Public (`published`) / `organizer`/`admin` (`?organizer=me`) | — | `eventController.getEvents` | Query: `search, category, date, feeType, sort, page, limit, organizer, includeAllStatuses, status` | `200 { success, events, total, totalPages, currentPage }` | `401`/`403` if `?organizer=me` unauthorized |
| `GET` | `/api/events/:id/participants` | `protect` | `organizer`, `admin` | — | `registrationController.getEventParticipants` | Param: `id` | `200 { success, participants, summary }` | `400`, `401`, `403`, `404` |
| `GET` | `/api/events/:id` | `optionalAuth` | Public / owner or admin for non-published | — | `eventController.getEventById` | Param: `id` | `200 { success, event, isRegistered, isSoldOut, remainingSeats }` | `400`, `403`, `404` |
| `POST` | `/api/events` | `protect` | `organizer`, `admin` | — | `eventController.createEvent` | Body: `title, description, category, image, date, startTime, endTime, venue, registrationDeadline, fee?, capacity` | `201 { success, message, event }` | `400`, `401`, `403` |
| `PUT` | `/api/events/:id` | `protect` | `organizer` (owner), `admin` | — | `eventController.updateEvent` | Param: `id`; Body: editable fields | `200 { success, message, event }` | `400`, `401`, `403`, `404` |
| `DELETE` | `/api/events/:id` | `protect` | `organizer` (owner), `admin` | — | `eventController.cancelEvent` | Param: `id` | `200 { success, message, event }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/registrations` | `protect` | `student` | — | `registrationController.registerFree` | Body: `eventId` | `201 { success, message, registration }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/registrations/free` | `protect` | `student` | — | `registrationController.registerFree` | Body: `eventId` | `201 { success, message, registration }` | `400`, `401`, `403`, `404` |
| `GET` | `/api/registrations/my-events` | `protect` | `student` | — | `registrationController.getMyEvents` | — | `200 { success, registrations }` | `401`, `403` |
| `PUT` | `/api/registrations/:id/attendance` | `protect` | `organizer` (owner), `admin` | — | `registrationController.markAttendance` | Param: `id`; Body: `attendanceStatus` | `200 { success, message, registration }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/payments/create-order` | `protect` | `student` | — | `paymentController.createOrder` | Body: `eventId` | `201 { success, orderId, amount, currency, key }` | `400`, `401`, `403`, `404` |
| `POST` | `/api/payments/verify` | `protect` | `student` | — | `paymentController.verifyPayment` | Body: `razorpayOrderId, razorpayPaymentId, razorpaySignature, eventId` | `200 { success, message, payment, registration }` | `400`, `401`, `403`, `404`, `500` |
| `GET` | `/api/payments/my-payments` | `protect` | `student` | — | `paymentController.getMyPayments` | — | `200 { success, payments }` | `401`, `403` |
| `GET` | `/api/notifications` | `protect` | Any active user | — | `notificationController.getNotifications` | — | `200 { success, notifications, unreadCount }` | `401`, `403` |
| `PUT` | `/api/notifications/read-all` | `protect` | Any active user | — | `notificationController.markAllAsRead` | — | `200 { success, message }` | `401`, `403` |
| `PUT` | `/api/notifications/:id/read` | `protect` | Any active user | — | `notificationController.markAsRead` | Param: `id` | `200 { success, notification }` | `400`, `401`, `403`, `404` |
| `GET` | `/api/admin/dashboard` | `protect` | `admin` | Router-wide | `adminController.getDashboardMetrics` | — | `200 { success, metrics, recentApprovals, recentPayments }` | `401`, `403` |
| `GET` | `/api/admin/events` | `protect` | `admin` | Router-wide | `adminController.getAdminEvents` | Query: `status, category, search, page, limit` | `200 { success, events, total, totalPages, currentPage }` | `401`, `403` |
| `PUT` | `/api/admin/events/:id/approve` | `protect` | `admin` | Router-wide | `adminController.approveEvent` | Param: `id` | `200 { success, message, event }` | `400`, `401`, `403`, `404` |
| `PUT` | `/api/admin/events/:id/reject` | `protect` | `admin` | Router-wide | `adminController.rejectEvent` | Param: `id`; Body: `reason` | `200 { success, message, event }` | `400`, `401`, `403`, `404` |
| `GET` | `/api/admin/students` | `protect` | `admin` | Router-wide | `adminController.getStudents` | Query: `search, status, page, limit` | `200 { success, students, total }` | `401`, `403` |
| `GET` | `/api/admin/organizers` | `protect` | `admin` | Router-wide | `adminController.getOrganizers` | Query: `search, status, page, limit` | `200 { success, organizers, total }` | `401`, `403` |
| `POST` | `/api/admin/organizers` | `protect` | `admin` | Router-wide | `adminController.createOrganizer` | Body: `name, email, organizationName, contactNumber?, password` | `201 { success, message, organizer }` | `400`, `401`, `403` |
| `PUT` | `/api/admin/users/:id/status` | `protect` | `admin` | Router-wide | `adminController.toggleUserStatus` | Param: `id`; Body: `status` | `200 { success, message, user }` | `400`, `401`, `403`, `404` |
| `GET` | `/api/admin/payments` | `protect` | `admin` | Router-wide | `adminController.getPaymentLedger` | Query: `status, search, page, limit` | `200 { success, payments, total, totalPages, currentPage }` | `401`, `403` |
| `GET` | `/api/admin/reports` | `protect` | `admin` | Router-wide | `adminController.getPlatformReports` | — | `200 { success, summary, categoryBreakdown, departmentActivity }` | `401`, `403` |

> **Route Order Note:** In `eventRoutes.js`, `GET /:id/participants` is declared *before* `GET /:id`, and in `notificationRoutes.js`, `PUT /read-all` is declared *before* `PUT /:id/read`, avoiding route shadowing where `'read-all'` could be treated as an `:id` parameter.

### 7.2 Example Actual Route Call Trace: Student Login

`StudentLoginPage.jsx` submits `{ email, password }` -> `useAuth().login(...)` (`AuthContext.jsx`) -> `authService.login(payload)` -> `api.post('/auth/login', payload)` (`api.js` using `VITE_API_BASE_URL`) -> Express `app.js` -> `authRoutes.js` (`router.post('/login', authLimiter, login)`) -> `authLimiter` checks IP window -> `authController.login` queries `User.findOne(...).select('+password')` -> `user.comparePassword` verifies bcrypt hash -> checks `user.status === 'active'` -> `generateToken(user._id, user.role)` -> returns `200 { success: true, token, user }` -> `AuthContext.persistSession` writes `campusconnect_token` & `campusconnect_user` to `localStorage` and updates React state -> `StudentLoginPage` / `GuestOnlyRoute` navigates to `/student/dashboard`.

---

## CHAPTER 8: AUTHENTICATION — DEEP TECHNICAL EXPLANATION

### 8.1 Registration, Password Storage (`bcryptjs`), and Login

- **Password Storage:** `User.js` declares `password: { type: String, required: true, minlength: 8, select: false }`. Whenever `isModified('password')` is true, the `userSchema.pre('save')` middleware runs `await bcrypt.genSalt(10)` and `this.password = await bcrypt.hash(this.password, salt)`.
- **Password Comparison:** Because `select: false` hides `password` from normal queries (`User.findById`), login handlers explicitly call `.select('+password')` and verify credentials via `userSchema.methods.comparePassword` (`bcrypt.compare(...)`).
- **Response Stripping:** `userSchema.set('toJSON', ...)` deletes `ret.password` and `ret.__v` so hashes are never serialized in JSON responses.

### 8.2 JWT Generation, Payload, Expiration, and Verification

In `server-side/utils/token.js`:
```javascript
export function generateToken(userId, role) {
  return jwt.sign(
    { id: String(userId), role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}
```
- **Payload:** Minimal claims (`{ id, role }`) plus standard `iat` and `exp` claims added by `jsonwebtoken`.
- **Expiration:** Defaults to `'7d'` unless overridden by `JWT_EXPIRES_IN`.
- **Verification:** `verifyToken` verifies HMAC signature and expiry against `JWT_SECRET` (throwing if missing or placeholder).

### 8.3 Client-Side Session Persistence & Backend Request Verification

- **Frontend Storage:** `AuthContext.jsx` persists the token under `campusconnect_token` and serialized user JSON under `campusconnect_user` in `localStorage`. On page load/refresh, `AuthContext` calls `authService.getMe()` (`GET /api/auth/me`) whenever `token` exists so stale cached user profiles are refreshed or cleared on `401`.
- **Outbound Authenticated Requests:** `api.js`'s request interceptor reads `localStorage.getItem('campusconnect_token')` and injects `Authorization: Bearer <token>`.
- **Backend Extraction & `req.user` Population:** `protect` (`authMiddleware.js`) parses `req.headers.authorization` (checking `startsWith('Bearer ')`), calls `verifyToken(token)`, runs `await User.findById(decoded.id).select('-password')`, rejects missing users (`401`) or deactivated users (`user.status !== 'active'` -> `403`), and assigns `req.user = user`.
- **Logout Behavior & Current Limitation:** `POST /api/auth/logout` returns `{ success: true, message: 'Logged out successfully.' }` and `AuthContext.logout()` deletes `campusconnect_token` / `campusconnect_user` from `localStorage`. Because JWTs are stateless and there is **no server-side token blocklist/revocation store**, a copied token technically remains cryptographically valid until expiration unless the user's `status` is changed to `'deactivated'` in MongoDB (which `protect` blocks immediately on every request!).

### 8.4 Authentication & Session Validation Flow Diagram

```mermaid
sequenceDiagram
    participant C as React AuthContext + api.js
    participant R as Express authRoutes / protect
    participant T as utils/token.js
    participant DB as MongoDB User Collection

    Note over C,DB: 1. Login / Signup Phase
    C->>R: POST /api/auth/login { email, password }
    R->>DB: User.findOne({ email }).select('+password')
    DB-->>R: User doc with bcrypt hash
    R->>R: user.comparePassword(password) & check status === 'active'
    R->>T: generateToken(user._id, user.role)
    T-->>R: Signed JWT (7d)
    R-->>C: 200 { success: true, token, user }
    C->>C: Save token & user in localStorage

    Note over C,DB: 2. Subsequent Protected API Request
    C->>R: GET /api/registrations/my-events + Header Authorization Bearer JWT
    R->>T: verifyToken(token)
    T-->>R: Decoded { id, role, iat, exp }
    R->>DB: User.findById(decoded.id).select('-password')
    DB-->>R: Current User document
    R->>R: Check user exists (else 401) & status === 'active' (else 403)
    R->>R: Attach req.user -> next() -> authorize('student') -> getMyEvents
```

---

## CHAPTER 9: ROLE-BASED ACCESS CONTROL

### 9.1 Role Storage & Assignment

The `User` schema (`User.js`) defines `role: { type: String, enum: ['student', 'organizer', 'admin'], default: 'student', required: true, index: true }`. Roles are assigned **strictly on the server**:
- **Student:** Created only via `POST /api/auth/register` where `authController.register` explicitly assigns `role: 'student'`.
- **Organizer:** Created only by an authenticated Admin via `POST /api/admin/organizers` (`createOrganizer`). Self-registration as an organizer is intentionally absent.
- **Administrator:** Provisioned exclusively by `seeds/adminSeed.js` (`seedAdmin()`) using `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### 9.2 Authentication vs. Authorization in CampusConnect

- **Authentication (`protect`):** Confirms *identity & active status* ("Are you an active user holding a valid signed token?"). All logged-in users share `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/logout`, and `/api/notifications/*`.
- **Authorization (`authorize(...allowedRoles)` + Ownership checks):** Confirms *permission* ("Does your `req.user.role` permit this endpoint, and do you own this resource?"):
  - *Router-wide Admin wall:* `adminRoutes.js` declares `router.use(protect, authorize('admin'))` so any student or organizer token calling `/api/admin/*` immediately receives `403 Forbidden`: `"Access denied. Role 'student' is not permitted to access this resource."`.
  - *Organizer-only vs Student-only separation:* `registrationRoutes.js` and `paymentRoutes.js` enforce `authorize('student')` on booking/payment endpoints, blocking Organizers/Admins from student registration flows. Conversely, `eventRoutes.js` restricts `POST/PUT/DELETE` to `authorize('organizer', 'admin')`.
  - *Horizontal Ownership Checks inside Controllers:* Even within the `'organizer'` role, `updateEvent`, `cancelEvent`, `getEventParticipants`, and `markAttendance` check `isOwner = String(event.organizer) === String(req.user._id)` so Organizer A cannot modify or view participants for Organizer B's event (`403 Forbidden`), while `'admin'` overrides ownership (`isAdmin || isOwner`).
  - *Frontend Route Guards (`protectedRoute.jsx`):* `ProtectedRoute` inspects `useAuth()` (`user?.role`) and redirects unauthorized roles to `getDashboardPathByRole(user?.role)` so UI navigation aligns with API permissions—while backend middleware remains the true security boundary.

---

## CHAPTER 10: DATABASE AND MONGOOSE

MongoDB stores CampusConnect data as BSON documents across five collections, accessed cleanly through Mongoose ODM schemas (`server-side/models/*.js`). Controllers pass queries/aggregations to Mongoose models, which enforce schema validation rules, run lifecycle hooks, manage `ObjectId` references (`ref`), execute `.populate()` joins, and sanitize JSON via `toJSON`.

### 10.1 Detailed Schema Specifications

#### 1. `User` (`users`) — `server-side/models/User.js`
| Field | Type | Required / Constraints / Default | Index |
| :--- | :--- | :--- | :--- |
| `name` | String | `required`, `trim`, `minlength: 2`, `maxlength: 100` | — |
| `email` | String | `required`, `unique`, `lowercase`, `trim`, regex email | `index: true`, unique |
| `enrollmentNumber` | String | `trim`, setter converts blank string to `undefined`, regex `^[A-Za-z0-9-]{4,24}$` | `sparse: true`, `unique: true` |
| `department` | String | `trim`, default `''` | — |
| `semester` | Number | `min: 1`, `max: 12` | — |
| `contactNumber` | String | `trim`, default `''` | — |
| `password` | String | `required`, `minlength: 8`, `select: false` | — |
| `role` | String | `enum: ['student', 'organizer', 'admin']`, default `'student'`, `required` | `index: true` |
| `organizationName` | String | `trim`, default `''` | — |
| `status` | String | `enum: ['active', 'deactivated']`, default `'active'` | `index: true` |
| `createdAt`, `updatedAt` | Date | Auto-managed via `{ timestamps: true }` | — |

- **Hooks & Methods:** `pre('save')` hashes `password` with `bcryptjs` (salt rounds `10`); `comparePassword(candidate)`; `toJSON` deletes `password` and `__v`.
- **Why `sparse: true` + `set` on `enrollmentNumber`?** Organizers and Admins don't have student enrollment numbers; converting empty strings to `undefined` prevents MongoDB unique index collisions (`null` vs multiple non-student accounts).

#### 2. `Event` (`events`) — `server-side/models/Event.js`
| Field | Type | Required / Constraints / Default | Index |
| :--- | :--- | :--- | :--- |
| `title` | String | `required`, `trim`, `maxlength: 150` | text index |
| `description` | String | `required`, `trim` | text index |
| `category` | String | `required`, `enum: ['Technical', 'Cultural', 'Sports', 'Academic', 'Workshop', 'Seminar', 'Other']` | `index: true` |
| `image` | String | `required`, `trim` | — |
| `date` | Date | `required` | `index: true`, `{ status: 1, date: 1 }` |
| `startTime` | String | `required`, `trim` | — |
| `endTime` | String | `required`, `trim` | — |
| `venue` | String | `required`, `trim` | text index |
| `registrationDeadline` | Date | `required` | — |
| `fee` | Number | `required`, `min: 0`, default `0` | — |
| `capacity` | Number | `required`, `min: 1` | — |
| `organizer` | ObjectId | `ref: 'User'`, `required` | `index: true` |
| `status` | String | `enum: ['pending', 'published', 'rejected', 'cancelled', 'completed']`, default `'pending'` | `index: true`, `{ status: 1, date: 1 }` |
| `rejectionReason` | String | `trim`, default `null` | — |
| `registeredCount` | Number | default `0`, `min: 0` | — |

- **Indexes:** Text index `{ title: 'text', venue: 'text', description: 'text' }` and compound `{ status: 1, date: 1 }`; `toJSON` strips `__v`.

#### 3. `Registration` (`registrations`) — `server-side/models/Registration.js`
| Field | Type | Required / Constraints / Default | Index |
| :--- | :--- | :--- | :--- |
| `student` | ObjectId | `ref: 'User'`, `required` | `{ student: 1, event: 1 }` unique |
| `event` | ObjectId | `ref: 'Event'`, `required` | `{ student: 1, event: 1 }` unique |
| `registrationStatus` | String | `enum: ['confirmed', 'cancelled']`, default `'confirmed'` | — |
| `paymentStatus` | String | `required`, `enum: ['free', 'pending', 'successful', 'failed']` | — |
| `payment` | ObjectId | `ref: 'Payment'`, default `null` | — |
| `attendanceStatus` | String | `enum: ['unmarked', 'present', 'absent']`, default `'unmarked'` | `index: true` |
| `attendedAt` | Date | default `null` | — |
| `registrationDate` | Date | default `Date.now` | — |

- **Critical Compound Unique Index:** `registrationSchema.index({ student: 1, event: 1 }, { unique: true })` enforces one registration document per `(student, event)` pair at the MongoDB engine level even under concurrent requests.

#### 4. `Payment` (`payments`) — `server-side/models/Payment.js`
| Field | Type | Required / Constraints / Default | Index |
| :--- | :--- | :--- | :--- |
| `student` | ObjectId | `ref: 'User'`, `required` | `index: true` |
| `event` | ObjectId | `ref: 'Event'`, `required` | `index: true` |
| `registration` | ObjectId | `ref: 'Registration'`, default `null` | — |
| `razorpayOrderId` | String | `required`, `unique` | `index: true`, unique |
| `razorpayPaymentId` | String | default `null` | `index: true` |
| `razorpaySignature` | String | default `null` | — |
| `amount` | Number | `required`, `min: 0` | — |
| `currency` | String | default `'INR'`, `uppercase: true` | — |
| `status` | String | `enum: ['pending', 'successful', 'failed']`, default `'pending'` | `index: true` |
| `failureReason` | String | default `null` | — |

#### 5. `Notification` (`notifications`) — `server-side/models/Notification.js`
| Field | Type | Required / Constraints / Default | Index |
| :--- | :--- | :--- | :--- |
| `user` | ObjectId | `ref: 'User'`, `required` | `{ user: 1, read: 1, createdAt: -1 }` |
| `title` | String | `required`, `trim` | — |
| `message` | String | `required`, `trim` | — |
| `type` | String | `required`, `enum: ['registration_confirmation', 'payment_confirmation', 'event_approved', 'event_rejected', 'event_updated', 'event_cancelled', 'reminder']` | — |
| `relatedEvent` | ObjectId | `ref: 'Event'`, default `null` | — |
| `read` | Boolean | default `false` | `index: true`, compound unread index |

### 10.2 Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ EVENT : "organizes (organizer)"
    USER ||--o{ REGISTRATION : "books (student)"
    USER ||--o{ PAYMENT : "pays (student)"
    USER ||--o{ NOTIFICATION : "receives (user)"
    EVENT ||--o{ REGISTRATION : "tracks"
    EVENT ||--o{ PAYMENT : "collects for"
    EVENT ||--o{ NOTIFICATION : "referenced by"
    PAYMENT ||--o| REGISTRATION : "links to"

    USER {
        ObjectId _id
        string name
        string email
        string enrollmentNumber
        string department
        number semester
        string contactNumber
        string password
        string role
        string organizationName
        string status
    }

    EVENT {
        ObjectId _id
        string title
        string description
        string category
        string image
        date date
        string startTime
        string endTime
        string venue
        date registrationDeadline
        number fee
        number capacity
        ObjectId organizer
        string status
        string rejectionReason
        number registeredCount
    }

    REGISTRATION {
        ObjectId _id
        ObjectId student
        ObjectId event
        string registrationStatus
        string paymentStatus
        ObjectId payment
        string attendanceStatus
        date attendedAt
        date registrationDate
    }

    PAYMENT {
        ObjectId _id
        ObjectId student
        ObjectId event
        ObjectId registration
        string razorpayOrderId
        string razorpayPaymentId
        string razorpaySignature
        number amount
        string currency
        string status
        string failureReason
    }

    NOTIFICATION {
        ObjectId _id
        ObjectId user
        string title
        string message
        string type
        ObjectId relatedEvent
        boolean read
    }
```

---

## CHAPTER 11: EVENT MANAGEMENT FLOW

### 11.1 Complete Event Lifecycle & Status Transitions

The `Event` model (`server-side/models/Event.js`) defines five valid states in `EVENT_STATUSES`:
- `'pending'` (default when an **Organizer** submits `POST /api/events`)
- `'published'` (set immediately when an **Admin** creates an event, or when an Admin approves a pending event via `PUT /api/admin/events/:id/approve`)
- `'rejected'` (set by Admin via `PUT /api/admin/events/:id/reject` alongside non-empty `rejectionReason`)
- `'cancelled'` (set by owning Organizer or Admin via `DELETE /api/events/:id`)
- `'completed'` (defined in schema enum and counted alongside `'published'` in `getPlatformReports`, though no automated cron or dedicated API endpoint currently auto-transitions `'published'` events to `'completed'` after `event.date` passes)

```mermaid
flowchart TD
    OrgCreate["Organizer submits CreateEventPage form - POST /api/events"] --> StatusPending["DB Status: 'pending' - hidden from public GET /api/events"]
    AdminCreate["Admin submits POST /api/events"] --> StatusPub["DB Status: 'published'<br/>(Visible in ExploreEventsPage)"]

    StatusPending --> AdminReview{"Admin Reviews on /admin/approvals"}
    AdminReview -- "PUT /api/admin/events/:id/approve" --> StatusPub
    StatusPub --> OrgAlertApprove["Notification ('event_approved') sent to Organizer"]

    AdminReview -- "PUT /api/admin/events/:id/reject + reason" --> StatusRej["DB Status: 'rejected'<br/>rejectionReason stored"]
    StatusRej --> OrgAlertRej["Notification ('event_rejected') sent to Organizer"]
    StatusRej -- "Organizer edits via PUT /api/events/:id" --> StatusPending

    StatusPub -- "Organizer/Admin edits via PUT /api/events/:id" --> NotifyUpdate["Bulk 'event_updated' alerts to confirmed students"]
    StatusPub -- "Organizer/Admin cancels via DELETE /api/events/:id" --> StatusCan["DB Status: 'cancelled'"]
    StatusPending -- "Organizer/Admin cancels via DELETE /api/events/:id" --> StatusCan
    StatusCan --> NotifyCancel["Bulk 'event_cancelled' alerts to confirmed students"]
```

### 11.2 Step-by-Step Verification Across Files

1. **Creation (`CreateEventPage.jsx` -> `eventService.createEvent` -> `eventRoutes.js` `POST /` -> `protect` + `authorize('organizer', 'admin')` -> `eventController.createEvent`):**
   - Frontend validates required strings, future `date`, `registrationDeadline <= date`, integer `capacity >= 1`, `fee >= 0`, and renders a live `EventCard` preview as the user types.
   - Backend (`createEvent`) independently re-validates all fields, converts date-only inputs via `parseDateValue(..., { endOfDayIfDateOnly: true })`, assigns `status = req.user.role === 'admin' ? 'published' : 'pending'`, and saves via `Event.create(...)`.
2. **Moderation (`EventApprovalsPage.jsx` / `AdminDashboardPage.jsx` -> `adminService.approveEvent` / `rejectEvent` -> `adminRoutes.js` -> `adminController`):**
   - `approveEvent` updates `status = 'published'`, clears `rejectionReason`, and triggers `'event_approved'` to `event.organizer`.
   - `rejectEvent` requires non-empty `reason`/`rejectionReason`, stores `status = 'rejected'` and `rejectionReason`, and triggers `'event_rejected'`.
3. **Public & Student Discovery (`ExploreEventsPage.jsx` -> `eventService.getEvents` -> `GET /api/events` [`optionalAuth`] -> `eventController.getEvents`):**
   - Unless `?organizer=me` is requested by an authenticated `organizer`/`admin`, `filter.status = 'published'` is enforced unconditionally.
   - `GET /api/events/:id` similarly returns `403` to public visitors/students if `status` is `'pending'` or `'rejected'`.
4. **Updating & Resubmitting (`CreateEventPage.jsx?edit=:id` -> `PUT /api/events/:id` -> `eventController.updateEvent`):**
   - Enforces `isAdmin || isOwner`, forbids editing `'cancelled'`/`'completed'` events, blocks reducing `capacity` below `event.registeredCount`, resets `'rejected'` -> `'pending'` when edited by an organizer (preventing self-approval bypass), and sends `'event_updated'` bulk alerts to all confirmed students if `wasPublished` is true.
5. **Cancellation (`ManageEventsPage.jsx` -> `DELETE /api/events/:id` -> `eventController.cancelEvent`):**
   - Sets `event.status = 'cancelled'` (preserving referential integrity with existing `Registration`/`Payment` records) and notifies confirmed attendees with `'event_cancelled'`.

---

## CHAPTER 12: REGISTRATION SYSTEM

### 12.1 How Registration Works (`RegistrationModal.jsx` + `registrationController.js`)

CampusConnect cleanly splits registration into **Free Events** (`fee <= 0`) and **Paid Events** (`fee > 0`), both driven from `RegistrationModal.jsx` on `EventDetailsPage.jsx` (`Protected` checks inside button UX + backend RBAC):

1. **Pre-Validation in UI (`EventDetailsPage.jsx`):** Checks `isAuthenticated`, `user?.role === 'student'`, `!isRegistered`, `!isSoldOut` (`registeredCount >= capacity`), `event.status === 'published'`, and `new Date(event.registrationDeadline) >= now`.
2. **Free Event Flow (`POST /api/registrations` or alias `POST /api/registrations/free`):**
   - Guarded by `protect, authorize('student')`. Only students can register.
   - `registrationController.registerFree` verifies: valid ObjectId -> event exists -> `event.status === 'published'` -> `fee <= 0` -> deadline not passed -> `Registration.exists(...)` returns false.
   - **Atomic Capacity Reservation:**
     ```javascript
     const updatedEvent = await Event.findOneAndUpdate(
       {
         _id: event._id,
         status: 'published',
         $expr: { $lt: ['$registeredCount', '$capacity'] },
       },
       { $inc: { registeredCount: 1 } },
       { new: true }
     );
     ```
     Because MongoDB performs find-and-modify atomically on a single document, two students competing for the final seat cannot both increment `registeredCount` beyond `capacity`.
   - **Duplicate Prevention & Rollback Compensation:** Next, `Registration.create({ student, event, registrationStatus: 'confirmed', paymentStatus: 'free', attendanceStatus: 'unmarked' })` runs. The `{ student: 1, event: 1 }` unique index prevents double entries at the database layer. If `Registration.create` throws (`11000` or any error), `catch` checks `if (seatReserved && eventId)` and rolls back capacity via `Event.findByIdAndUpdate(eventId, { $inc: { registeredCount: -1 } })`.
3. **Paid Event Flow:** Driven by `createOrder` -> Razorpay Checkout -> `verifyPayment` (detailed in Chapter 13), producing a `Registration` with `paymentStatus: 'successful'` and `payment: payment._id`.
4. **Student Tracking (`MyRegistrationsPage.jsx` -> `GET /api/registrations/my-events`):** Fetches student's registrations populated with `event`, `event.organizer`, and `payment`.

### 12.2 Attendance Tracking & Admin Visibility

- **Organizer Participant Management (`ParticipantsAttendancePage.jsx`):** Calls `GET /api/events/:id/participants` (`protect, authorize('organizer', 'admin')` + ownership check `isAdmin || isOwner`) to retrieve confirmed `Registration` documents populated with `student` (`name`, `email`, `enrollmentNumber`, `department`, `semester`) plus computed `{ totalRegistered, totalPresent, totalAbsent, unmarked }`.
- **Marking Attendance (`PUT /api/registrations/:id/attendance`):** Accepts `'present'` or `'absent'`, checks event ownership (`isAdmin || isOwner`), ensures `registrationStatus === 'confirmed'`, sets `attendanceStatus`, and records `attendedAt = new Date()` when `'present'` (or `null` when `'absent'`).
- **Admin Visibility:** Administrators see total confirmed registrations in `GET /api/admin/dashboard`, per-student registration counts in `GET /api/admin/students`, and attendance turnout metrics grouped by department in `GET /api/admin/reports`.
- **Implemented Limitation:** There is no student self-service "Unregister / Cancel My Registration" endpoint implemented; similarly, cancelling an event updates `Event.status = 'cancelled'` and alerts attendees rather than mutating individual `Registration.registrationStatus` records.

---

## CHAPTER 13: RAZORPAY PAYMENT INTEGRATION

### 13.1 Why Razorpay & How Integration Works

Razorpay supports INR payments (`amount` in paise), hosted Checkout modals (`checkout.js`), and server-verified HMAC-SHA256 signatures without the application handling raw card/UPI credentials.

```mermaid
sequenceDiagram
    autonumber
    participant StudentUI as RegistrationModal.jsx
    participant API as paymentController.js
    participant RZP as Razorpay Orders API / Checkout
    participant DB as MongoDB (Payment, Event, Registration)

    StudentUI->>API: POST /api/payments/create-order { eventId }
    API->>DB: Validate Event (published, fee > 0, seats > 0, deadline OK, no duplicate)
    API->>RZP: getRazorpayClient().orders.create({ amount: fee*100, currency: 'INR' })
    RZP-->>API: { id: order_..., amount, currency }
    API->>DB: Payment.create({ razorpayOrderId, status: 'pending', amount })
    API-->>StudentUI: 201 { orderId, amount, currency, key: RAZORPAY_KEY_ID }

    StudentUI->>RZP: Load checkout.js & open window.Razorpay(options)
    RZP-->>StudentUI: handler({ razorpay_order_id, razorpay_payment_id, razorpay_signature })

    StudentUI->>API: POST /api/payments/verify { razorpayOrderId, razorpayPaymentId, razorpaySignature, eventId }
    API->>DB: Payment.findOne({ razorpayOrderId }) + verify student/event match
    API->>API: Compute HMAC-SHA256(orderId + '|' + paymentId, RAZORPAY_KEY_SECRET)
    API->>API: Compare via crypto.timingSafeEqual
    alt Invalid Signature
        API->>DB: Save Payment { status: 'failed', failureReason: 'HMAC-SHA256 signature mismatch' }
        API-->>StudentUI: 400 Verification Failed (No Registration created)
    else Valid Signature
        API->>DB: Atomic Event seat reservation ($expr registeredCount < capacity)
        API->>DB: Registration.create({ paymentStatus: 'successful', payment: payment._id })
        API->>DB: Update Payment { status: 'successful', registration, razorpayPaymentId, razorpaySignature }
        API->>DB: Create payment_confirmation & registration_confirmation Notifications
        API-->>StudentUI: 200 { success: true, payment, registration }
    end
```

### 13.2 Security & Idempotency Details in `paymentController.js`

- **Server-Computed Price (`createOrder`):** The browser sends only `{ eventId }`—never an amount or price! `paymentController` reads `event.fee` directly from MongoDB and computes `amountInPaise = Math.round(feeInr * 100)`.
- **Secret Isolation:** `RAZORPAY_KEY_SECRET` exists solely in `server-side/.env` (used by `config/razorpay.js` and `verifyPayment`). Frontend receives only the public key (`VITE_RAZORPAY_KEY_ID` or `orderData.key`).
- **Timing-Safe Signature Comparison:** `verifyPayment` hashes `${razorpayOrderId}|${razorpayPaymentId}` using `crypto.createHmac('sha256', keySecret).digest('hex')` and compares UTF-8 buffers with `crypto.timingSafeEqual(expectedBuffer, providedBuffer)` (avoiding timing side channels).
- **Order Ownership & Event Binding:** Checks `String(payment.student) === String(req.user._id)` (`403`) and `String(payment.event) === String(eventId)` (`400`), preventing cross-user or cross-event signature replay.
- **Idempotency:** If `/api/payments/verify` is called twice for an already verified order (`payment.status === 'successful' && payment.registration`), it returns `200` with the existing `payment` and `registration` without deducting a second seat.
- **Race-Condition Capacity Exhaustion:** Seat count is incremented inside `verifyPayment` after signature validation. If the event filled up while the student was inside Checkout, `Payment` is saved as `'failed'` (`failureReason: 'Event reached capacity or is unavailable prior to capture'`) and no `Registration` is created.

### 13.3 What Is NOT Implemented Yet (Honest Limitations)
1. **No Razorpay Webhook Endpoint:** There is no `/api/payments/webhook` endpoint validating `x-razorpay-signature` webhook events (`payment.captured`, `payment.failed`). If a student completes UPI/card payment in Razorpay and loses internet or closes the tab *before* the Checkout `handler` calls `POST /api/payments/verify`, the local `Payment` record stays `'pending'` until reconciled manually.
2. **No Automated Refund Trigger:** Neither cancelling an event nor failing post-capture seat allocation automatically invokes Razorpay's Refunds API.
3. **Note on UI Fallback:** `RegistrationModal.jsx` requires live backend APIs and never simulates fake Razorpay payments offline.

---

## CHAPTER 14: NOTIFICATION SYSTEM

### 14.1 Data Model & Service Design

`server-side/models/Notification.js` defines user alerts with compound indexing `{ user: 1, read: 1, createdAt: -1 }` and 7 enum values in `NOTIFICATION_TYPES`:
`registration_confirmation`, `payment_confirmation`, `event_approved`, `event_rejected`, `event_updated`, `event_cancelled`, `reminder`.
*(Note: `'reminder'` exists in `NOTIFICATION_TYPES` for future scheduling, though no background cron or trigger currently dispatches reminder notifications.)*

`server-side/services/notificationService.js` provides:
- `createNotification({ userId, title, message, type, relatedEventId })` — single document creation (`Notification.create`).
- `createBulkNotifications(userIds, { title, message, type, relatedEventId })` — deduplicates IDs with `new Set(...)` and batch inserts with `Notification.insertMany(docs, { ordered: false })`.

### 14.2 Which Actions Trigger Notifications

| Trigger Action | Controller & Function | Notification `type` | Recipient(s) |
| :--- | :--- | :--- | :--- |
| Free event registration | `registrationController.registerFree` | `registration_confirmation` | Authenticated student |
| Paid event verified | `paymentController.verifyPayment` | `payment_confirmation` & `registration_confirmation` | Authenticated student |
| Admin approves event | `adminController.approveEvent` | `event_approved` | `event.organizer` |
| Admin rejects event | `adminController.rejectEvent` | `event_rejected` | `event.organizer` (includes feedback `reason`) |
| Published event updated | `eventController.updateEvent` | `event_updated` | All confirmed `Registration` students |
| Event cancelled | `eventController.cancelEvent` | `event_cancelled` | All confirmed `Registration` students |

All notification writes in controllers append `.catch(() => {})` so a transient notification error never aborts a completed registration, payment verification, or event update.

### 14.3 Fetching, Unread State & Frontend Integration

- **Backend:** `GET /api/notifications` (`protect`) returns the 50 newest notifications (`sort({ createdAt: -1 }).limit(50)`) plus `unreadCount` (`countDocuments({ user: req.user._id, read: false })`). `PUT /api/notifications/:id/read` uses `{ _id: id, user: req.user._id }` to guarantee ownership, and `PUT /api/notifications/read-all` executes `Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } })`.
- **Frontend:** `NotificationContext.jsx` loads notifications automatically when `isAuthenticated` flips true, computes `unreadCount` via `useMemo`, exposes `unreadCount` to `DashboardLayout` -> `Navbar` (bell badge), renders full filtering (`NotificationsPage.jsx`), performs optimistic updates on click, and offers `refreshNotifications()` (triggered inside `RegistrationModal` immediately after registration!). Notice in `Sidebar.jsx`, Organizer/Admin dashboards currently share the `Navbar` notification bell while the dedicated `/student/notifications` page route is scoped under Student routes.

---

## CHAPTER 15: ADMIN CONTROL CENTER

Every administrative screen shares the `protect, authorize('admin')` middleware applied globally at the top of `server-side/routes/adminRoutes.js` (`router.use(protect, authorize('admin'))`). Notice also that all methods in `client-side/src/services/adminService.js` call `rethrowIfServerResponded(err)`—re-throwing real 4xx/5xx API errors while falling back to in-memory preview datasets *only* if the backend server is unreachable offline.

### Module-by-Module Full-Stack Flow

1. **Dashboard Metrics (`AdminDashboardPage.jsx`)**
   `AdminDashboardPage` mounts -> `adminService.getDashboardMetrics()` -> `GET /api/admin/dashboard` -> `protect` + `authorize('admin')` -> `adminController.getDashboardMetrics` (`Promise.all` counting students, active/total organizers, total/published/pending events, confirmed registrations, successful payments, `Payment.aggregate` total revenue, 5 recent pending events, 5 recent successful payments) -> JSON `{ metrics, recentApprovals, recentPayments }` -> renders 6 KPI `MetricCard`s, inline Clearance Queue table (with Review/Approve/Reject modals), and Live Payment Stream.
2. **Event Approvals & Rejections (`EventApprovalsPage.jsx` & `AdminDashboardPage.jsx`)**
   - Load list: `adminService.getEvents({ status, category, search })` -> `GET /api/admin/events` -> `getAdminEvents` -> populates organizer details & returns paginated events.
   - Approve: ConfirmDialog -> `adminService.approveEvent(id)` -> `PUT /api/admin/events/:id/approve` -> `approveEvent` updates `Event.status = 'published'`, clears `rejectionReason`, notifies organizer -> UI moves/updates event badge.
   - Reject: Modal requiring non-empty `rejectionReason` -> `adminService.rejectEvent(id, reason)` -> `PUT /api/admin/events/:id/reject` -> `rejectEvent` saves `status = 'rejected'` + `rejectionReason`, alerts organizer -> UI updates event status.
3. **Student & Organizer User Management (`UserManagementPage.jsx`)**
   - Directories: Calls `adminService.getStudents()` (`GET /api/admin/students`) and `adminService.getOrganizers()` (`GET /api/admin/organizers`); backend runs `Registration.aggregate` / `Event.aggregate` to attach `registrationsCount` / `eventsCount` and strips `password` + `__v`.
   - Provision Organizer: Modal form validates name, institutional email, `organizationName`, password (>= 8 chars on backend) -> `adminService.createOrganizer(payload)` -> `POST /api/admin/organizers` -> `createOrganizer` hashes password via `User.create({ ..., role: 'organizer' })` -> returns `201` organizer prepended to UI directory.
   - User Activation/Suspension: `ConfirmDialog` -> `adminService.toggleUserStatus(id, targetStatus)` -> `PUT /api/admin/users/:id/status` -> `toggleUserStatus` blocks self-deactivation (`400`) and editing another Admin (`403`), saves `status: 'active' | 'deactivated'` -> subsequent API calls by that user immediately fail in `protect` (`403`).
4. **Payment Ledger (`PaymentRecordsPage.jsx`)**
   `adminService.getPaymentLedger(params)` -> `GET /api/admin/payments` -> `getPaymentLedger` (supports status filter and regex search across payment/order IDs, matched students, matched events) -> renders financial summary & table; `handleExportCsv()` generates client-side CSV download (`CampusConnect_Razorpay_Ledger_<timestamp>.csv`).
5. **Campus Reports (`AdminReportsPage.jsx`)**
   `adminService.getPlatformReports()` -> `GET /api/admin/reports` -> `getPlatformReports` computes global turnout rate (empty-safe 0% check when 0 registrations), `categoryBreakdown` (joining `Event` and `Payment` via `$lookup`), and `departmentActivity` (`Registration` `$lookup` on `User` department) -> renders analytics tables + browser print button (`window.print()`).

---

## CHAPTER 16: SECURITY IMPLEMENTATION

### 16.1 Implemented Security Measures

1. **Password Hashing & Sanitization (`User.js`):** Passwords hashed using `bcryptjs` with salt cost `10` inside `pre('save')`, excluded by default via `select: false`, and stripped in `toJSON`.
2. **JWT Verification & Live Account Status Check (`utils/token.js`, `authMiddleware.js`):** Every protected request verifies the token signature and queries MongoDB (`User.findById`) to verify the user exists and has `status === 'active'`—meaning suspended users lose API access immediately.
3. **Role-Based & Ownership Authorization (`roleMiddleware.js`, controllers):** Multi-layer checks (`authorize(...roles)` at routes + `String(event.organizer) === String(req.user._id)` inside `eventController` and `registrationController`), blocking cross-organizer tampering (`403`).
4. **Privilege Escalation Prevention (`authController.js`, `adminController.js`):** Public `/register` hardcodes `role: 'student'`; `/institutional-login` rejects students; `updateProfile` ignores `role`, `status`, `email`, `enrollmentNumber`; `toggleUserStatus` prevents self-deactivation and modifying other admins.
5. **Input & NoSQL Query Safety (`controllers/*.js`, `models/*.js`):** Strict `mongoose.Types.ObjectId.isValid()` checks (`400` before querying), explicit query/update field extraction (never passing raw `req.body` directly into `findByIdAndUpdate`), `escapeRegex()` escaping user search inputs against regex injection, and Mongoose schema enums/regex constraints.
6. **CORS Allowlist (`app.js`):** `cors` inspects `origin` against comma-separated `CLIENT_URL` origins and returns `403` for disallowed browser origins.
7. **HTTP Security Headers & Body Limits (`app.js`):** `helmet()` applies protective HTTP headers; `express.json({ limit: '2mb' })` prevents oversized payload exhaustion.
8. **Auth Rate Limiting (`rateLimiter.js`):** `authLimiter` restricts `/register`, `/login`, and `/institutional-login` to `30` attempts per 15-minute window per IP.
9. **Safe Error Formatting (`errorMiddleware.js`):** Normalizes database/JWT errors cleanly without leaking internal stack traces when `NODE_ENV !== 'development'`.
10. **Secret Isolation & Payment Security (`config/razorpay.js`, `paymentController.js`, Vite `.env`):** `JWT_SECRET`, `MONGO_URI`, `ADMIN_PASSWORD`, and `RAZORPAY_KEY_SECRET` never touch `client-side/`; Razorpay payment confirmation relies exclusively on server-computed order fees and `crypto.timingSafeEqual` HMAC-SHA256 verification.

### 16.2 Potential Security Improvements (Honest Assessment)

CampusConnect has solid security foundations for an academic/production MVP, **not** zero residual risk. Potential improvements include:
1. **Reverse Proxy IP Trust (`app.set('trust proxy', 1)`):** `app.js` does not currently configure Express `trust proxy`. Behind reverse proxies like Render/Cloudflare, `req.ip` used by `authLimiter` may reflect proxy IPs rather than true client `X-Forwarded-For` IPs.
2. **JWT Revocation / Refresh Tokens:** `POST /api/auth/logout` is stateless; leaked tokens stay valid up to `JWT_EXPIRES_IN` (`7d`) unless the user's account is deactivated. Implementing short-lived access tokens + refresh token rotation or a Redis token revocation list would close that window.
3. **Token Storage (`localStorage` vs `HttpOnly` Cookie):** Storing `campusconnect_token` in `localStorage` simplifies cross-domain Vercel-to-Render deployment, but exposes the JWT if an XSS vulnerability ever existed. Switching to `HttpOnly; SameSite` cookies reduces token theft risk.
4. **In-Memory Rate Limit Scope:** `authLimiter` uses `express-rate-limit`'s default memory store (single-process only; not shared across multiple server replicas) and only covers `/api/auth` routes.
5. **Razorpay Webhooks & Reconciliation:** Adding a signed server-to-server Razorpay webhook route would protect against dropped client network callbacks after card/UPI capture.
6. **Express Mongo Sanitization:** Controllers whitelist fields explicitly, though adding global `$`-key stripping (such as `express-mongo-sanitize` carefully configured) or Zod/Joi schema middleware would provide defense-in-depth for query objects.
7. **Server-Side Banner Validation / Object Storage:** `Event.image` accepts arbitrary URL strings/data URIs rather than enforcing uploaded files via signed cloud storage (S3/Cloudinary) or strict URL allowlists.

---

## CHAPTER 17: ENVIRONMENT VARIABLES AND CONFIGURATION

### 17.1 Server vs. Client Variables

Backend configuration loads via `import 'dotenv/config'` at line 1 of `server-side/server.js`. Frontend build/dev configuration relies on Vite's `import.meta.env.VITE_*` injection at bundle time.

- **Note on `.env.example`:** Although root `.gitignore` includes `!.env.example`, no `.env.example` template files currently exist in `server-side/` or `client-side/`. All local secrets reside strictly inside gitignored `server-side/.env` and `client-side/.env` files.

#### `server-side/.env` (Private Server Secrets)
| Variable | Purpose & Code Consumer |
| :--- | :--- |
| `PORT` | TCP port bound by `app.listen(PORT)` in `server.js` (defaults to `5000` if unset; `5001` in typical local setup) |
| `NODE_ENV` | `'development' \| 'production' \| 'test'` (controls `morgan`, `authLimiter.skip`, `errorHandler` stack visibility) |
| `CLIENT_URL` | Comma-separated allowed browser origins for `cors()` in `app.js` (defaults to `http://localhost:5173`) |
| `MONGO_URI` | MongoDB connection string validated in `config/db.js` (rejects `<username>`/`<cluster>` placeholders) |
| `JWT_SECRET` | Secret key read by `utils/token.js` to sign/verify JWT signatures |
| `JWT_EXPIRES_IN` | Token expiration string read by `generateToken` (defaults to `'7d'`) |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID read by `config/razorpay.js` & returned in `createOrder` |
| `RAZORPAY_KEY_SECRET` | Razorpay secret used for Orders API calls & HMAC-SHA256 verification in `verifyPayment` |
| `ADMIN_NAME` | Root admin display name consumed by `seeds/adminSeed.js` |
| `ADMIN_EMAIL` | Root admin email consumed by `seeds/adminSeed.js` |
| `ADMIN_PASSWORD` | Root admin password (>= 8 chars) consumed by `seeds/adminSeed.js` |

#### `client-side/.env` (Public Browser Config)
| Variable | Purpose & Code Consumer |
| :--- | :--- |
| `VITE_API_BASE_URL` | Base URL read by `client-side/src/services/api.js` (`import.meta.env.VITE_API_BASE_URL \|\| 'http://localhost:5001/api'`) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Key ID fallback passed to Checkout modal in `RegistrationModal.jsx` |

### 17.2 Why `VITE_` Prefix & Secret Isolation Matter

Vite statically replaces `import.meta.env.VITE_*` references into compiled JavaScript files under `client-side/dist/assets/*.js` shipped directly to anyone visiting the website. Because of this:
- Variables prefixed with `VITE_` are **public configuration**, never secrets (`VITE_API_BASE_URL` and `VITE_RAZORPAY_KEY_ID` are safe for browsers).
- `MONGO_URI`, `JWT_SECRET`, `RAZORPAY_KEY_SECRET`, and `ADMIN_PASSWORD` intentionally lack the `VITE_` prefix and reside exclusively inside `server-side/.env`. Putting any of them into `client-side/.env` (or committing `.env` to Git) would leak database credentials, allow forging admin JWTs, or allow forging Razorpay payment signatures.

---

## CHAPTER 18: TESTING AND DEBUGGING

### 18.1 Test Architecture & Files (`server-side/tests/`)

Running `cd server-side && npm test` executes Node's native test runner: `node --test tests/*.test.js` (`server-side/package.json`). Four test files cover all backend domains across **10 suites and 32 test cases**:

1. **`authAndModels.test.js` (379 lines):**
   - *Phase 2: Mongoose Models & Validation* (3 tests): Instantiates `User`, `Event`, `Registration`, `Payment`, `Notification` to test defaults, enum/min constraints, unique index declarations (`Registration(student, event)`), and `User.toJSON` password removal.
   - *Phase 3: JWT Utilities, Middleware & Auth Controllers* (6 tests): Tests `generateToken`/`verifyToken`, `register` (hardcodes `student`, rejects duplicates), `login`/`institutionalLogin` (blocks deactivated accounts and rejects students on institutional login), `updateProfile` (role mutation immunity), `protect`/`authorize`, and idempotent `seedAdmin()`.
   - *Phase 1: Express App HTTP Smoke Checks* (3 tests): Mounts Express `app` on `127.0.0.1` ephemeral port via `node:http` and uses `fetch()` to verify `GET /api/health` + Helmet headers, `401` on `GET /api/auth/me`, and JSON `404` on unknown routes.
2. **`events.test.js` (413 lines):**
   - *Phase 5 & 6: Event Management & Discovery Controllers* (6 tests): Tests public filtering (`published` only) & pagination, organizer workspace aggregates, `getEventById` pending/rejected visibility vs student `isRegistered`, organizer (`pending`) vs admin (`published`) creation, ownership & capacity downgrade guards on `updateEvent` + notification dispatch, and `cancelEvent` broadcast alerts.
   - *Event Routes HTTP RBAC Integration* (1 test): Tests HTTP `401` unauthenticated and `403` student rejection on `POST /api/events`.
3. **`registrationsPaymentsNotifications.test.js` (424 lines):**
   - *Phase 7.1 & 8: Registration & Attendance Controllers* (3 tests): Atomic free registration (`findOneAndUpdate` increment), duplicate/paid/sold-out rejection, participant listing ownership + summary counts, and attendance marking validation.
   - *Phase 7.2: Razorpay HMAC-SHA256 Payment Verification* (2 tests): Computes authentic SHA-256 HMAC and tampered signature tests against `verifyPayment`, checking `Payment.status` updates (`failed` vs `successful`), `Registration` creation, and dual notifications.
   - *Phase 9.1: In-App Notifications Controllers & Routes RBAC* (2 tests): Notification listing/read/read-all + HTTP RBAC checks on `/api/payments/create-order` and `/api/registrations/:id/attendance`.
4. **`admin.test.js` (306 lines):**
   - *Phase 10: Admin Control Center Controllers* (5 tests): `getDashboardMetrics`, `approveEvent`/`rejectEvent` + organizer alerts, `createOrganizer` + duplicate rejection, `toggleUserStatus` self-protection + `'inactive'` normalization, and empty-state `getPlatformReports` without `NaN` division errors.
   - *Admin Routes HTTP Security & RBAC* (1 test): HTTP requests checking `401` unauthenticated and `403` student/organizer blocked on `/api/admin/*`.

### 18.2 Verified Results & Limitations

- **Verified Backend Run (`cd server-side && npm test`):**
  - `tests 32 | suites 10 | pass 32 | fail 0 | cancelled 0 | skipped 0 | duration 1035.9ms`.
- **Verified Frontend Static Check & Build (`client-side/`):**
  - `npx oxlint` -> **0 warnings, 0 errors** across **62 files** (104 rules).
  - `npm run build` -> **2277 modules** transformed and bundled in **861ms**.
- **Testing & Mocking Strategy & Limitations:**
  - Controller and middleware tests use Node's `mock.method(Model, ...)` to stub Mongoose database queries (`findOne`, `create`, `findById`, `findOneAndUpdate`, `aggregate`, etc.) in memory, and HTTP RBAC suites mount Express in-process on an ephemeral local port (`NODE_ENV === 'test'` causes `authLimiter` to skip rate limiting and suppresses `morgan` logs).
  - **Current Limitations:** No live MongoDB integration suite (`mongodb-memory-server`) tests real BSON unique index race conditions or `$lookup` aggregations; no tests invoke Razorpay's live sandbox HTTP API (`createOrder` against external network); and `client-side/` has no Vitest component tests or Playwright browser E2E suite yet.

---

## CHAPTER 19: COMPLETE END-TO-END REQUEST FLOW EXAMPLES

Each flow traces every layer from browser interaction down to MongoDB and back to the UI.

### Flow A: Student Login

1. **UI Interaction (`client-side/src/pages/public/StudentLoginPage.jsx`):** Student submits email and password inside `<AuthShell />`. Form validates non-empty fields (`isValidEmail`) and sets local loading state.
2. **Context & Service (`AuthContext.jsx` -> `authService.js` -> `api.js`):** Calls `await login({ email, password })` -> `authService.login` -> `api.post('/auth/login', payload)`. No Bearer token is attached yet; base URL resolves to `VITE_API_BASE_URL` (e.g., `http://localhost:5001/api/auth/login`).
3. **Express Security & Routing (`app.js` -> `authRoutes.js`):** `helmet()`, `cors()` (checks `Origin` against `CLIENT_URL`), and `express.json()` run; `authRoutes` runs `authLimiter` (skipping in test mode; limiting 30 hits/15m in production) and calls `authController.login`.
4. **Controller & Database (`authController.js` -> `User.js`):**
   - Lowercases `email` and validates email/password presence (`400` if invalid).
   - Queries `User.findOne({ email: normalizedEmail }).select('+password')` because `password` has `select: false`.
   - Verifies password via `await user.comparePassword(password)` (`bcrypt.compare`). Fails with `401` if absent/mismatch.
   - Verifies `user.status === 'active'`. Fails with `403` if `'deactivated'`.
   - Signs JWT `{ id: String(user._id), role: user.role }` (`utils/token.js`).
   - Returns HTTP `200` `{ success: true, token, user: user.toJSON() }` (`toJSON` strips `password` and `__v`).
5. **Client State & Redirect (`AuthContext.jsx` -> `NotificationContext.jsx` -> `Router`):**
   - `persistSession(token, user)` saves `campusconnect_token` and `campusconnect_user` in `localStorage` and updates React state (`isAuthenticated: true`).
   - `NotificationContext` detects `isAuthenticated === true` and fetches `GET /api/notifications`.
   - `StudentLoginPage` / `GuestOnlyRoute` navigates to `/student/dashboard`.

### Flow B: Organizer Creates Event

1. **UI & Validation (`client-side/src/pages/organizer/CreateEventPage.jsx`):** Authenticated Organizer fills title, category, description, venue, future date, `startTime`, `endTime`, `registrationDeadline <= date`, `capacity`, `fee`, and banner `image` URL (defaulting to `FALLBACK_EVENT_IMAGE` if blank on submit). Client checks constraints first.
2. **Service & Interceptor (`eventService.js` -> `api.js`):** `eventService.createEvent(payload)` fires `api.post('/events', payload)`. The Axios request interceptor reads `localStorage` and sets `Authorization: Bearer <JWT>`.
3. **Middleware Chain (`app.js` -> `eventRoutes.js` -> `authMiddleware.js` -> `roleMiddleware.js`):**
   - `protect` decodes JWT, fetches `User.findById(decoded.id).select('-password')`, checks `status === 'active'`, attaches `req.user`.
   - `authorize('organizer', 'admin')` confirms `req.user.role` is `'organizer'` or `'admin'` (`403` if student).
4. **Controller & Persistence (`eventController.js` -> `Event.js`):**
   - `createEvent` validates required strings, `EVENT_CATEGORIES`, future `eventDate >= startOfToday`, `deadlineDate <= eventDate`, integer `capacity >= 1`, finite `fee >= 0`.
   - Computes `initialStatus = req.user.role === 'admin' ? 'published' : 'pending'`. For an Organizer, saved as `status: 'pending'` (invisible to public discovery).
   - Calls `Event.create(...)` validating `Event` schema rules and inserting into MongoDB `events`.
5. **Response & UI Update:** Returns `201 { success: true, message: 'Event submitted for administrator approval.', event }`. `CreateEventPage` redirects via `navigate(ROUTES.ORGANIZER_MANAGE_EVENTS)`, where `ManageEventsPage` loads `?organizer=me&includeAllStatuses=true` and shows the new event with a `'pending'` `StatusBadge`.

### Flow C: Admin Approves Event

1. **UI Selection (`client-side/src/pages/admin/EventApprovalsPage.jsx` or `AdminDashboardPage.jsx`):** Admin opens a pending proposal dossier, clicks **Approve & Publish**, and confirms inside `<ConfirmDialog />`.
2. **Service Call (`adminService.js` -> `api.js`):** `adminService.approveEvent(eventId)` sends `PUT /api/admin/events/${eventId}/approve` with Admin's Bearer token.
3. **Middleware (`adminRoutes.js`):** Router-level `router.use(protect, authorize('admin'))` guarantees active Admin session (`401`/`403` otherwise).
4. **Controller, DB & Notification (`adminController.js` -> `Event.js` -> `notificationService.js` -> `Notification.js`):**
   - `approveEvent` checks valid ObjectId (`400`), loads Event (`404`), blocks `'cancelled'`/`'completed'` (`400`).
   - Mutates `event.status = 'published'`, `event.rejectionReason = null`, calls `await event.save()`.
   - Calls `createNotification({ userId: event.organizer, title: 'Event Approved: ...', type: 'event_approved', relatedEventId: event._id })`, inserting an unread `Notification` document for the organizer.
5. **Response & UI Refresh:** Returns `200 { success: true, message, event }`. UI updates approval state immediately so the event now appears in public `GET /api/events` queries.

### Flow D: Student Registers for Free Event

1. **UI Trigger (`EventDetailsPage.jsx` -> `RegistrationModal.jsx`):** Student clicks register on a free published event (`fee <= 0`), opening `RegistrationModal`. Clicking **Confirm Free Registration** triggers `handleFreeRegistration`.
2. **Service & Auth Chain (`registrationService.js` -> `registrationRoutes.js`):** `api.post('/registrations', { eventId })` with student Bearer JWT -> `protect` -> `authorize('student')` -> `registrationController.registerFree`.
3. **Validation & Atomic Booking (`registrationController.js` -> `Event.js`, `Registration.js`, `Notification.js`):**
   - Validates `eventId`, fetches `Event`, verifies `status === 'published'`, `fee <= 0`, `now <= registrationDeadline`, and `!Registration.exists(...)`.
   - Executes atomic seat increment: `Event.findOneAndUpdate({ _id, status: 'published', $expr: { $lt: ['$registeredCount', '$capacity'] } }, { $inc: { registeredCount: 1 } }, { new: true })` (if null -> `400` max capacity reached).
   - Creates `Registration` document (`registrationStatus: 'confirmed'`, `paymentStatus: 'free'`, `attendanceStatus: 'unmarked'`). If creation fails (e.g., race duplicate key `11000`), compensates by decrementing `registeredCount: -1`.
   - Dispatches `'registration_confirmation'` notification via `createNotification`.
4. **Response & UI Feedback:** Populates event metadata on registration and returns `201`. `RegistrationModal` moves to `'success'` step, calls `refreshNotifications()` (`NotificationContext`) to bump the unread badge, and notifies `EventDetailsPage` to refresh event state (`isRegistered: true`, `remainingSeats` decremented).

### Flow E: Student Registers for Paid Event

1. **Order Initialization (`RegistrationModal.jsx` -> `paymentService.createOrder` -> `POST /api/payments/create-order`):**
   - Modal loads `https://checkout.razorpay.com/v1/checkout.js` dynamically.
   - Express runs `protect` + `authorize('student')` -> `paymentController.createOrder`.
   - Controller verifies event published, `fee > 0`, deadline valid, seats available, not already registered; creates Razorpay order via `getRazorpayClient().orders.create({ amount: Math.round(fee * 100), currency: 'INR' })` and inserts `Payment` (`status: 'pending'`). Returns `201 { orderId, amount, currency, key }`.
2. **Razorpay Checkout (`RegistrationModal.jsx`):** Opens `new window.Razorpay(options).open()` prefilled with `user.name` and `user.email`.
3. **Callback & Signature Verification (`paymentService.verifyPayment` -> `POST /api/payments/verify`):**
   - Razorpay invokes `handler(rzpResponse)`; UI shows `'Verifying Payment Signature...'` (`step = 'verifying'`) and calls `POST /api/payments/verify` with `{ razorpayOrderId, razorpayPaymentId, razorpaySignature, eventId }`.
   - `verifyPayment` loads `Payment.findOne({ razorpayOrderId })`, confirms student and event ownership (`403`/`400`), checks idempotency (`200` if already verified), computes `HMAC-SHA256(orderId|paymentId, RAZORPAY_KEY_SECRET)` and compares with `crypto.timingSafeEqual`.
   - On invalid signature -> marks `Payment` `'failed'`, returns `400`.
   - On valid signature -> checks duplicate booking, reserves Event seat atomically via `$expr: { $lt: ['$registeredCount', '$capacity'] }`, creates `Registration` (`paymentStatus: 'successful'`), updates `Payment` (`status: 'successful'`, `registration: registration._id`, `razorpayPaymentId`, `razorpaySignature`), and sends dual notifications (`payment_confirmation` & `registration_confirmation`).
4. **UI Completion:** `RegistrationModal` displays confirmation Reference ID, calls `refreshNotifications()`, and `EventDetailsPage` updates registration status (`MyRegistrationsPage` shows both active pass and payment receipt).

### Flow F: Admin Suspends a User

1. **UI Trigger (`UserManagementPage.jsx`):** Admin switches a Student or Organizer toggle to Deactivated and confirms inside `<ConfirmDialog />`.
2. **API Call (`adminService.toggleUserStatus` -> `PUT /api/admin/users/:id/status`):** Sends `{ status: 'deactivated' }` with Admin JWT -> `adminRoutes.js` (`protect, authorize('admin')`) -> `adminController.toggleUserStatus`.
3. **Database Mutation (`adminController.js` -> `User.js`):** Rejects self-deactivation (`400`) and other Admin edits (`403`), normalizes status (`'active' | 'deactivated'`), loads target user (`404`), sets `user.status = 'deactivated'`, calls `await user.save()`, and returns `200 { success: true, user }`.
4. **Immediate Session Enforcement:** When the suspended user makes their next API request with their old unexpired JWT, `authMiddleware.protect` runs `User.findById(decoded.id)`, sees `user.status !== 'active'`, and immediately rejects with `403` (`'Your account has been deactivated...'`). Login attempts also fail with `403`. On the client, any subsequent `auth/login` displays that 403 banner message.

### Flow G: Notification Delivery

1. **Event Trigger:** Backend controllers invoke `createNotification` (e.g., Admin `approveEvent` notifies organizer) or `createBulkNotifications` (e.g., Organizer `cancelEvent` inserts batch documents via `Notification.insertMany` for all confirmed student IDs), saving documents with `read: false`.
2. **Retrieval (`NotificationContext.jsx` -> `notificationService.getNotifications` -> `GET /api/notifications`):**
   - Triggered automatically on authenticated mount (`AuthContext` sets `isAuthenticated = true`) or explicitly via `refreshNotifications()` after booking/payment.
   - `protect` identifies `req.user`; `notificationController.getNotifications` queries top 50 notifications (`sort({ createdAt: -1 })`) plus `unreadCount` (`countDocuments({ user: req.user._id, read: false })`) and returns JSON.
3. **UI Badge & Read Sync (`Navbar.jsx` -> `NotificationsPage.jsx`):**
   - `DashboardLayout` passes `unreadCount` (derived in `NotificationContext` via `useMemo`) to `Navbar`, displaying the notification indicator badge.
   - Opening `/student/notifications` displays filterable notifications (`NotificationsPage.jsx`). Clicking "Mark read" or "Mark all read" updates React state optimistically and sends `PUT /api/notifications/:id/read` or `PUT /api/notifications/read-all`, updating `{ read: true }` in MongoDB only for notifications where `user === req.user._id`.

---

## CHAPTER 20: VIVA AND FACULTY QUESTION PREPARATION

Below are **65 viva questions and answers** organized across all 13 technical categories, grounded strictly in the implemented CampusConnect codebase.

---

### Project Architecture

**Q1. Can you explain the overall architecture of CampusConnect?**  
- **Technical Answer:** CampusConnect follows a decoupled three-tier web architecture: a React 19 + Vite + Tailwind CSS SPA (`client-side/`), an Express.js REST API (`server-side/`), and a MongoDB database accessed via Mongoose ODM, with Razorpay integrated at the API and Checkout layers.  
- **Simple Explanation:** The visual interface runs in the user's browser, sends JSON requests over HTTP to an Express server, and the server checks permissions before reading/writing MongoDB or talking to Razorpay.  
- **Files:** `client-side/src/App.jsx`, `server-side/app.js`, `server-side/server.js`, `server-side/config/db.js`.

**Q2. Why did you separate `client-side/` and `server-side/` into two independent packages instead of server-side rendering?**  
- **Technical Answer:** Separating them lets the React SPA deploy globally on Vercel (`client-side/vercel.json`) while the stateful API deploys independently on Render. Communication occurs cleanly over JSON APIs (`VITE_API_BASE_URL`) secured by CORS (`CLIENT_URL`) and Bearer JWTs.  
- **Simple Explanation:** We can scale, build, lint, or redeploy the UI without restarting the backend API, and the same REST API could power mobile or third-party clients later.  
- **Files:** `client-side/package.json`, `client-side/vercel.json`, `server-side/package.json`, `server-side/app.js`.

**Q3. Why is `server.js` separate from `app.js` in the backend?**  
- **Technical Answer:** `app.js` instantiates Express, attaches middleware/routes, and exports `app` *without* calling `connectDB()` or `app.listen()`. `server.js` handles environment loading, MongoDB connection, `seedAdmin()`, and HTTP port binding.  
- **Simple Explanation:** Separating configuration (`app.js`) from server startup (`server.js`) allows automated HTTP tests to spin up Express on ephemeral test ports without connecting to production MongoDB.  
- **Files:** `server-side/app.js`, `server-side/server.js`, `server-side/tests/authAndModels.test.js`.

**Q4. Why did you add `client-side/vercel.json` to the frontend?**  
- **Technical Answer:** Because CampusConnect uses React Router's `BrowserRouter` (HTML5 history routes like `/student/dashboard`), directly refreshing that URL on Vercel hits Vercel's static CDN looking for a `/student/dashboard` file and returns `404 NOT_FOUND`. `vercel.json` adds a rewrite rule mapping `"/(.*)"` to `"/index.html"`.  
- **Simple Explanation:** It tells Vercel to always serve `index.html` for any URL path so React Router takes over and renders the requested page.  
- **Files:** `client-side/vercel.json`, `client-side/src/App.jsx`.

**Q5. How does CampusConnect behave when the backend API is unreachable during frontend browsing?**  
- **Technical Answer:** Several discovery and admin service read paths catch network errors (`!err?.status && !err?.response`) and fall back to static preview data (`SAMPLE_EVENTS` in `client-side/src/data/mockEvents.js` or in-memory mock datasets in `adminService.js`). However, `adminService.rethrowIfServerResponded(err)` rethrows real 4xx/5xx server errors, and `RegistrationModal.jsx` never fakes registrations/payments offline.  
- **Simple Explanation:** Public event browsing gracefully displays sample cards if the server is off, while real transactions and API errors still show genuine failures so fake tickets aren't created.  
- **Files:** `client-side/src/data/mockEvents.js`, `client-side/src/services/adminService.js`, `client-side/src/components/events/RegistrationModal.jsx`.

---

### React and Frontend

**Q6. Why did you use `React.lazy` and `Suspense` in `App.jsx`?**  
- **Technical Answer:** All 20 page components (public, student, organizer, admin) are imported dynamically via `lazy(() => import(...))` and wrapped in `<Suspense fallback={<Loader label="Loading campus portal..." />}>`. Vite builds each page as an independent code-split chunk under `dist/assets/`.  
- **Simple Explanation:** A student opening the landing page doesn't have to download Admin or Organizer dashboard JavaScript upfront, making first page load faster.  
- **Files:** `client-side/src/App.jsx` (`lazy` imports and `PageSuspense`).

**Q7. How does `AuthContext.jsx` persist user sessions across browser refreshes and validate stale sessions?**  
- **Technical Answer:** `AuthProvider` initializes `token` and `user` synchronously from `localStorage` (`campusconnect_token`, `campusconnect_user`) and immediately runs a `useEffect` calling `authService.getMe()` (`GET /api/auth/me`) when `token` exists. If the server responds `401`, `clearSession()` clears storage; if `200`, `user` is updated from live DB data.  
- **Simple Explanation:** Refreshing keeps you logged in instantaneously from local storage, while a background `/auth/me` check confirms with the server that your account is still active and valid.  
- **Files:** `client-side/src/context/AuthContext.jsx`, `client-side/src/utils/constants.js`.

**Q8. Why are `authContextInstance.js` and `notificationContextInstance.js` separated from their `.jsx` providers?**  
- **Technical Answer:** React fast-refresh and `oxlint`'s `react/only-export-components` rule (configured in `.oxlintrc.json`) warn when a module exports both React components (`AuthProvider`) and non-components (`AuthContext` or hooks). Splitting `createContext(null)` and `useAuth`/`useNotifications` into separate files keeps Fast Refresh clean with 0 lint warnings.  
- **Simple Explanation:** Separating the context object and hook into dedicated `.js` files satisfies Vite HMR and Oxlint best practices.  
- **Files:** `client-side/src/context/authContextInstance.js`, `AuthContext.jsx`, `useAuth.js`, `.oxlintrc.json`.

**Q9. How does `ProtectedRoute` work alongside `GuestOnlyRoute` in React Router?**  
- **Technical Answer:** `ProtectedRoute` renders `<Loader fullScreen />` while `loading` is true, redirects unauthenticated visitors to `/login` (`ROUTES.STUDENT_LOGIN`, passing `state={{ from: location }}`), and redirects authenticated users whose `user.role` is not in `allowedRoles` to `getDashboardPathByRole(user.role)`. `GuestOnlyRoute` reverses this for `/login`, `/signup`, `/portal-login` so logged-in users bounce to their dashboard.  
- **Simple Explanation:** Guests can't open dashboards, Students can't open Admin pages, and already-logged-in users don't get stuck on login forms.  
- **Files:** `client-side/src/utils/protectedRoute.jsx`, `client-side/src/utils/constants.js`.

**Q10. How do Axios interceptors coordinate with `AuthContext` when a token expires mid-session?**  
- **Technical Answer:** In `client-side/src/services/api.js`, the response interceptor detects `status === 401` on non-auth routes, removes token and user keys from `localStorage`, and dispatches `window.dispatchEvent(new CustomEvent('campusconnect:unauthorized'))`. `AuthProvider` listens for this event and runs `clearSession()`, triggering React Router's `ProtectedRoute` to redirect to `/login`.  
- **Simple Explanation:** Because `api.js` is plain JS outside React hooks, it broadcasts a browser event that tells `AuthContext` to log the user out cleanly.  
- **Files:** `client-side/src/services/api.js`, `client-side/src/context/AuthContext.jsx`.

---

### Node.js and Express

**Q11. Why does `server-side/package.json` specify `"type": "module"`?**  
- **Technical Answer:** It enables standard ES Modules (`import`/`export` syntax, `node:crypto`, `fileURLToPath(import.meta.url)`) natively in Node.js without Babel or CommonJS `require()`, matching the modern ESM syntax used in the React frontend.  
- **Simple Explanation:** Both frontend and backend use consistent modern `import`/`export` JavaScript modules.  
- **Files:** `server-side/package.json`, `server-side/seeds/adminSeed.js`.

**Q12. What is the difference between a route file and a controller file in CampusConnect?**  
- **Technical Answer:** Route files (`server-side/routes/*.js`) define Express `Router` path bindings, HTTP methods, and middleware order (`protect`, `authorize`, `authLimiter`), whereas controller files (`server-side/controllers/*.js`) implement business logic, database queries, validations, notification triggers, and JSON responses.  
- **Simple Explanation:** Routes are the traffic cops saying *who* goes *where*; controllers do the actual work once the request arrives.  
- **Files:** `server-side/routes/eventRoutes.js`, `server-side/controllers/eventController.js`.

**Q13. Why is the order of route declarations important in `eventRoutes.js` and `notificationRoutes.js`?**  
- **Technical Answer:** Express matches routes top-to-bottom. Placing parameterized `:id` routes *before* static/more-specific suffixes like `GET /:id/participants` or `PUT /read-all` could cause `'read-all'` to match `:id` and fail ObjectId validation (`400`). In `notificationRoutes.js`, `PUT /read-all` is deliberately placed before `PUT /:id/read`.  
- **Simple Explanation:** Specific fixed paths must come before wildcard `:id` paths so Express doesn't treat the word `"read-all"` as a database ID.  
- **Files:** `server-side/routes/eventRoutes.js`, `server-side/routes/notificationRoutes.js`.

**Q14. How do controllers avoid crashing the Express server on asynchronous database failures?**  
- **Technical Answer:** Because Express 4 does not automatically catch rejected async controller Promises, every async controller wraps logic in `try { ... } catch (err) { return next(err); }`, passing unexpected exceptions directly into Express's centralized `errorHandler`.  
- **Simple Explanation:** Whenever Mongoose or Razorpay throws an unexpected error, `catch` hands it to `next(err)` so the server sends clean JSON instead of crashing.  
- **Files:** `server-side/controllers/*.js`, `server-side/middleware/errorMiddleware.js`.

**Q15. What does `GET /api/health` do and why is it mounted before `/api/*` routers?**  
- **Technical Answer:** `GET /api/health` in `app.js` returns `200` `{ success: true, status: 'ok', service: 'campusconnect-api', timestamp }`. It bypasses `protect` and database dependencies so cloud load balancers (Render) and smoke tests can confirm the Express HTTP service is alive immediately.  
- **Simple Explanation:** It's an unauthenticated heartbeat check used by Render and automated smoke tests to verify the server is responding.  
- **Files:** `server-side/app.js` (`/api/health` route handler).

---

### Middleware

**Q16. What does `next()` do in Express middleware, and when do CampusConnect middlewares omit calling it?**  
- **Technical Answer:** Calling `next()` passes control to the next middleware/route handler in the stack; calling `next(err)` skips remaining normal handlers and jumps straight to 4-arg `errorHandler`. Middlewares like `protect` and `authorize` intentionally return HTTP `401`/`403` JSON responses *without* calling `next()` whenever authentication or authorization fails, terminating the request early.  
- **Simple Explanation:** `next()` is like saying "approved, move to the next checkpoint." When a check fails, middleware sends an error response immediately instead of calling `next()`.  
- **Files:** `server-side/middleware/authMiddleware.js`, `server-side/middleware/roleMiddleware.js`.

**Q17. Why do you have both `protect` and `optionalAuth` in `authMiddleware.js`?**  
- **Technical Answer:** `protect` rejects unauthenticated requests with `401`, whereas `optionalAuth` verifies the Bearer token if supplied (silently ignoring missing/invalid tokens) and attaches `req.user` only when an active user exists. Public endpoints `GET /api/events` and `GET /api/events/:id` use `optionalAuth` so anonymous users can browse published events while logged-in organizers see `?organizer=me` drafts and logged-in students receive `isRegistered`.  
- **Simple Explanation:** `protect` is a strict security gate; `optionalAuth` checks your ID badge only if you show one, so public visitors aren't blocked from browsing events.  
- **Files:** `server-side/middleware/authMiddleware.js`, `server-side/routes/eventRoutes.js`.

**Q18. Why does `protect` perform a `User.findById(decoded.id)` database lookup on every protected request instead of trusting only the JWT payload?**  
- **Technical Answer:** A signed JWT remains mathematically valid until `exp` even if an Admin suspends or deletes the user moments later. Re-querying MongoDB in `protect` lets CampusConnect check `user.status !== 'active'` and immediately block deactivated accounts with `403`.  
- **Simple Explanation:** Even if someone still holds an old valid token, checking the database lets administrators cut off a suspended user immediately.  
- **Trade-off/Limitation:** Adds one lightweight indexed `_id` lookup per protected request.  
- **Files:** `server-side/middleware/authMiddleware.js` (`protect`).

**Q19. How does `errorHandler` in `errorMiddleware.js` handle different error types consistently?**  
- **Technical Answer:** `errorHandler(err, _req, res, _next)` normalizes Mongoose `CastError` (invalid ObjectId) to `400`, Mongo duplicate key `err.code === 11000` to `400`, Mongoose `ValidationError` messages joined cleanly to `400`, `JsonWebTokenError`/`TokenExpiredError` to `401`, and defaults other errors to `err.statusCode || 500`. Stack traces are included only when `NODE_ENV === 'development'`.  
- **Simple Explanation:** Regardless of whether a bug came from Mongo, JWT, or a controller, the client always receives a uniform `{ success: false, message }` JSON object without leaking server stack traces in production.  
- **Files:** `server-side/middleware/errorMiddleware.js`.

**Q20. Is there a dedicated input validation middleware (like `express-validator`) in CampusConnect?**  
- **Technical Answer:** No. CampusConnect currently performs request validation inside individual controller functions (`authController`, `eventController`, `registrationController`, `paymentController`, `adminController`) backed by Mongoose schema validators (`required`, `enum`, `min`, `max`, `match`), rather than a separate validation middleware library.  
- **Simple Explanation:** Validation happens directly inside controllers and database schemas rather than a separate middleware step—future expansion could introduce centralized Zod or `express-validator` schemas if payload complexity grows.  
- **Files:** `server-side/middleware/` (contains only `authMiddleware.js`, `roleMiddleware.js`, `rateLimiter.js`, `errorMiddleware.js`).

---

### Authentication and JWT

**Q21. How are user passwords stored and verified safely?**  
- **Technical Answer:** `User.js` marks `password` with `select: false`, hashes it automatically in a `userSchema.pre('save')` hook using `bcryptjs.genSalt(10)` + `bcrypt.hash`, compares candidates using `userSchema.methods.comparePassword`, and removes `ret.password` in `toJSON`.  
- **Simple Explanation:** Plaintext passwords are never saved to MongoDB and can't even be accidentally returned by `User.find()` or `res.json(user)`.  
- **Files:** `server-side/models/User.js`, `server-side/controllers/authController.js`.

**Q22. What payload is encoded inside a CampusConnect JWT, and why keep it minimal?**  
- **Technical Answer:** `generateToken(userId, role)` signs `{ id: String(userId), role }` using `JWT_SECRET` and `JWT_EXPIRES_IN || '7d'`. Keeping sensitive PII (email, phone, password) out of the JWT reduces payload size and protects user data because JWT payloads are base64url-encoded (readable if intercepted), not encrypted.  
- **Simple Explanation:** The token only stores user ID and role—no personal details—because JWTs are signed for integrity, not encrypted for secrecy.  
- **Files:** `server-side/utils/token.js`.

**Q23. How does `institutionalLogin` differ from standard `login`?**  
- **Technical Answer:** While both verify password and `status === 'active'`, `institutionalLogin` (`POST /api/auth/institutional-login`) explicitly checks `if (user.role === 'student')` and returns `403` (`'Please use the Student Portal to log in.'`), preventing students from signing into the Organizer/Admin portal (`InstitutionalLoginPage.jsx`).  
- **Simple Explanation:** It separates campus staff/organizer logins from student logins at the API level as well as UI tabs.  
- **Files:** `server-side/controllers/authController.js` (`institutionalLogin`), `client-side/src/pages/public/InstitutionalLoginPage.jsx`.

**Q24. How is profile privilege escalation prevented on `PUT /api/auth/me`?**  
- **Technical Answer:** `authController.updateProfile` destructures *only* `{ name, department, semester, contactNumber }` into a fresh `updates` object (`$set: updates`). Even if an attacker sends `{ role: 'admin', status: 'active' }`, those fields are completely ignored. Verified directly by a unit test in `authAndModels.test.js`.  
- **Simple Explanation:** Users can only edit their own contact/academic details—we explicitly whitelist allowed fields so no one can upgrade their own `role`.  
- **Files:** `server-side/controllers/authController.js` (`updateProfile`), `server-side/tests/authAndModels.test.js`.

**Q25. How does logout work, and what is the current limitation of JWT logout?**  
- **Technical Answer:** `POST /api/auth/logout` is stateless (returns `200 { success: true }`) and `AuthContext.logout()` deletes `campusconnect_token` and `campusconnect_user` from `localStorage`. Because there is no server-side JWT blocklist or Redis revocation cache, a stolen token copied before logout stays valid until `JWT_EXPIRES_IN` expires (unless an admin sets the user's DB `status` to `'deactivated'`).  
- **Simple Explanation:** Clicking Logout removes the key from the browser, though the backend doesn't maintain a blacklist of old tokens yet.  
- **Files:** `server-side/controllers/authController.js`, `client-side/src/context/AuthContext.jsx`.

---

### MongoDB and Mongoose

**Q26. How do the five Mongoose models relate to each other?**  
- **Technical Answer:** `User` is referenced by `Event.organizer`, `Registration.student`, `Payment.student`, and `Notification.user`. `Event` is referenced by `Registration.event`, `Payment.event`, and `Notification.relatedEvent`. `Payment` and `Registration` cross-reference each other (`Registration.payment` <-> `Payment.registration`) for paid passes.  
- **Simple Explanation:** `User` and `Event` are the core entities; `Registration`, `Payment`, and `Notification` link users and events via MongoDB `ObjectId` references (`ref`).  
- **Files:** `server-side/models/User.js`, `Event.js`, `Registration.js`, `Payment.js`, `Notification.js`.

**Q27. Why does `User.js` set `sparse: true` and a custom setter on `enrollmentNumber`?**  
- **Technical Answer:** `enrollmentNumber` is marked `unique: true, sparse: true`, and its `set` function converts blank strings to `undefined`. Organizers and Admins don't have enrollment numbers; without `sparse: true` + `undefined`, two organizers with `""` or `null` would trigger a MongoDB duplicate key (`11000`) error.  
- **Simple Explanation:** It guarantees every student has a unique enrollment ID while allowing multiple organizers and admins to have no enrollment number at all.  
- **Files:** `server-side/models/User.js` (`enrollmentNumber` schema field).

**Q28. What indexes are defined in the Mongoose models and why?**  
- **Technical Answer:** `User` indexes `email` (unique), `enrollmentNumber` (unique sparse), `role`, `status`; `Event` defines `{ title: 'text', venue: 'text', description: 'text' }` and `{ status: 1, date: 1 }`; `Registration` enforces `{ student: 1, event: 1 }` (`unique: true`); `Payment` indexes `razorpayOrderId` (unique), `razorpayPaymentId`, `student`, `event`, `status`; `Notification` defines `{ user: 1, read: 1, createdAt: -1 }`.  
- **Simple Explanation:** Indexes speed up common dashboard queries (like unread notifications or published upcoming events) and enforce uniqueness at the database level (no duplicate registrations or duplicate Razorpay orders).  
- **Files:** `server-side/models/*.js`.

**Q29. Where is MongoDB's Aggregation Framework used instead of simple `.find()` queries?**  
- **Technical Answer:** Four places use `Model.aggregate`: `eventController.getEvents` aggregates `presentCount` and `absentCount` per organizer event; `adminController.getDashboardMetrics` sums gross `Payment` revenue; `getStudents`/`getOrganizers` aggregate registration and hosted event counts; and `getPlatformReports` runs `$lookup` joins across `Payment`+`Event` (category revenue) and `Registration`+`User` (department turnout).  
- **Simple Explanation:** Instead of pulling thousands of raw records into Node.js memory to sum revenue or count department turnout, MongoDB calculates totals directly on the database server.  
- **Files:** `server-side/controllers/eventController.js`, `server-side/controllers/adminController.js`.

**Q30. How does `populate()` work in `getMyEvents`?**  
- **Technical Answer:** `Registration.find({ student: req.user._id }).populate({ path: 'event', populate: { path: 'organizer', select: 'name email organizationName' } }).populate('payment', ...)` instructs Mongoose to resolve `ObjectId` pointers from `Event`, nested `User`, and `Payment` into full embedded objects in the API response while selecting only safe fields.  
- **Simple Explanation:** It acts like a controlled JOIN so the frontend gets event title, organizer club name, and payment order ID in one API call.  
- **Files:** `server-side/controllers/registrationController.js` (`getMyEvents`).

---

### API

**Q31. How are REST HTTP methods mapped cleanly across CampusConnect's API?**  
- **Technical Answer:** `GET` retrieves resources (`/api/events`, `/api/admin/dashboard`), `POST` creates new resources or commands (`/api/auth/register`, `/api/events`, `/api/payments/create-order`), `PUT` updates state/fields (`/api/auth/me`, `/api/events/:id`, `/api/registrations/:id/attendance`, `/api/admin/events/:id/approve`), and `DELETE` soft-cancels events (`DELETE /api/events/:id` sets `status = 'cancelled'`).  
- **Simple Explanation:** Standard REST verbs communicate intent clearly, and `DELETE /api/events/:id` sets `'cancelled'` rather than erasing historical records.  
- **Files:** `server-side/routes/*.js`.

**Q32. Why do both `POST /api/registrations` and `POST /api/registrations/free` exist in `registrationRoutes.js`?**  
- **Technical Answer:** Both routes invoke `protect, authorize('student'), registerFree`. Supporting `/free` alongside root `/` maintains compatibility with PRD route naming (`PRD` vs client `registrationService.registerFree` which calls `POST /registrations`).  
- **Simple Explanation:** Having the alias avoids breaking any client or test calling either `/registrations` or `/registrations/free`.  
- **Files:** `server-side/routes/registrationRoutes.js` (`POST /` and `POST /free`).

**Q33. What standard HTTP status codes does CampusConnect return across scenarios?**  
- **Technical Answer:** `200` (OK reads/updates/verify), `201` (resource created: register, createEvent, registerFree, createOrder, createOrganizer), `400` (invalid input/ObjectId/deadline/capacity/tampered signature), `401` (missing/invalid/expired JWT or wrong credentials), `403` (wrong role, deactivated user, unauthorized ownership, student on institutional-login), `404` (missing document or unknown route), `429` (auth rate limit exceeded), `500` (missing server secrets or unhandled errors).  
- **Simple Explanation:** Client Axios interceptors and UI alerts rely on distinct status codes—especially `401` vs `403`—to distinguish expired logins from forbidden roles.  
- **Files:** `server-side/controllers/*.js`, `server-side/middleware/*.js`.

**Q34. How does `GET /api/events` support filtering, search, sorting, and pagination without overloading the server?**  
- **Technical Answer:** `eventController.getEvents` constructs a conditional Mongoose `filter` from validated query params (`category`, `feeType`, `date`, regex-escaped `search`), clamps `limit` between `1` and `50`, runs `Event.find(...).sort(...).skip(...).limit(...).lean()` alongside `Event.countDocuments(filter)` in `Promise.all`, and returns `{ events, total, totalPages, currentPage }`.  
- **Simple Explanation:** Filtering and pagination happen inside MongoDB with a max page size cap of 50, preventing full-collection dumps.  
- **Files:** `server-side/controllers/eventController.js` (`getEvents`).

**Q35. How does `eventService.js` prevent `"all"` or empty filter values from breaking backend queries?**  
- **Technical Answer:** `eventService.getEvents` cleans `params` using `Object.entries(params).filter(([, value]) => value !== undefined && value !== '' && value !== 'all')`, while the backend controller also checks `category !== 'all' && EVENT_CATEGORIES.includes(category)`.  
- **Simple Explanation:** Frontend strips blank/`"all"` defaults cleanly before building the query string, and the backend double-checks enum validity.  
- **Files:** `client-side/src/services/eventService.js`, `server-side/controllers/eventController.js`.

---

### Event Management

**Q36. Why do Organizer-created events start as `pending` while Admin-created events start as `published`?**  
- **Technical Answer:** In `eventController.createEvent`, `initialStatus = req.user.role === 'admin' ? 'published' : 'pending'`. Organizers must undergo administrative review (`approveEvent`/`rejectEvent`) for campus venue, safety, and policy clearance before `GET /api/events` exposes the event to students, whereas Admins hold final authority.  
- **Simple Explanation:** Club organizers submit proposals for Dean/Admin sign-off; Administrators can publish directly.  
- **Files:** `server-side/controllers/eventController.js` (`createEvent`).

**Q37. How are date-only inputs (`YYYY-MM-DD`) handled safely when checking event dates and registration deadlines?**  
- **Technical Answer:** `eventController` uses `parseDateValue(value, { endOfDayIfDateOnly: true })` matching `/^\d{4}-\d{2}-\d{2}$/` and appends `T23:59:59.999Z`. Without that, a calendar date like `'2027-02-20'` defaults to midnight UTC `00:00:00`, accidentally closing registration hours before the chosen deadline day ends.  
- **Simple Explanation:** Choosing a deadline date lets students register throughout that entire date rather than cutting off at midnight.  
- **Files:** `server-side/controllers/eventController.js` (`parseDateValue`, `createEvent`).

**Q38. What happens if an Organizer edits an event that was previously `rejected` or already `published`?**  
- **Technical Answer:** In `eventController.updateEvent`: (1) editing `'cancelled'`/`'completed'` events is rejected (`400`); (2) non-Admin edits to a `'rejected'` event automatically reset `status = 'pending'` and `rejectionReason = null` so organizers can address feedback and resubmit without self-approving; (3) editing a previously `'published'` event notifies all confirmed attendees via `createBulkNotifications` (`'event_updated'`).  
- **Simple Explanation:** Editing a rejected draft sends it back into the admin review queue; editing a live published event alerts registered students about schedule/venue changes.  
- **Files:** `server-side/controllers/eventController.js` (`updateEvent`).

**Q39. Why does `updateEvent` check `capNum < event.registeredCount`?**  
- **Technical Answer:** If 120 students are already confirmed (`registeredCount: 120`), shrinking `capacity` to `80` would create an impossible overbooked state (`registeredCount > capacity`). `updateEvent` rejects any capacity reduction below `event.registeredCount` with HTTP `400`.  
- **Simple Explanation:** An organizer cannot lower seat limits below the number of students who already hold confirmed passes.  
- **Files:** `server-side/controllers/eventController.js` (`updateEvent` capacity guard).

**Q40. Is event completion (`status: 'completed'`) automated once the event date passes?**  
- **Technical Answer:** **Not currently.** While `'completed'` is included in `EVENT_STATUSES` (`Event.js`), checked in `updateEvent`/`cancelEvent`/`approveEvent`/`rejectEvent` guards, and queried alongside `'published'` in `getPlatformReports`, there is no background scheduler/cron job or endpoint that automatically flips expired `'published'` events to `'completed'`.  
- **Simple Explanation:** The schema supports `'completed'`, but automatic post-event status transition hasn't been built yet.  
- **Files:** `server-side/models/Event.js`, `server-side/controllers/adminController.js`.

---

### Registration

**Q41. How does CampusConnect prevent two students from grabbing the last seat simultaneously?**  
- **Technical Answer:** Both `registerFree` and `verifyPayment` perform an atomic conditional update: `Event.findOneAndUpdate({ _id: eventId, status: 'published', $expr: { $lt: ['$registeredCount', '$capacity'] } }, { $inc: { registeredCount: 1 } }, { new: true })`. Because MongoDB executes single-document updates atomically, only one concurrent request matches `$registeredCount < $capacity` and increments the counter.  
- **Simple Explanation:** Instead of checking capacity in Node.js and saving seconds later (a race condition), MongoDB checks and reserves the seat in one indivisible database step.  
- **Files:** `server-side/controllers/registrationController.js` (`registerFree`), `paymentController.js` (`verifyPayment`).

**Q42. How is duplicate registration prevented at both application and database levels?**  
- **Technical Answer:** First, controllers query `Registration.exists({ student, event, registrationStatus: 'confirmed' })` to reject duplicates cleanly with `400`. Second, `Registration.js` defines `registrationSchema.index({ student: 1, event: 1 }, { unique: true })` so even simultaneous double-clicks fail at MongoDB with `code: 11000`, which `registerFree` catches cleanly after decrementing the reserved seat (`registeredCount: -1`).  
- **Simple Explanation:** Even if someone clicks Register twice at the exact same millisecond, MongoDB's unique index blocks the second entry and rolls back the seat count.  
- **Files:** `server-side/models/Registration.js` (unique compound index), `server-side/controllers/registrationController.js` (`registerFree`).

**Q43. Why do both `registerFree` and `verifyPayment` decrement `registeredCount` inside their `catch` block?**  
- **Technical Answer:** Because CampusConnect reserves the seat (`$inc: { registeredCount: 1 }`) *before* `Registration.create(...)` runs without requiring a MongoDB multi-document replica-set transaction, `seatReserved` tracks whether the counter was incremented; if `Registration.create` throws, `catch` executes compensating decrement `{ $inc: { registeredCount: -1 } }`.  
- **Simple Explanation:** If saving the ticket fails right after grabbing a seat, the server puts the seat back immediately so seat counts stay accurate.  
- **Files:** `server-side/controllers/registrationController.js` (`registerFree`), `paymentController.js` (`verifyPayment`).

**Q44. Can a student cancel or withdraw their own registration once confirmed?**  
- **Technical Answer:** **Not currently.** There is no student-facing cancel-registration endpoint in `registrationRoutes.js` or UI action in `MyRegistrationsPage.jsx`. Also note that when an organizer cancels an event via `DELETE /api/events/:id`, `Event.status` becomes `'cancelled'` and students are notified, while existing `Registration` documents remain stored intact.  
- **Simple Explanation:** Students currently can't self-cancel bookings through the app—an enhancement left for future waitlist/refund support.  
- **Files:** `server-side/routes/registrationRoutes.js`, `client-side/src/pages/student/MyRegistrationsPage.jsx`.

**Q45. How does attendance tracking work, and who can mark attendance?**  
- **Technical Answer:** Only `'organizer'` (who owns the parent event) or `'admin'` can call `PUT /api/registrations/:id/attendance` (`protect, authorize('organizer', 'admin')`), verified inside `markAttendance` via `String(registration.event.organizer) === String(req.user._id)`. It accepts `'present'` or `'absent'` on confirmed registrations and records `attendedAt = new Date()` when present or `null` when absent.  
- **Simple Explanation:** Only the event's organizer (or Admin) can check participants in or mark them absent, recording an exact check-in timestamp.  
- **Files:** `server-side/controllers/registrationController.js` (`markAttendance`), `client-side/src/pages/organizer/ParticipantsAttendancePage.jsx`.

---

### Payments

**Q46. Why does the backend create the Razorpay Order (`POST /api/payments/create-order`) instead of letting React pass the fee amount?**  
- **Technical Answer:** Trusting client-supplied amounts allows an attacker using browser DevTools to pay ₹1 for a ₹500 event. `paymentController.createOrder` accepts only `{ eventId }`, reads authoritative `event.fee` from MongoDB, multiplies by `100` paise (`Math.round(feeInr * 100)`), creates the order using `RAZORPAY_KEY_SECRET`, and saves a `'pending'` `Payment` document.  
- **Simple Explanation:** The frontend never decides the price—only the backend reads the real fee from MongoDB and registers the order with Razorpay.  
- **Files:** `server-side/controllers/paymentController.js` (`createOrder`), `server-side/config/razorpay.js`.

**Q47. How does `verifyPayment` cryptographically prove the payment succeeded?**  
- **Technical Answer:** Razorpay signs `${razorpayOrderId}|${razorpayPaymentId}` using `HMAC-SHA256` with the merchant's `RAZORPAY_KEY_SECRET`. `verifyPayment` recomputes that exact HMAC in Node (`crypto.createHmac('sha256', keySecret)`) and compares buffers using `crypto.timingSafeEqual(expectedBuffer, providedBuffer)`. If valid, it confirms registration; if invalid, it records `status: 'failed'` with `failureReason: 'HMAC-SHA256 signature mismatch'`.  
- **Simple Explanation:** Only Razorpay and our backend know `RAZORPAY_KEY_SECRET`. Matching HMAC digests proves the payment response wasn't forged in the browser.  
- **Files:** `server-side/controllers/paymentController.js` (`verifyPayment`).

**Q48. Why use `crypto.timingSafeEqual` instead of `===` when checking Razorpay signatures?**  
- **Technical Answer:** Standard string equality (`===`) short-circuits on the first mismatched byte, which in theory leaks timing side-channel information. `crypto.timingSafeEqual` checks equal-length buffers in constant time (verified only after checking `expectedBuffer.length === providedBuffer.length`).  
- **Simple Explanation:** Constant-time comparison takes the same time regardless of where a mismatch occurs, a standard cryptographic best practice.  
- **Files:** `server-side/controllers/paymentController.js` (`verifyPayment` buffer comparison).

**Q49. What happens if `POST /api/payments/verify` is called twice for the same successful Razorpay order?**  
- **Technical Answer:** `verifyPayment` checks `if (payment.status === 'successful' && payment.registration)` right after verifying student/event ownership and immediately returns `200 { success: true, message: 'Payment was already verified and registration confirmed.', payment, registration }`.  
- **Simple Explanation:** Double callbacks or retries are idempotent—the student gets their confirmation cleanly without getting charged or booked twice.  
- **Files:** `server-side/controllers/paymentController.js` (`verifyPayment` idempotency guard).

**Q50. Are Razorpay webhooks or automated refunds implemented in CampusConnect?**  
- **Technical Answer:** **No.** Neither server-to-server Razorpay webhook verification (`/api/payments/webhook`) nor automated Razorpay refund API calls (`razorpay.payments.refund`) are implemented. Payment capture verification relies on the browser callback hitting `POST /api/payments/verify`.  
- **Simple Explanation:** If a student's browser crashes right after UPI success before hitting `/verify`, the payment stays `pending` until manually reconciled—adding webhooks is a clear next-phase improvement.  
- **Files:** `server-side/routes/paymentRoutes.js`, `server-side/controllers/paymentController.js`.

---

### Admin

**Q51. How does `adminRoutes.js` enforce Admin-only access without repeating middleware on every route?**  
- **Technical Answer:** `server-side/routes/adminRoutes.js` calls `router.use(protect, authorize('admin'))` before declaring any endpoints (`GET /dashboard`, `GET /events`, `PUT /events/:id/approve`, etc.). Every sub-route automatically passes through JWT authentication and role authorization first.  
- **Simple Explanation:** One router-level security gate locks all 10 Admin endpoints at once so no admin route can accidentally forget auth middleware.  
- **Files:** `server-side/routes/adminRoutes.js` (`router.use(protect, authorize('admin'))`).

**Q52. How are Admins created initially if there is no public Admin signup route?**  
- **Technical Answer:** `server-side/seeds/adminSeed.js` exports `seedAdmin()`, which runs automatically after `connectDB()` in `server.js` (and via `npm run seed:admin`). It reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (`>= 8` chars) from `.env`, checks `User.findOne({ email: adminEmail })`, and idempotently inserts a user with `role: 'admin'`.  
- **Simple Explanation:** The Root Admin is seeded securely from server environment variables at boot rather than an open web signup form.  
- **Files:** `server-side/seeds/adminSeed.js`, `server-side/server.js`.

**Q53. What safeguards exist inside `toggleUserStatus` (`PUT /api/admin/users/:id/status`)?**  
- **Technical Answer:** First, it blocks self-modification (`String(id) === String(req.user._id)` -> `400`). Second, it normalizes `'inactive'` to `'deactivated'` and restricts status to `['active', 'deactivated']`. Third, it returns `403` if `targetUser.role === 'admin'`, protecting administrator accounts from deactivation via that endpoint.  
- **Simple Explanation:** An admin can suspend/reactivate students and organizers, cannot lock themselves out, and cannot deactivate other admins.  
- **Files:** `server-side/controllers/adminController.js` (`toggleUserStatus`).

**Q54. How does `getPlatformReports` compute department turnout safely even when a campus database is empty?**  
- **Technical Answer:** `getPlatformReports` guards against division by zero: `totalRegistrations > 0 ? Number(((totalPresent / totalRegistrations) * 100).toFixed(1)) : 0` (and `dept.registrations > 0 ? ... : 0`), and uses MongoDB `$cond` inside `Registration.aggregate` to map blank student departments to `'General Studies'`. Verified in `admin.test.js` (`without NaN`).  
- **Simple Explanation:** On a brand-new database with zero registrations, reports cleanly display `0%` instead of breaking the UI with `NaN`.  
- **Files:** `server-side/controllers/adminController.js` (`getPlatformReports`), `server-side/tests/admin.test.js`.

**Q55. How does the Admin Payment Records page export data cleanly without an extra backend endpoint?**  
- **Technical Answer:** `PaymentRecordsPage.jsx` loads payment data from `GET /api/admin/payments` and implements `handleExportCsv()`, formatting visible ledger rows into a UTF-8 CSV string (`data:text/csv;charset=utf-8,...`), encoding it via `encodeURI`, and triggering an `<a download="CampusConnect_Razorpay_Ledger_....csv">` click in the browser. (Note: `ParticipantsAttendancePage.jsx` does not currently implement CSV export.)  
- **Simple Explanation:** Admin payment CSV export happens right in the browser using already-fetched ledger records.  
- **Files:** `client-side/src/pages/admin/PaymentRecordsPage.jsx` (lines 103–145).

---

### Security

**Q56. How is CORS configured in `app.js`, and why did cross-origin deployment failures happen if misconfigured?**  
- **Technical Answer:** `app.js` splits `process.env.CLIENT_URL` on commas, trims each origin, and validates incoming request `Origin` headers inside `cors({ origin(origin, callback) { ... }, credentials: true })`. Requests from unmatched browser origins fail preflight `OPTIONS` / CORS checks with a `403` error. When deploying Vercel preview/production URLs alongside Render, the exact frontend URL must be in `CLIENT_URL`.  
- **Simple Explanation:** CORS acts as an allowlist on the backend saying which exact frontend domains are allowed to call the API from a browser.  
- **Files:** `server-side/app.js` (`allowedOrigins` and `cors()` middleware).

**Q57. How does CampusConnect prevent Regex Denial-of-Service (ReDoS) when searching events, students, or payments?**  
- **Technical Answer:** `eventController.js` and `adminController.js` pass user search queries through `escapeRegex(text)` (`replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) before constructing `new RegExp(..., 'i')`, neutralizing special regex metacharacters (`.*+()`) supplied by untrusted clients.  
- **Simple Explanation:** Escaping special characters prevents someone typing tricky symbols into the search bar from causing catastrophic backtracking or errors in MongoDB regex queries.  
- **Files:** `server-side/controllers/eventController.js` (`escapeRegex`), `server-side/controllers/adminController.js` (`escapeRegex`).

**Q58. Why are secrets like `JWT_SECRET` and `RAZORPAY_KEY_SECRET` kept strictly in `server-side/.env` and never `client-side/.env`?**  
- **Technical Answer:** Vite bundles every `VITE_*` variable statically into public browser JavaScript (`dist/assets/*.js`). Anything in `client-side/` can be read via Chrome DevTools. Therefore, only public values (`VITE_API_BASE_URL`, `VITE_RAZORPAY_KEY_ID`) belong in `client-side/.env`, while signing keys, DB credentials (`MONGO_URI`), and admin passwords stay exclusively on Node.js.  
- **Simple Explanation:** Frontend code runs on strangers' browsers; secret keys must stay only on the backend server.  
- **Files:** `client-side/src/services/api.js`, `server-side/utils/token.js`, `server-side/config/razorpay.js`.

**Q59. What protections mitigate brute-force login attempts, and what proxy caveat exists?**  
- **Technical Answer:** `rateLimiter.js` configures `authLimiter` (`windowMs: 15 * 60 * 1000`, `limit: 30`) on `POST /register`, `/login`, and `/institutional-login`. **Important limitation:** `app.js` does *not* call `app.set('trust proxy', 1)`, so behind reverse proxies (Render/Cloudflare), `req.ip` could treat proxy IPs uniformly rather than reading `X-Forwarded-For` per client until `trust proxy` is enabled.  
- **Simple Explanation:** Auth endpoints limit bursts of >30 tries per 15 minutes, though production reverse-proxy deployments should add `app.set('trust proxy', 1)` so users don't share the proxy's IP bucket.  
- **Files:** `server-side/middleware/rateLimiter.js`, `server-side/app.js`, `server-side/routes/authRoutes.js`.

**Q60. How does Express enforce request size and HTTP header hardening?**  
- **Technical Answer:** `app.js` applies `helmet()` for Content-Security-Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, HSTS, etc., and configures `express.json({ limit: '2mb' })` to bound incoming payload parsing size.  
- **Simple Explanation:** Helmet sets defensive browser security headers automatically, and the 2 MB JSON cap blocks huge payload memory attacks.  
- **Files:** `server-side/app.js` (`helmet()` and `express.json({ limit: '2mb' })`).

---

### Testing

**Q61. Which test framework does CampusConnect's backend use and why?**  
- **Technical Answer:** It uses Node.js's built-in `node:test` and `node:assert/strict` (`node --test tests/*.test.js` in `server-side/package.json`), avoiding external test runner dependencies like Jest/ESM transform configuration issues.  
- **Simple Explanation:** Native `node:test` works out of the box with ES Modules and keeps the dependency tree lean.  
- **Files:** `server-side/package.json`, `server-side/tests/*.test.js`.

**Q62. How do the controller tests run reliably without needing a live MongoDB Atlas connection?**  
- **Technical Answer:** Tests use Node's built-in `mock.method(Model, ...)` inside `tests/*.test.js` (with `mock.restoreAll()` in `afterEach`/`beforeEach`) to stub Mongoose static/query chains (`User.findOne`, `Event.find`, `Registration.create`, `Payment.aggregate`, etc.) with controlled in-memory fixtures.  
- **Simple Explanation:** Instead of slowing down tests or needing Atlas credentials in CI, tests temporarily replace Mongoose DB calls with predictable mock functions and restore them afterward.  
- **Files:** `server-side/tests/authAndModels.test.js`, `events.test.js`, `registrationsPaymentsNotifications.test.js`, `admin.test.js`.

**Q63. How do tests verify real Express HTTP routing and RBAC (`401`/`403`) if controllers are mocked?**  
- **Technical Answer:** Integration suites (`Phase 1`, `Event Routes HTTP RBAC`, `Phase 9.1`, `Admin Routes HTTP Security & RBAC`) bind the actual `app` from `app.js` onto an ephemeral loopback server (`http.createServer(app).listen(0, '127.0.0.1')`), send real `fetch()` HTTP requests with/without `Authorization: Bearer` tokens generated by `generateToken()`, and verify live middleware, Helmet headers, `401`/`403`, and JSON `404` responses end-to-end.  
- **Simple Explanation:** Real HTTP requests travel through `app.js`, Helmet, CORS, routes, `protect`, and `authorize` on localhost, verifying actual Express wiring rather than just isolated functions.  
- **Files:** `server-side/tests/authAndModels.test.js`, `server-side/tests/admin.test.js` (ephemeral `http.createServer` HTTP suites).

**Q64. Why does `authLimiter` skip requests during tests (`skip: () => process.env.NODE_ENV === 'test'`)?**  
- **Technical Answer:** Automated test suites often run multiple `/auth/*` requests from `127.0.0.1` within milliseconds. Skipping rate limits when `NODE_ENV === 'test'` ensures tests don't flake with `429 Too Many Requests`, while keeping protection active in development and production.  
- **Simple Explanation:** Rate limiting stops brute-force users in production, not our own automated test runner on localhost.  
- **Files:** `server-side/middleware/rateLimiter.js` (`authLimiter`).

**Q65. What are the verified test/build results right now, and what gaps still exist?**  
- **Technical Answer:** Currently: `cd server-side && npm test` passes **32/32 tests across 10 suites** (`0` failed, `0` skipped); `cd client-side && npx oxlint` reports **0 errors and 0 warnings across 62 files**; `npm run build` compiles **2277 modules** cleanly. Limitations: tests mock Mongoose (so real Mongo unique index errors and `$lookup` aggregations aren't exercised against a real `mongod`/`mongodb-memory-server`), no live Razorpay sandbox HTTP call is tested automatically, and `client-side/` lacks automated Vitest/Playwright tests.  
- **Simple Explanation:** All 32 backend tests plus frontend linting and build pass cleanly, though full real-Mongo integration tests and automated UI tests are future improvements.  
- **Files:** `server-side/tests/*.test.js`, `client-side/package.json`.

---

## CHAPTER 21: CODE EXPLANATION AND IMPORTANT IMPLEMENTATION DECISIONS

| # | Implementation Decision | Why It Was Chosen in CampusConnect | Exact Codebase Anchor |
| :--- | :--- | :--- | :--- |
| **1** | **Decoupled Client (`client-side/`) & Server (`server-side/`)** | Enables static global CDN deployment (Vercel) for Vite/React while keeping sensitive DB/JWT/Razorpay operations on an API server (Render), communicating via JSON REST APIs + CORS allowlist. | `client-side/vercel.json`, `server-side/app.js` |
| **2** | **Separating `server.js` from `app.js`** | `app.js` creates the configured Express instance cleanly without DB boot side-effects so test suites can spin up ephemeral HTTP servers; `server.js` handles `.env`, `connectDB()`, `seedAdmin()`, and `listen()`. | `server-side/server.js`, `server-side/app.js` |
| **3** | **Ordered Express Middleware Pipeline (`protect`, `optionalAuth`, `authorize`, `authLimiter`, `errorHandler`)** | Centralizes cross-cutting authentication, role verification, anti-bruteforce throttling, and error formatting once rather than duplicating auth checks and `try/catch` DB error parsers inside 31 controller functions. | `server-side/middleware/*.js` |
| **4** | **Separating Routes, Controllers, and `notificationService`** | Keeps route files declarative (HTTP path + RBAC gate), keeps controllers focused on domain coordination, and shares `createNotification`/`createBulkNotifications` across 4 controllers cleanly. | `server-side/routes/*.js`, `controllers/*.js`, `services/notificationService.js` |
| **5** | **Mongoose Schemas with Hooks, Compound Indexes & `toJSON`** | Enforces strict domain enums (`EVENT_STATUSES`, `USER_ROLES`), automatic `bcryptjs` hashing (`pre('save')`), DB-level duplicate registration immunity (`{ student: 1, event: 1 }`), fast unread notification indexes, and stripped password hashes. | `server-side/models/*.js` |
| **6** | **Stateless JWT + Live DB `status === 'active'` Check in `protect`** | Provides seamless cross-origin Bearer authentication across Vercel/Render while still letting Admins suspend any user instantaneously without waiting 7 days for token expiry. | `server-side/utils/token.js`, `middleware/authMiddleware.js` |
| **7** | **`bcryptjs` Cost 10 + `select: false`** | Pure-JS salted adaptive password hashing (no native C++ compile friction across macOS/Render Linux), hidden from queries by default so password hashes cannot leak accidentally. | `server-side/models/User.js` |
| **8** | **Centralized Axios (`api.js`) + Domain Service Modules** | Keeps components free of raw fetch boilerplate, injects Bearer tokens uniformly, translates `401` into a `campusconnect:unauthorized` Context event, and isolates API URL paths inside `services/*.js`. | `client-side/src/services/api.js`, `*Service.js` |
| **9** | **Multi-Layer Role & Ownership RBAC** | Combines client UX guards (`ProtectedRoute`/`GuestOnlyRoute`) with hard API route guards (`authorize`) and horizontal owner checks (`String(event.organizer) === String(req.user._id)`). | `client-side/src/utils/protectedRoute.jsx`, `server-side/middleware/roleMiddleware.js`, `controllers/eventController.js` |
| **10** | **Reusable UI Primitives + Separated Context Files** | Reduces JSX duplication across 20 pages via shared `Modal`, `ConfirmDialog`, `MetricCard`, `StatusBadge`, `EventCard`, and `RegistrationModal`, while split `*ContextInstance.js` modules preserve Vite Fast Refresh and 0-warning `oxlint`. | `client-side/src/components/`, `client-side/src/context/` |
| **11** | **Strict Env Validation (`db.js`, `razorpay.js`, `token.js`, `adminSeed.js`) & `VITE_` Isolation** | Fails loudly at startup/invocation if placeholders or missing secrets exist instead of running insecurely with weak default JWT secrets; keeps `client-side/.env` strictly public (`VITE_*`). | `server-side/config/*.js`, `utils/token.js`, `seeds/adminSeed.js` |
| **12** | **Atomic `$expr` Capacity Increment + Rollback Compensation** | Prevents concurrent seat overbooking in a single atomic `Event.findOneAndUpdate` step and restores `registeredCount` via `-1` if `Registration.create` throws—safe even without a MongoDB replica-set transaction. | `server-side/controllers/registrationController.js`, `paymentController.js` |
| **13** | **Lazy Razorpay SDK Singleton & Server-Authoritative Pricing** | Defers instantiating `Razorpay` until paid flows need it (allowing tests and free-event setups to run smoothly) while ensuring prices (`event.fee * 100`) and `timingSafeEqual` HMAC verification never trust client inputs. | `server-side/config/razorpay.js`, `controllers/paymentController.js` |
| **14** | **`vercel.json` SPA Rewrite + Regex Search Escaping** | Solves Vercel nested-route browser-refresh 404s cleanly with `/(.*) -> /index.html` and protects backend regex search endpoints via `escapeRegex()`. | `client-side/vercel.json`, `eventController.js`, `adminController.js` |
