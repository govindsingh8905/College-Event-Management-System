# CampusConnect — College Event Management System

![Stack](https://img.shields.io/badge/Stack-MERN%20%2B%20Vite%20%2B%20Tailwind-4f46e5)
![React](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite%208-3525cd)
![Express](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express%204-006693)
![Database](https://img.shields.io/badge/Database-MongoDB%20%2B%20Mongoose-15803d)
![Payments](https://img.shields.io/badge/Payments-Razorpay%20HMAC--SHA256-004d70)
![Tests](https://img.shields.io/badge/Backend%20Tests-32%20Passing%20(node%3Atest)-16a34a)

---

## Table of Contents

1. [Project Title](#1-project-title)
2. [Project Overview](#2-project-overview)
3. [Problem Statement](#3-problem-statement)
4. [Project Objectives](#4-project-objectives)
5. [Key Features](#5-key-features)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Project Structure](#8-project-structure)
9. [User Roles and Permissions](#9-user-roles-and-permissions)
10. [Authentication and Security](#10-authentication-and-security)
11. [Database Design](#11-database-design)
12. [API Overview](#12-api-overview)
13. [Installation and Setup](#13-installation-and-setup)
14. [Environment Configuration](#14-environment-configuration)
15. [Running the Project](#15-running-the-project)
16. [Admin Seed Setup](#16-admin-seed-setup)
17. [Payment Integration](#17-payment-integration)
18. [Testing](#18-testing)
19. [Future Scope](#19-future-scope)
20. [Contributors / Author](#20-contributors--author)
21. [License](#21-license)

---

## 1. Project Title

**CampusConnect — College Event Management System**

---

## 2. Project Overview

**CampusConnect** is a full-stack web application built to centralize college event discovery, registration, fee collection, participant attendance tracking, and administrative governance into a single role-based platform.

It serves four user contexts:

- **Public Visitors:** Browse approved campus events, search and filter by category/date/pricing, inspect event schedules, venues, fees, and live capacity before signing in.
- **Students:** Register accounts, browse events, claim free event passes, complete paid registrations through Razorpay Checkout with server-side signature verification, track registration history and payment receipts, manage profile details, and read in-app notifications.
- **Organizers:** Submit new event proposals (`pending` by default), edit owned events (triggering student update alerts), cancel events (with broadcast cancellation notifications), inspect and filter participant rosters, mark attendance (`present` / `absent`), and review turnout/revenue reports.
- **Administrators:** Monitor campus-wide metrics, approve or reject pending event proposals with mandatory rejection feedback, inspect students, provision organizer accounts, activate or deactivate user accounts, audit payment ledgers, and view campus reports.

---

## 3. Problem Statement

Traditional college event management relies on fragmented tools—messaging groups, standalone form builders, manual spreadsheets, and ad-hoc payment screenshots—creating recurring operational issues addressed by CampusConnect:

- **Disorganized Event Announcements:** Students miss events because schedules and updates are scattered across disparate channels instead of a central catalog with in-app notifications.
- **Manual & Error-Prone Registration Processes:** Checking seat capacities, preventing duplicate registrations, and verifying paid entries manually leads to overbooking and slow check-ins.
- **Difficulty Managing Participants & Attendance:** Organizers lack a unified participant roster with quick `present` / `absent` tracking and CSV export.
- **Lack of Centralized Event Information:** Without a verified approval workflow, unvetted or outdated listings create venue conflicts and confusion around deadlines, fees, and venues.
- **Inefficient Organizer Workflows:** Clubs cannot easily submit proposals for review, publish updates to registered attendees, or view consolidated turnout summaries in one workspace.
- **Limited Administrative Monitoring:** College administrators have no unified visibility into pending event approvals, active student/organizer accounts, Razorpay transaction records, or campus-wide participation reports.

---

## 4. Project Objectives

1. Provide a **single centralized discovery hub** displaying verified (`published`) college events with search, category, date, and pricing filters.
2. Enforce **role-based access control (RBAC)** across dedicated Student, Organizer, and Administrator portals backed by Express JWT authentication and authorization middleware.
3. Prevent **duplicate bookings and capacity overflows** using unique database constraints and atomic capacity updates.
4. Support both **free passes** and **Razorpay online payments** backed by server-side order creation and HMAC-SHA256 signature verification.
5. Streamline **organizer governance** through approval workflows (`pending` → `published` / `rejected`), participant attendance marking, and report generation.
6. Keep users informed via **targeted in-app notifications** for registrations, payments, event approvals, rejections, updates, and cancellations.

---

## 5. Key Features

### Public
- Responsive institutional landing page (`/`) with category navigation and featured events.
- Public event discovery catalog (`/events`) with text search, category filters (`Technical`, `Cultural`, `Sports`, `Academic`, `Workshop`, `Seminar`, `Other`), pricing/date filters, grid/list layout toggle, and pagination.
- Detailed event view (`/events/:id`) displaying event schedule, venue, capacity meter, fee, organizer attribution, and context-aware registration button states.
- Dedicated student authentication routes (`/login`, `/signup`) and institutional login route (`/portal-login`) for Organizers and Administrators.
- Graceful offline preview catalog fallback (`client-side/src/data/mockEvents.js`) on supported UI views when the backend API is unreachable.

### Student
- **Student Dashboard (`/student/dashboard`):** Personalized overview with registration stats, upcoming event cards, recent registrations, and notification preview.
- **Event Registration (`RegistrationModal`):** Free event registration (`POST /api/registrations` / `POST /api/registrations/free`) and paid Razorpay checkout + verification (`POST /api/payments/create-order` & `POST /api/payments/verify`).
- **My Events & Receipts (`/student/my-events`):** View active registrations, registration/attendance status, and Razorpay payment transaction records (`GET /api/registrations/my-events`, `GET /api/payments/my-payments`).
- **Notifications Center (`/student/notifications`):** View unread count, filter notifications, mark individual notifications as read (`PUT /api/notifications/:id/read`), or mark all read (`PUT /api/notifications/read-all`).
- **Profile Management (`/student/profile`):** View and update allowed student profile fields via `GET /api/auth/me` and `PUT /api/auth/me` (role mutation is blocked server-side).

### Organizer
- **Organizer Dashboard (`/organizer/dashboard`):** Summary KPIs across managed events, RSVPs, turnout, and ticketing, plus quick event actions.
- **Create & Edit Events (`/organizer/create-event`):** Live event preview card with form validation; creates `pending` events (`POST /api/events`) requiring admin approval before appearing in public discovery, and supports editing owned events (`PUT /api/events/:id`) which notifies registered students.
- **Manage Events (`/organizer/events`):** Filter owned events across all lifecycle statuses (`pending`, `published`, `rejected`, `cancelled`, `completed`) and cancel events (`DELETE /api/events/:id`) while notifying registered participants.
- **Participants & Attendance (`/organizer/participants`):** Fetch registered students for owned events (`GET /api/events/:id/participants`), search/filter participants by attendance status, and mark individual attendance (`present` / `absent` via `PUT /api/registrations/:id/attendance`).
- **Organizer Reports (`/organizer/reports`):** Event-level turnout and registration summaries.

### Admin
- **Admin Control Center (`/admin/dashboard`):** Campus-wide KPIs (`GET /api/admin/dashboard`), approval queue summary, audit/payment streams.
- **Event Approvals Desk (`/admin/approvals`):** Review events across statuses (`GET /api/admin/events`), approve proposals (`PUT /api/admin/events/:id/approve`), or reject proposals with a mandatory reason (`PUT /api/admin/events/:id/reject`), automatically notifying the event organizer.
- **User Management (`/admin/users`):** Browse students (`GET /api/admin/students`) and organizers (`GET /api/admin/organizers`), provision new organizer accounts (`POST /api/admin/organizers`), and toggle user account status (`PUT /api/admin/users/:id/status` between `active` and `deactivated` with self-deactivation protection).
- **Payment Records (`/admin/payments`):** Inspect platform-wide Razorpay orders and transactions (`GET /api/admin/payments`) with filtering and browser CSV export.
- **Campus Intelligence Reports (`/admin/reports`):** Aggregated campus metrics, category distribution, and turnout reporting (`GET /api/admin/reports`). Admins can also publish events directly as `published` via `POST /api/events`.

---

## 6. Technology Stack

| Layer | Technology | Role in CampusConnect |
| :--- | :--- | :--- |
| **Frontend UI** | React (`react` v19.3.1), React DOM | Component-driven SPA for public, student, organizer, and admin interfaces |
| **Build Tool** | Vite (v8.4.0), `@vitejs/plugin-react` | Fast dev HMR and optimized code-split production bundles (`dist/`) |
| **Styling** | Tailwind CSS (v3.4.19), PostCSS, Autoprefixer | Design-token styling matching the Academic Kinetic palette (`Plus Jakarta Sans` & `Inter`) |
| **Routing** | React Router DOM (v7.18.7) | Lazy-loaded role-guarded SPA routing (`ProtectedRoute`, `GuestOnlyRoute`) |
| **HTTP Client** | Axios (v1.21.1) | Centralized API client with `VITE_API_BASE_URL`, Bearer token injection, and `401` handling |
| **Icons** | Lucide React (v1.82.0), Google Material Symbols | Consistent UI iconography across dashboards, tables, and navigation |
| **Frontend Linter** | Oxlint (v1.94.0) | Static analysis and React Hooks lint rules across `client-side/src/` |
| **Backend Runtime** | Node.js (ESM `"type": "module"`) | Asynchronous REST API runtime |
| **Web Framework** | Express.js (v4.21.2) | Middleware pipeline, modular route mounting, and JSON API handling |
| **Database & ODM** | MongoDB + Mongoose | Persistent document models (`User`, `Event`, `Registration`, `Payment`, `Notification`), validation, and indexes |
| **Authentication** | `jsonwebtoken` + `bcryptjs` | Stateless JWT issuance/verification (`{ id, role }`) and salted password hashing (10 rounds) |
| **Payments** | `razorpay` Node SDK + Web Checkout SDK | Server-side order creation and HMAC-SHA256 signature verification (`crypto.timingSafeEqual`) |
| **Security & Ops** | `helmet`, `cors`, `express-rate-limit`, `morgan`, `dotenv` | HTTP security headers, strict `CLIENT_URL` CORS allowlist, auth rate limiting, request logging, env config |
| **Testing** | Node Built-in Test Runner (`node --test`) | Mocked unit/controller + ephemeral HTTP RBAC integration tests (`tests/*.test.js`) |
| **Hosting Targets** | Vercel (`client-side/vercel.json`) & Render | SPA client rewrite rules (`/(.*)` → `/index.html`) and Node API hosting |

---

## 7. System Architecture

CampusConnect uses a **decoupled Client–API–Database architecture**:

```mermaid
flowchart LR
    U["Browser / User (Public, Student, Organizer, Admin)"]

    subgraph FE["Client Tier (client-side: React + Vite + Tailwind)"]
        Router["React Router DOM (PublicLayout / DashboardLayout / Route Guards)"]
        Ctx["AuthContext and NotificationContext"]
        Svc["Axios Service Layer (Bearer JWT + 401 Interceptor)"]
        RzpWeb["Razorpay Checkout Modal"]
    end

    subgraph BE["API and Business Logic Tier (server-side: Node.js + Express)"]
        SecMW["Global Middleware: Helmet, CORS (CLIENT_URL), JSON (2mb), Morgan"]
        Rate["authLimiter (30 req / 15m on Auth endpoints)"]
        AuthMW["Auth and RBAC Middleware (protect / optionalAuth / authorize)"]
        Ctrl["Controllers (Auth, Event, Registration, Payment, Notification, Admin)"]
        NotifSvc["notificationService.js"]
        ErrMW["notFound -> errorHandler"]
    end

    subgraph EXT["External & Data Tier"]
        Mongo["MongoDB Atlas / Local MongoDB<br/>(Mongoose ODM: 5 Collections)"]
        RzpAPI["Razorpay Orders API"]
    end

    U --> Router
    Router --> Ctx --> Svc
    Svc -- "HTTPS JSON REST (/api/*)" --> SecMW
    SecMW --> Rate --> AuthMW --> Ctrl
    SecMW --> AuthMW
    Ctrl --> NotifSvc
    Ctrl --> ErrMW
    Ctrl -- "Mongoose Queries & Atomic Updates" --> Mongo
    NotifSvc --> Mongo
    Ctrl -- "Create Order" --> RzpAPI
    U <--> RzpWeb
    RzpWeb -- "orderId, paymentId, signature -> POST /api/payments/verify" --> Svc
```

1. **Client Tier (`client-side/`):** Renders role-isolated views via lazy-loaded React routes, manages JWT/user state in `AuthContext` (`localStorage`), injects `Authorization: Bearer <token>` on outbound Axios requests, and opens Razorpay Checkout for paid events.
2. **API Tier (`server-side/`):** Applies `helmet()`, strict origin verification against `CLIENT_URL` via `cors()`, `2mb` JSON body limits, auth endpoint rate limiting (`authLimiter`), JWT verification (`protect` / `optionalAuth`), and RBAC guards (`authorize`) before reaching domain controllers and centralized error handling.
3. **Database & Payment Tier:** Express controllers communicate with MongoDB through Mongoose schemas/indexes and invoke Razorpay's Orders API while keeping `RAZORPAY_KEY_SECRET` strictly on the backend.

---

## 8. Project Structure

Actual workspace directory layout:

```text
College Event Management System/
├── PRD.md                                  # Product Requirements Document
├── implementation-plan.md                  # Architecture & phased implementation plan
├── frontend-audit.md                       # Frontend audit report
├── README.md                               # Project documentation
├── design-reference/                       # Google Stitch UI assets & design tokens
│   └── stitch_campusconnect_event_management_system/
│       └── academic_kinetic/DESIGN.md      # Palette & typography design spec
├── client-side/                            # React + Vite + Tailwind CSS SPA
│   ├── index.html                          # HTML shell & Google Fonts links
│   ├── package.json                        # Frontend dependencies & scripts
│   ├── postcss.config.js                   # Tailwind / Autoprefixer setup
│   ├── tailwind.config.js                  # Academic Kinetic colors & font tokens
│   ├── vercel.json                         # SPA rewrite rule for Vercel hosting
│   ├── vite.config.js                      # Vite React bundler config
│   ├── public/favicon.svg                  # App favicon
│   └── src/
│       ├── main.jsx                        # App entry mounting Context Providers
│       ├── App.jsx                         # Lazy-loaded route & layout configuration
│       ├── index.css                       # Global Tailwind directives & base utilities
│       ├── assets/                         # Static visual assets
│       ├── data/mockEvents.js              # Offline preview fallback catalog
│       ├── context/                        # AuthContext, NotificationContext & hooks
│       ├── services/                       # Axios instance + modular API service wrappers
│       ├── utils/                          # Constants, formatters, validators, ProtectedRoute
│       ├── components/
│       │   ├── layout/                     # PublicLayout, DashboardLayout, AuthShell
│       │   ├── common/                     # Navbar, Sidebar, Footer, Modal, StatusBadge, etc.
│       │   └── events/                     # EventCard, EventFilterBar, RegistrationModal
│       └── pages/
│           ├── public/                     # Landing, ExploreEvents, EventDetails, Login/Signup
│           ├── student/                    # StudentDashboard, MyRegistrations, Notifications, Profile
│           ├── organizer/                  # OrganizerDashboard, CreateEvent, ManageEvents, Participants, Reports
│           └── admin/                      # AdminDashboard, EventApprovals, UserManagement, Payments, Reports
└── server-side/                            # Node.js + Express + Mongoose REST API
    ├── server.js                           # Entry point: dotenv -> DB -> adminSeed -> listen
    ├── app.js                              # Express app setup, security middleware & routes
    ├── package.json                        # Backend dependencies, scripts & test command
    ├── config/
    │   ├── db.js                           # MongoDB connection validation & event listeners
    │   └── razorpay.js                     # Lazy Razorpay SDK client initialization
    ├── models/
    │   ├── User.js                         # Student, Organizer, Admin user schema + bcrypt hook
    │   ├── Event.js                        # Event schema, lifecycle status & search indexes
    │   ├── Registration.js                 # Student-event registration & attendance schema
    │   ├── Payment.js                      # Razorpay order/payment record schema
    │   └── Notification.js                 # In-app notification schema & unread index
    ├── middleware/
    │   ├── authMiddleware.js               # protect & optionalAuth JWT verification
    │   ├── roleMiddleware.js               # authorize(...allowedRoles) RBAC guard
    │   ├── rateLimiter.js                  # authLimiter (15m / 30 requests)
    │   └── errorMiddleware.js              # notFound & errorHandler response normalization
    ├── controllers/
    │   ├── authController.js               # Register, login, institutionalLogin, me, updateProfile, logout
    │   ├── eventController.js              # Discovery, organizer view, create, update, cancel, participants
    │   ├── registrationController.js       # Free registration, student history, attendance marking
    │   ├── paymentController.js            # Razorpay order creation, HMAC verification, payment history
    │   ├── notificationController.js       # List notifications, mark one/all as read
    │   └── adminController.js              # Dashboard metrics, approvals, user/organizer mgmt, payments, reports
    ├── routes/
    │   ├── authRoutes.js                   # /api/auth/*
    │   ├── eventRoutes.js                  # /api/events/*
    │   ├── registrationRoutes.js           # /api/registrations/*
    │   ├── paymentRoutes.js                # /api/payments/*
    │   ├── notificationRoutes.js           # /api/notifications/*
    │   └── adminRoutes.js                  # /api/admin/*
    ├── services/
    │   └── notificationService.js          # Single & bulk notification helpers
    ├── seeds/
    │   └── adminSeed.js                    # Idempotent Root Admin seeder
    ├── utils/
    │   └── token.js                        # JWT signing & verification helpers
    └── tests/
        ├── authAndModels.test.js           # HTTP smoke, model validation, JWT, middleware & auth tests
        ├── events.test.js                  # Event controller & HTTP RBAC tests
        ├── registrationsPaymentsNotifications.test.js # Registration, attendance, HMAC payment & alerts tests
        └── admin.test.js                   # Admin controllers & HTTP RBAC tests
```

> Local environment files (`server-side/.env`, `client-side/.env`), dependencies (`node_modules/`), and build artifacts (`client-side/dist/`) are gitignored and excluded from source control.

---

## 9. User Roles and Permissions

| Capability | Public | Student | Organizer | Admin |
| :--- | :---: | :---: | :---: | :---: |
| View published events & event details | Yes | Yes | Yes | Yes |
| Register student account (`/api/auth/register`) | Yes | — | — | — |
| View/update own profile (`GET/PUT /api/auth/me`) | No | Yes | Yes | Yes |
| View & mark own notifications read | No | Yes | Yes | Yes |
| Free & paid event registration + payment history | No | Yes | No | No |
| Create event proposal (`POST /api/events`) | No | No | Yes (`pending`) | Yes (`published`) |
| Edit / cancel owned events & view/mark attendance | No | No | Yes (owned events) | Yes |
| View all events incl. `pending` & `rejected` | No | No | Owned events | All events |
| Approve / reject events & provision organizers | No | No | No | Yes |
| Manage user status (`active` / `deactivated`) | No | No | No | Yes |
| View all platform payments & campus reports | No | No | No | Yes |

---

## 10. Authentication and Security

- **Role-Safe Registration & Dual Login:**
  - `POST /api/auth/register` always creates accounts with role `student` regardless of client payload.
  - `POST /api/auth/login` authenticates students (and active users), while `POST /api/auth/institutional-login` restricts login to `organizer` and `admin` roles, rejecting student accounts.
- **Password Hashing:** `User` uses a Mongoose `pre('save')` hook with `bcryptjs` (salt cost `10`) whenever the password is modified, plus a `comparePassword()` instance method. `User.toJSON` strips `password` and `__v` from serialized responses.
- **JWT Generation & Verification (`server-side/utils/token.js`):**
  - `generateToken(userId, role)` signs `{ id, role }` with `JWT_SECRET` and configurable expiry (`JWT_EXPIRES_IN || '7d'`).
  - `verifyToken(token)` verifies signatures and throws JWT errors caught by `errorHandler`.
- **Authentication Middleware (`server-side/middleware/authMiddleware.js`):**
  - `protect` extracts `Authorization: Bearer <token>`, validates the JWT, fetches `User.findById(decoded.id).select('-password')`, enforces `status === 'active'` (blocking deactivated accounts immediately even with an unexpired token), and attaches `req.user`.
  - `optionalAuth` attaches `req.user` when a valid token exists without blocking anonymous visitors on public event routes.
- **Authorization Middleware (`server-side/middleware/roleMiddleware.js`):**
  - `authorize(...allowedRoles)` checks `req.user` (`401`) and verifies `allowedRoles.includes(req.user.role)` (`403 Forbidden`).
- **Frontend Route Protection & Interceptors:**
  - `client-side/src/utils/protectedRoute.jsx` guards routes using `ProtectedRoute` and `GuestOnlyRoute`.
  - `client-side/src/services/api.js` injects the Bearer token from `localStorage` and intercepts `401` responses (clearing stale session storage). Note: backend `POST /api/auth/logout` is stateless; true token invalidation relies on token expiration or account deactivation.
- **Additional Implemented Safeguards:**
  - `helmet()` security headers.
  - Strict origin checking in `cors()` against comma-separated `CLIENT_URL` values.
  - `express.json({ limit: '2mb' })` payload limit.
  - `authLimiter` (`express-rate-limit`: 30 requests per 15-minute window on `/register`, `/login`, and `/institutional-login`; skipped in `NODE_ENV === 'test'`).
  - Normalized error handling (`notFound`, `errorHandler` masking stack traces outside `NODE_ENV === 'development'`).
  - Role mutation protection in `PUT /api/auth/me` and self-deactivation prevention in `PUT /api/admin/users/:id/status`.

---

## 11. Database Design

CampusConnect stores five primary MongoDB collections modeled via Mongoose:

1. **User (`users`):** Account credentials, `role` (`student` | `organizer` | `admin`), `status` (`active` | `deactivated`), and sparse unique `enrollmentNumber` for students.
2. **Event (`events`):** Event details (`title`, `category`, `date`, `venue`, `capacity`, `fee`, etc.), `status` (`pending` | `published` | `rejected` | `cancelled` | `completed`, default `pending`), `registeredCount` (min `0`), organizer reference (`User`), text search index, and compound `{ status: 1, date: 1 }` index.
3. **Registration (`registrations`):** Links `student` (`User`), `event` (`Event`), and optional `payment` (`Payment`); stores `registrationStatus`, `paymentStatus`, `attendanceStatus` (`unmarked` | `present` | `absent`), and `attendedAt`; enforces uniqueness with `{ student: 1, event: 1 }`.
4. **Payment (`payments`):** Tracks Razorpay orders (`razorpayOrderId` unique, `razorpayPaymentId`, `razorpaySignature`), `amount`, `currency` (`INR`), `status` (`pending` | `successful` | `failed`), and `failureReason`, linked to `student`, `event`, and `registration`.
5. **Notification (`notifications`):** Stores user-targeted alerts (`registration_confirmation`, `payment_confirmation`, `event_approved`, `event_rejected`, `event_updated`, `event_cancelled`, `reminder`), `relatedEvent` (`Event`), `read` flag (default `false`), and compound index `{ user: 1, read: 1, createdAt: -1 }`.

```mermaid
erDiagram
    USER ||--o{ EVENT : "organizes (organizer)"
    USER ||--o{ REGISTRATION : "submits (student)"
    USER ||--o{ PAYMENT : "initiates (student)"
    USER ||--o{ NOTIFICATION : "receives (user)"
    EVENT ||--o{ REGISTRATION : "receives"
    EVENT ||--o{ PAYMENT : "for"
    EVENT ||--o{ NOTIFICATION : "relates to (relatedEvent)"
    PAYMENT ||--o| REGISTRATION : "settles (payment)"

    USER {
        ObjectId _id
        string role "student | organizer | admin"
        string status "active | deactivated"
        string enrollmentNumber "unique sparse"
        string password "bcryptjs hashed"
    }

    EVENT {
        ObjectId _id
        ObjectId organizer "ref User"
        string category "Technical | Cultural | Sports | Academic | Workshop | Seminar | Other"
        string status "pending | published | rejected | cancelled | completed"
        number capacity
        number registeredCount "min 0"
        number fee
        date date
    }

    REGISTRATION {
        ObjectId _id
        ObjectId student "ref User (unique w/ event)"
        ObjectId event "ref Event (unique w/ student)"
        ObjectId payment "ref Payment"
        string registrationStatus
        string paymentStatus
        string attendanceStatus "unmarked | present | absent"
        date attendedAt
    }

    PAYMENT {
        ObjectId _id
        ObjectId student "ref User"
        ObjectId event "ref Event"
        ObjectId registration "ref Registration"
        string razorpayOrderId "unique"
        string razorpayPaymentId
        string razorpaySignature
        number amount
        string currency "INR"
        string status "pending | successful | failed"
        string failureReason
    }

    NOTIFICATION {
        ObjectId _id
        ObjectId user "ref User"
        ObjectId relatedEvent "ref Event"
        string type "7 enum types"
        string title
        string message
        boolean read "default false"
    }
```

---

## 12. API Overview

All routes are mounted under `/api` in `server-side/app.js`.

### Health
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | API health check & timestamp | No | Public |

### Auth (`/api/auth`)
| Method | Endpoint | Purpose | Auth Required | Role | Rate Limited |
| :--- | :--- | :--- | :---: | :--- | :---: |
| `POST` | `/api/auth/register` | Register a new student account | No | Public | `authLimiter` |
| `POST` | `/api/auth/login` | Sign in with email/credentials | No | Public | `authLimiter` |
| `POST` | `/api/auth/institutional-login` | Sign in for Organizer/Admin accounts | No | Public | `authLimiter` |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes (`protect`) | Any active user | No |
| `PUT` | `/api/auth/me` | Update user profile (blocks role change) | Yes (`protect`) | Any active user | No |
| `POST` | `/api/auth/logout` | Stateless logout confirmation | Yes (`protect`) | Any active user | No |

### Events (`/api/events`)
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/events` | List events with filters/pagination (`optionalAuth`) | Optional | Public (`published`) / Owned |
| `GET` | `/api/events/:id` | Get event details & registration metadata (`optionalAuth`) | Optional | Public / Authenticated |
| `GET` | `/api/events/:id/participants` | List event participants & attendance summary | Yes (`protect`) | `organizer`, `admin` |
| `POST` | `/api/events` | Create event (`pending` for Organizer, `published` for Admin) | Yes (`protect`) | `organizer`, `admin` |
| `PUT` | `/api/events/:id` | Update owned event & notify registered students | Yes (`protect`) | `organizer`, `admin` |
| `DELETE` | `/api/events/:id` | Cancel owned event & notify registered students | Yes (`protect`) | `organizer`, `admin` |

### Registrations (`/api/registrations`)
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/api/registrations` | Register authenticated student for free event | Yes (`protect`) | `student` |
| `POST` | `/api/registrations/free` | Alias route to register for free event | Yes (`protect`) | `student` |
| `GET` | `/api/registrations/my-events` | Retrieve student's registrations & event passes | Yes (`protect`) | `student` |
| `PUT` | `/api/registrations/:id/attendance` | Mark participant attendance (`present` / `absent`) | Yes (`protect`) | `organizer`, `admin` |

### Payments (`/api/payments`)
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `POST` | `/api/payments/create-order` | Create Razorpay order & pending `Payment` record | Yes (`protect`) | `student` |
| `POST` | `/api/payments/verify` | Verify HMAC-SHA256 signature & confirm registration | Yes (`protect`) | `student` |
| `GET` | `/api/payments/my-payments` | Retrieve authenticated student's payment history | Yes (`protect`) | `student` |

### Notifications (`/api/notifications`)
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/notifications` | Fetch user notifications & `unreadCount` | Yes (`protect`) | Any active user |
| `PUT` | `/api/notifications/read-all` | Mark all user notifications as read | Yes (`protect`) | Any active user |
| `PUT` | `/api/notifications/:id/read` | Mark single notification as read | Yes (`protect`) | Any active user |

### Admin (`/api/admin`) — All routes enforce `protect` + `authorize('admin')`
| Method | Endpoint | Purpose | Auth Required | Role |
| :--- | :--- | :--- | :---: | :--- |
| `GET` | `/api/admin/dashboard` | Retrieve campus KPI metrics & operational streams | Yes | `admin` |
| `GET` | `/api/admin/events` | List all events across statuses for moderation | Yes | `admin` |
| `PUT` | `/api/admin/events/:id/approve` | Approve & publish event; notify organizer | Yes | `admin` |
| `PUT` | `/api/admin/events/:id/reject` | Reject event with feedback reason; notify organizer | Yes | `admin` |
| `GET` | `/api/admin/students` | List registered student accounts | Yes | `admin` |
| `GET` | `/api/admin/organizers` | List organizer accounts | Yes | `admin` |
| `POST` | `/api/admin/organizers` | Provision a new organizer account | Yes | `admin` |
| `PUT` | `/api/admin/users/:id/status` | Activate or deactivate user (`active` / `deactivated`) | Yes | `admin` |
| `GET` | `/api/admin/payments` | List all payment transactions across campus | Yes | `admin` |
| `GET` | `/api/admin/reports` | Compute campus-wide event & turnout analytics | Yes | `admin` |

---

## 13. Installation and Setup

### Prerequisites
- **Node.js** (v18+ / v20+ LTS recommended with ES Modules & `node --test`)
- **npm**
- **MongoDB Atlas** cluster URI (or local MongoDB instance)
- **Razorpay Test/Live API Keys** (for paid event checkout & order creation)

### 1. Clone the Repository
```bash
git clone https://github.com/govindsingh8905/College-Event-Management-System.git
cd "College Event Management System"
```

### 2. Install Backend Dependencies (`server-side/`)
```bash
cd server-side
npm install
```

### 3. Install Frontend Dependencies (`client-side/`)
```bash
cd ../client-side
npm install
```

---

## 14. Environment Configuration

Create `server-side/.env` and `client-side/.env` manually before starting the application.

> **Note:** Although root `.gitignore` includes an exclusion rule for `.env.example`, `.env.example` template files are not currently committed in this repository. Use the variable tables below and never commit `.env` files or expose secret values.

### Backend (`server-side/.env`)

```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/campusconnect
JWT_SECRET=<your_long_random_jwt_signing_secret>
JWT_EXPIRES_IN=7d
RAZORPAY_KEY_ID=<your_razorpay_key_id>
RAZORPAY_KEY_SECRET=<your_razorpay_key_secret>
ADMIN_NAME=CampusConnect Admin
ADMIN_EMAIL=<your_admin_email>
ADMIN_PASSWORD=<strong_password_min_8_chars>
```

| Variable | Description |
| :--- | :--- |
| `PORT` | Express server port (`server.js` defaults to `5000` if omitted) |
| `NODE_ENV` | `development`, `production`, or `test` (controls Morgan logging, rate-limiter skip, error stacks) |
| `CLIENT_URL` | Allowed CORS frontend origin(s), comma-separated for local + deployed URLs |
| `MONGO_URI` | Valid MongoDB connection string (validated in `config/db.js`; placeholder tokens rejected) |
| `JWT_SECRET` | Secret key used by `utils/token.js` to sign and verify JWT tokens |
| `JWT_EXPIRES_IN` | Token lifetime (defaults to `7d`) |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID used by `config/razorpay.js` |
| `RAZORPAY_KEY_SECRET` | Razorpay Secret Key used for API auth & HMAC-SHA256 signature verification |
| `ADMIN_NAME` | Root Administrator display name for seeding |
| `ADMIN_EMAIL` | Root Administrator login email for `seedAdmin()` |
| `ADMIN_PASSWORD` | Root Administrator password (minimum 8 characters enforced by `adminSeed.js`) |

### Frontend (`client-side/.env`)

```env
VITE_API_BASE_URL=http://localhost:5001/api
VITE_RAZORPAY_KEY_ID=<your_razorpay_public_key_id>
```

| Variable | Description |
| :--- | :--- |
| `VITE_API_BASE_URL` | Base URL for Axios requests in `src/services/api.js` (include trailing `/api`) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Key ID passed to the client Checkout modal |

> Remember that Vite embeds all `VITE_*` variables into the public browser bundle; never place `RAZORPAY_KEY_SECRET`, `JWT_SECRET`, `MONGO_URI`, or `ADMIN_PASSWORD` in `client-side/.env`.

---

## 15. Running the Project

Run both backend and frontend in separate terminals:

**Terminal 1 — Start Backend API (`server-side/`):**
```bash
cd server-side
npm run dev       # Development server with nodemon / file watch
# OR
npm start         # Production start: node server.js
```

**Terminal 2 — Start Frontend App (`client-side/`):**
```bash
cd client-side
npm run dev       # Starts Vite development server (default http://localhost:5173)
```

Additional frontend scripts in `client-side/package.json`:
```bash
npm run build     # Build optimized production bundle into client-side/dist/
npm run preview   # Preview built production assets locally
npm run lint      # Run Oxlint static checks
```

> When deploying the React SPA to Vercel, `client-side/vercel.json` rewrites all paths (`/(.*)`) to `/index.html` so direct browser refreshes on nested routes (e.g., `/student/dashboard`) do not return HTTP 404.

---

## 16. Admin Seed Setup

CampusConnect provides an idempotent administrator seed utility in `server-side/seeds/adminSeed.js`:

- **Automatic Startup Seeding:** On server start (`server-side/server.js`), after `connectDB()` succeeds, `seedAdmin()` checks whether an admin account for `ADMIN_EMAIL` already exists. If absent, it creates the Root Admin user using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (must be at least 8 characters).
- **Manual CLI Seeding:** You can also invoke the seed script directly from `server-side/`:
  ```bash
  cd server-side
  npm run seed:admin
  ```

---

## 17. Payment Integration

Paid event registration uses **Razorpay Orders + Web Checkout + Backend HMAC-SHA256 Verification**:

1. Student triggers paid checkout in `client-side/src/components/events/RegistrationModal.jsx`.
2. Frontend calls `POST /api/payments/create-order` (`paymentController.js`), which initializes the lazy Razorpay SDK client (`config/razorpay.js`), creates a Razorpay Order on the server, and persists a `pending` `Payment` document.
3. Frontend opens the Razorpay Web Checkout modal using `VITE_RAZORPAY_KEY_ID` and the server-generated `orderId`.
4. Upon payment completion, Razorpay returns `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` to the client handler, which forwards them to `POST /api/payments/verify`.
5. Backend (`verifyPayment`) recomputes the HMAC-SHA256 digest using `RAZORPAY_KEY_SECRET`, compares signatures in constant time with `crypto.timingSafeEqual`, rejects tampered signatures (recording `status: 'failed'`), handles already-verified payments idempotently, atomically reserves a seat on `Event`, creates the `Registration`, marks `Payment` as `successful`, and creates in-app confirmation notifications.

### Current Limitations
- **No Razorpay Webhook Endpoint:** Server-to-server Razorpay webhooks (e.g., `payment.captured` / `payment.failed`) are not implemented. Confirmation currently depends on the client callback reaching `POST /api/payments/verify`.
- **No Automated Refund Flow:** Cancelling an event marks the event `cancelled` and notifies registered students, but does not initiate automated Razorpay refunds.
- **Backend-Required Checkout:** Paid checkout and registration in `RegistrationModal` strictly require an active backend server (`POST /api/payments/create-order` and `/verify`); while public discovery views and `adminService` provide offline preview fallbacks when the API is unreachable, `RegistrationModal` never simulates offline payment success.

---

## 18. Testing

Backend automated tests use Node's built-in test runner (`node --test tests/*.test.js` in `server-side/package.json`):

- `server-side/tests/authAndModels.test.js` — Express HTTP smoke checks (`/api/health`, 401/404 responses), Mongoose model validations/indexes, JWT signing/verification, middleware (`protect`, `authorize`), auth controllers, and idempotent `seedAdmin()`.
- `server-side/tests/events.test.js` — Event controller logic (`published` visibility, organizer status views, ownership checks, capacity rules, notifications) and `/api/events` HTTP RBAC tests.
- `server-side/tests/registrationsPaymentsNotifications.test.js` — Free registration atomicity/duplicate guards, participant attendance tracking, Razorpay HMAC-SHA256 verification (valid vs tampered signatures), notification controllers, and HTTP RBAC checks.
- `server-side/tests/admin.test.js` — Admin dashboard KPI aggregation, event approve/reject notifications, organizer provisioning, user status toggling with self-protection, empty-state-safe reporting, and `/api/admin/*` HTTP RBAC tests.

### Verified Verification Runs

- **Backend Tests (`cd server-side && npm test`):**
  - **Result:** **32 tests across 10 suites — 32 passed, 0 failed, 0 skipped.**
  - **Scope Note:** Controller tests stub Mongoose model methods and Express HTTP integration suites run in-process against ephemeral local ports without requiring a live MongoDB database or live Razorpay API network call.
- **Frontend Lint (`cd client-side && npx oxlint`):**
  - **Result:** **0 warnings, 0 errors across 62 files (104 rules).**
- **Frontend Production Build (`cd client-side && npm run build`):**
  - **Result:** **2277 modules transformed and built cleanly (`dist/`) in 861ms.**
  - **Scope Note:** No automated frontend component unit tests or browser E2E tests (e.g., Vitest / Playwright) are currently configured in `client-side/`.

---

## 19. Future Scope

The following enhancements are **not currently implemented** and represent natural next steps:

- Razorpay server-side **webhook endpoint** for asynchronous payment reconciliation and automated refund processing on event cancellation.
- Transactional **email/SMS notifications** (e.g., SMTP / SendGrid / Twilio) alongside in-app notifications.
- Cloud object storage integration (e.g., S3 / Cloudinary) for uploading custom event banner images instead of URL/SVG inputs.
- **QR-code digital passes** and mobile scanner check-in for faster event-day attendance verification.
- Server-side **token revocation / refresh token** support for explicit session invalidation on logout.
- Automated **frontend Vitest and Playwright E2E test suites**.
- Event waitlists and automated capacity promotion.

---

## 20. Contributors / Author

- **Author / Maintainer:** `[Add Author / Developer Name]`
- **Institution / Program:** `[Add College / Department Name]`
- **Repository:** [College-Event-Management-System](https://github.com/govindsingh8905/College-Event-Management-System)

---

## 21. License

`server-side/package.json` specifies the **`ISC`** license; no dedicated root `LICENSE` file or `client-side` license declaration is currently present in the repository. Add a root `LICENSE` file (such as MIT or ISC) before distributing publicly if explicit repository-wide licensing terms are required.
