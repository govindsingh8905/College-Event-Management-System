# CampusConnect — Full-Stack Implementation Plan
## Enterprise College Event Management System

**Document Version:** 1.0  
**Status:** Awaiting Architecture Approval  
**Source of Truth:** `PRD.md`  
**Design Reference:** Google Stitch Design System (`academic_kinetic`, `design-reference/stitch_campusconnect_event_management_system`)  
**Target Platform:** Web Application (Responsive Desktop, Tablet, Mobile)  

---

## 1. Executive Architecture & Technology Stack

The system follows a clean, decoupled client-server architecture with strict separation of concerns, enterprise security posture, and a modular domain-driven code organization.

```
CampusConnect Architecture
┌─────────────────────────────────────────────────────────────────────────┐
│                          Client Tier (Vite + React)                     │
│  - Tailwind CSS (Academic Kinetic tokens: Plus Jakarta Sans / Inter)     │
│  - React Router DOM (Role-guarded route trees: Student, Org, Admin)    │
│  - Axios Client (Interceptors for Bearer JWT, automated 401 handling)  │
│  - Razorpay Checkout Modal SDK integration                             │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ JSON REST APIs (Bearer Auth)
┌────────────────────────────────────▼────────────────────────────────────┐
│                        API & Business Logic (Express.js)                │
│  - Security: Helmet, CORS, Express Rate Limit                           │
│  - Authentication & RBAC: JWT verification, role permission middleware  │
│  - Controllers: Auth, Events, Registrations, Payments, Admin, Alerts   │
│  - Services: Razorpay Order Creation & HMAC-SHA256 Signature Validator  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Mongoose ODM
┌────────────────────────────────────▼────────────────────────────────────┐
│                       Data Layer (MongoDB Atlas)                        │
│  - Collections: Users, Events, Registrations, Payments, Notifications   │
│  - Compound indexes for unique attendance & registration idempotency    │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Technology Stack Specifications

| Layer | Technology | Specification / Version | Role in Architecture |
| :--- | :--- | :--- | :--- |
| **Frontend Runtime** | React.js | v18.3+ | Component-driven declarative UI |
| **Build & Tooling** | Vite | v5+ / v6 | Ultra-fast HMR, optimized production bundler |
| **Styling & Tokens** | Tailwind CSS | v3.4+ | Utility-first CSS using Academic Kinetic color system |
| **Typography** | Google Fonts | Plus Jakarta Sans & Inter | Primary display headlines & transactional UI |
| **Icons** | Material Symbols Outlined / Lucide React | Modern Web Icons | Consistent administrative & UI iconography |
| **Client Routing** | React Router DOM | v6.23+ | Client-side SPA routing with Protected Route guards |
| **HTTP Client** | Axios | v1.7+ | Configured API instance with interceptors |
| **Backend Runtime** | Node.js | v20+ LTS | Asynchronous server execution environment |
| **Server Framework**| Express.js | v4.19+ | REST API routing, middleware pipeline |
| **Database ODM** | Mongoose | v8.4+ | Schema definitions, validation, compound indexing |
| **Database** | MongoDB Atlas | v7.0+ | Managed cloud document store |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`) & `bcryptjs` | SHA-256 / 10 salt rounds | Stateless auth tokens & secure password hashing |
| **Payment Gateway** | Razorpay Node SDK & Razorpay Web Checkout | API v1 | Server-side order creation & HMAC verification |
| **Security & Utilities** | `cors`, `helmet`, `express-rate-limit`, `dotenv` | Production standard | Strict headers, CORS whitelist, anti-bruteforce |

---

## 2. Directory & Folder Structure

The project will be organized in a clean client/server monorepo layout within the root repository:

```
College Event Management System/
├── PRD.md                                 # Product Requirements Document (Source of Truth)
├── implementation-plan.md                 # Complete Architectural Implementation Plan
├── design-reference/                      # UI/UX reference designs from Google Stitch
│   └── stitch_campusconnect_event_management_system/
│       ├── academic_kinetic/              # Design tokens & specification
│       ├── campusconnect_landing_page/
│       ├── student_login_campusconnect/
│       ├── student_signup_campusconnect/
│       ├── organizer_admin_login_campusconnect/
│       ├── student_dashboard_campusconnect/
│       ├── explore_events_campusconnect/
│       ├── event_details_hacknova_2025/
│       ├── organizer_dashboard_campusconnect/
│       ├── create_new_event_campusconnect/
│       ├── participant_attendance_management_campusconnect/
│       └── admin_dashboard_campusconnect/
├── client/                                # React.js + Vite + Tailwind CSS Frontend
│   ├── index.html                         # Injects Plus Jakarta Sans, Inter, Material Symbols
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js                 # Academic Kinetic design theme extension
│   ├── postcss.config.js
│   ├── .env.example                       # VITE_API_BASE_URL, VITE_RAZORPAY_KEY_ID
│   └── src/
│       ├── main.jsx                       # App entry point
│       ├── App.jsx                        # Root router configuration
│       ├── index.css                      # Tailwind base directives & custom scrollbars
│       ├── assets/                        # Static assets, fallback event banners
│       ├── context/
│       │   ├── AuthContext.jsx            # User state, token management, login/logout
│       │   └── NotificationContext.jsx    # Real-time unread badge count & in-app toast
│       ├── services/
│       │   ├── api.js                     # Axios instance with Authorization Bearer header
│       │   ├── authService.js             # Login, register, getMe, logout
│       │   ├── eventService.js            # Events discovery, details, CRUD, approvals
│       │   ├── registrationService.js     # Free RSVP, My Events, participants, attendance
│       │   ├── paymentService.js          # Razorpay order creation & signature verification
│       │   ├── adminService.js            # User management, system metrics, reports
│       │   └── notificationService.js     # Fetch alerts, mark as read
│       ├── components/
│       │   ├── common/
│       │   │   ├── Navbar.jsx             # Public & Role-aware navigation header
│       │   │   ├── Sidebar.jsx            # Shared administrative sidebar (Student/Org/Admin)
│       │   │   ├── Footer.jsx             # Institutional footer
│       │   │   ├── StatusBadge.jsx        # Pill indicators (Published, Pending, Confirmed, etc.)
│       │   │   ├── MetricCard.jsx         # KPI statistics counters
│       │   │   ├── CapacityMeter.jsx      # Seat allocation visual progress bar
│       │   │   ├── Modal.jsx              # Reusable accessible dialog
│       │   │   ├── ConfirmDialog.jsx      # Deletion / Rejection approval modal
│       │   │   ├── Pagination.jsx         # Responsive pagination bar
│       │   │   ├── Loader.jsx             # Skeleton & spinner loading states
│       │   │   └── EmptyState.jsx         # Graceful zero-data screens
│       │   ├── events/
│       │   │   ├── EventCard.jsx          # Event card for discovery & dashboards
│       │   │   ├── EventFilterBar.jsx     # Category, date range, search input
│       │   │   └── RazorpayCheckoutModal.jsx # Razorpay client trigger wrapper
│       │   └── layout/
│       │       ├── PublicLayout.jsx       # Layout for Landing, Login, Signup
│       │       └── DashboardLayout.jsx    # Shell with responsive Sidebar, Topbar, Content
│       ├── pages/
│       │   ├── public/
│       │   │   ├── LandingPage.jsx        # Stitch CampusConnect Landing Page
│       │   │   ├── ExploreEventsPage.jsx  # Stitch Explore Events Page
│       │   │   ├── EventDetailsPage.jsx   # Stitch Event Details (HackNova 2025 layout)
│       │   │   ├── StudentLoginPage.jsx   # Student authentication
│       │   │   ├── StudentSignupPage.jsx  # Student enrollment form
│       │   │   └── InstitutionalLoginPage.jsx # Combined Organizer / Admin portal login
│       │   ├── student/
│       │   │   ├── StudentDashboardPage.jsx # Stitch Student Dashboard (Active passes, KPIs)
│       │   │   ├── MyRegistrationsPage.jsx  # My registered events & digital pass status
│       │   │   ├── NotificationsPage.jsx    # In-app alerts list
│       │   │   └── StudentProfilePage.jsx   # Profile & college credentials
│       │   ├── organizer/
│       │   │   ├── OrganizerDashboardPage.jsx # Stitch Organizer Dashboard
│       │   │   ├── CreateEventPage.jsx      # Stitch Create New Event Form
│       │   │   ├── ManageEventsPage.jsx     # Organizer's owned events table
│       │   │   ├── ParticipantsAttendancePage.jsx # Stitch Gate Attendance & Roster
│       │   │   └── OrganizerReportsPage.jsx # Event turnout & registration metrics
│       │   └── admin/
│       │       ├── AdminDashboardPage.jsx   # Stitch Admin Dashboard (KPIs, revenue)
│       │       ├── EventApprovalsPage.jsx   # Review pending events queue (Approve/Reject)
│       │       ├── UserManagementPage.jsx   # Manage students & create/approve organizers
│       │       ├── PaymentRecordsPage.jsx   # Global transaction ledger
│       │       └── AdminReportsPage.jsx     # Institution-wide summaries
│       └── utils/
│           ├── formatters.js              # Currency (₹), dates, time formatting
│           ├── validators.js              # Email, password strength, enrollment regex
│           └── protectedRoute.jsx         # Role-based route guard component
└── server/                                # Node.js + Express.js Backend
    ├── package.json
    ├── .env.example                       # PORT, MONGO_URI, JWT_SECRET, RAZORPAY keys, ADMIN seed
    ├── server.js                          # Express app entry & HTTP listener
    ├── config/
    │   ├── db.js                          # MongoDB Atlas Mongoose connection with retry
    │   └── razorpay.js                    # Initialized Razorpay SDK client
    ├── models/
    │   ├── User.js                        # User Schema (Student, Organizer, Admin)
    │   ├── Event.js                       # Event Schema with status lifecycle
    │   ├── Registration.js                # Registration Schema with attendance flags
    │   ├── Payment.js                     # Razorpay transaction ledger Schema
    │   └── Notification.js                # In-app notification Schema
    ├── middleware/
    │   ├── authMiddleware.js              # JWT verification (protect)
    │   ├── roleMiddleware.js              # Role-based access enforcement (authorize)
    │   ├── errorMiddleware.js             # Global centralized error handler & 404 catcher
    │   ├── validateMiddleware.js          # Request payload validation helper
    │   └── rateLimiter.js                 # Anti-bruteforce limiter on /auth endpoints
    ├── routes/
    │   ├── authRoutes.js                  # /api/auth
    │   ├── eventRoutes.js                 # /api/events
    │   ├── registrationRoutes.js          # /api/registrations
    │   ├── paymentRoutes.js               # /api/payments
    │   ├── adminRoutes.js                 # /api/admin
    │   └── notificationRoutes.js          # /api/notifications
    ├── controllers/
    │   ├── authController.js              # register, login, institutionalLogin, getMe
    │   ├── eventController.js             # getEvents, getEventById, createEvent, updateEvent, cancelEvent
    │   ├── registrationController.js      # registerFree, getMyEvents, getEventParticipants, markAttendance
    │   ├── paymentController.js           # createRazorpayOrder, verifyPaymentSignature, getMyPayments
    │   ├── adminController.js             # getDashboardMetrics, reviewEvent, manageUsers, getPaymentsLedger
    │   └── notificationController.js      # getNotifications, markAsRead, markAllRead
    ├── services/
    │   └── notificationService.js         # Reusable internal notification generator helper
    └── seeds/
        └── adminSeed.js                   # Secure idempotent admin provisioning script
```

---

## 3. Database Architecture & Mongoose Data Models

The database models strictly fulfill the requirements in PRD Section 9.3 and enforce data consistency, relational references, and query performance.

### 3.1 User Model (`server/models/User.js`)
```javascript
{
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  enrollmentNumber: { 
    type: String, 
    trim: true, 
    sparse: true, // Only students require an enrollment number
    unique: true 
  },
  department: { type: String, trim: true }, // e.g., "Computer Science", "Mechanical"
  password: { type: String, required: true, select: false }, // Hashed with bcrypt
  role: { 
    type: String, 
    enum: ['student', 'organizer', 'admin'], 
    default: 'student', 
    required: true,
    index: true 
  },
  organizationName: { type: String, trim: true }, // For organizers (e.g., "Google Developer Student Club")
  status: { 
    type: String, 
    enum: ['active', 'deactivated'], 
    default: 'active' 
  },
  createdAt: { type: Date, default: Date.now }
}
```

### 3.2 Event Model (`server/models/Event.js`)
```javascript
{
  title: { type: String, required: true, trim: true, index: 'text' },
  description: { type: String, required: true },
  category: { 
    type: String, 
    enum: ['Technical', 'Cultural', 'Sports', 'Academic', 'Workshop', 'Seminar', 'Other'], 
    required: true,
    index: true 
  },
  image: { type: String, required: true }, // Banner image URL
  date: { type: Date, required: true, index: true },
  startTime: { type: String, required: true }, // Format "HH:mm" (e.g., "09:00 AM")
  endTime: { type: String, required: true },
  venue: { type: String, required: true, trim: true },
  registrationDeadline: { type: Date, required: true },
  fee: { type: Number, required: true, min: 0, default: 0 }, // 0 = Free
  capacity: { type: Number, required: true, min: 1 },
  organizer: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'published', 'rejected', 'cancelled', 'completed'], 
    default: 'pending',
    index: true 
  },
  rejectionReason: { type: String, trim: true },
  registeredCount: { type: Number, default: 0, min: 0 },
  createdAt: { type: Date, default: Date.now }
}
```

### 3.3 Registration Model (`server/models/Registration.js`)
```javascript
{
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true,
    index: true 
  },
  registrationStatus: { 
    type: String, 
    enum: ['confirmed', 'cancelled'], 
    default: 'confirmed' 
  },
  paymentStatus: { 
    type: String, 
    enum: ['free', 'pending', 'successful', 'failed'], 
    required: true 
  },
  payment: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Payment',
    default: null 
  },
  attendanceStatus: { 
    type: String, 
    enum: ['unmarked', 'present', 'absent'], 
    default: 'unmarked',
    index: true 
  },
  attendedAt: { type: Date, default: null },
  registrationDate: { type: Date, default: Date.now }
}
// Compound unique index ensuring 1 student per event registration
RegistrationSchema.index({ student: 1, event: 1 }, { unique: true });
```

### 3.4 Payment Model (`server/models/Payment.js`)
```javascript
{
  student: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  event: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true,
    index: true 
  },
  registration: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Registration',
    default: null 
  },
  razorpayOrderId: { type: String, required: true, unique: true, index: true },
  razorpayPaymentId: { type: String, default: null, index: true },
  razorpaySignature: { type: String, default: null },
  amount: { type: Number, required: true }, // in INR
  currency: { type: String, default: 'INR' },
  status: { 
    type: String, 
    enum: ['pending', 'successful', 'failed'], 
    default: 'pending',
    index: true 
  },
  failureReason: { type: String, default: null },
  createdAt: { type: Date, default: Date.now }
}
```

### 3.5 Notification Model (`server/models/Notification.js`)
```javascript
{
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: [
      'registration_confirmation',
      'payment_confirmation',
      'event_approved',
      'event_rejected',
      'event_updated',
      'event_cancelled',
      'reminder'
    ], 
    required: true 
  },
  relatedEvent: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    default: null 
  },
  read: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now }
}
```

---

## 4. API Endpoints Specification & RBAC Matrix

All non-public endpoints require the `Authorization: Bearer <JWT>` header. Access is guarded by `protect` middleware and validated by `authorize('student' | 'organizer' | 'admin')`.

| HTTP Verb | Endpoint | Access Level | Description | Key Request / Response Parameters |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Public | Student self-registration | Req: `name, email, enrollmentNumber, password, confirmPassword` |
| **POST** | `/api/auth/login` | Public | Student login | Req: `email, password` → Res: `{ token, user }` |
| **POST** | `/api/auth/institutional-login` | Public | Organizer & Admin portal login | Req: `email, password` → Res: `{ token, user }` |
| **GET** | `/api/auth/me` | Authenticated | Fetch current profile & role | Res: `{ user }` |
| **POST** | `/api/auth/logout` | Authenticated | Session invalidation acknowledgement | Res: `{ success: true }` |
| **GET** | `/api/events` | Public | Search/filter published events (pagination) | Query: `search, category, date, page, limit` |
| **GET** | `/api/events/:id` | Public | Get single event details with organizer info | Res: `{ event, isRegistered, isSoldOut }` |
| **POST** | `/api/events` | Organizer / Admin | Create event (Defaults to `pending` status) | Req: Event details payload |
| **PUT** | `/api/events/:id` | Organizer (Owner) / Admin | Update owned event details | Req: Modified event fields |
| **DELETE** | `/api/events/:id` | Organizer (Owner) / Admin | Cancel event (sets status to `cancelled`) | Generates notifications to registered students |
| **POST** | `/api/registrations/free` | Student | Register for a free event | Req: `{ eventId }` → Checks capacity & deadline |
| **GET** | `/api/registrations/my-events` | Student | Get all registered events for logged-in student | Res: List of registrations with event & payment data |
| **GET** | `/api/events/:id/participants` | Organizer (Owner) / Admin | Get participant roster for an event | Res: Attendees list with payment & attendance status |
| **PUT** | `/api/registrations/:id/attendance`| Organizer (Owner) / Admin | Update attendance status (`present`/`absent`)| Req: `{ attendanceStatus }` |
| **POST** | `/api/payments/create-order` | Student | Create Razorpay order for paid event | Req: `{ eventId }` → Res: `{ orderId, amount, currency, key }` |
| **POST** | `/api/payments/verify` | Student | Verify HMAC signature & confirm registration | Req: `{ razorpayOrderId, razorpayPaymentId, razorpaySignature, eventId }` |
| **GET** | `/api/payments/my-payments` | Student | View student's personal payment history | Res: Payment receipts list |
| **GET** | `/api/admin/dashboard` | Admin | Overall system metrics & analytics counters | Res: Total students, orgs, events, revenue, pending counts |
| **GET** | `/api/admin/students` | Admin | List and search all student accounts | Query: `search, status, page, limit` |
| **GET** | `/api/admin/organizers` | Admin | List and search all organizer accounts | Res: Organizers list with event counts |
| **POST** | `/api/admin/organizers` | Admin | Provision new verified organizer account | Req: `name, email, organizationName, password` |
| **PUT** | `/api/admin/users/:id/status` | Admin | Toggle user status (`active` / `deactivated`) | Req: `{ status: 'active' \| 'deactivated' }` |
| **GET** | `/api/admin/events` | Admin | Global events list across all statuses | Filter by `pending, published, rejected` |
| **PUT** | `/api/admin/events/:id/approve` | Admin | Approve pending event for publication | Sets status to `published`, alerts organizer |
| **PUT** | `/api/admin/events/:id/reject` | Admin | Reject pending event with feedback | Req: `{ reason }`, sets status to `rejected`, alerts organizer |
| **GET** | `/api/admin/payments` | Admin | Global payment ledger transactions | Res: Detailed transaction records with student & event info |
| **GET** | `/api/notifications` | Authenticated | Get in-app notifications for logged-in user | Res: Array of notifications with unread count |
| **PUT** | `/api/notifications/:id/read` | Authenticated | Mark specific notification as read | Res: `{ success: true }` |
| **PUT** | `/api/notifications/read-all` | Authenticated | Mark all user notifications as read | Res: `{ success: true }` |

---

## 5. UI/UX Design System Mapping (Google Stitch "Academic Kinetic")

The frontend will faithfully mirror the layout, aesthetics, and components provided in `design-reference/stitch_campusconnect_event_management_system`.

### 5.1 Color Tokens & Theme Configuration
Configured in `client/tailwind.config.js`:
- **Canvas Base:** `#FFFFFF` (Card surfaces, clean modals)
- **Canvas Underlay / Sub-surface:** `#FAF8FF` / `#F8FAFC` (Page background)
- **Surface Containers:** `#F2F3FF` (Low), `#EAEDFF` (Container), `#E2E7FF` (High), `#DAE2FD` (Highest)
- **Primary Indigo Accent:** `#4F46E5` (Container CTA), `#3525CD` (Deep Primary Core)
- **Primary Hover:** `#4338CA` / `#6366F1`
- **Text Emphasis:**
  - High Emphasis: `#0F172A` / `#131B2E`
  - Medium Emphasis: `#1E293B` / `#464555`
  - Low Emphasis / Meta: `#64748B` / `#777587`
- **Functional Status Indicators:**
  - Success / Published: Bg `#ECFDF5`, Border `#A7F3D0`, Text `#065F46`, Pulse `#10B981`
  - Pending / Warning: Bg `#FFFBEB`, Border `#FDE68A`, Text `#92400E`
  - Cancelled / Error: Bg `#FFF1F2`, Border `#FECDD3`, Text `#9F1239`
  - Draft / Neutral: Bg `#F1F5F9`, Border `#E2E8F0`, Text `#475569`

### 5.2 Typography Tokens
- **Headings & Display:** `Plus Jakarta Sans` (SemiBold 600, Bold 700) with tightened letter-spacing (`-0.02em`).
- **Body, Inputs & Grids:** `Inter` (Regular 400, Medium 500, SemiBold 600) with `tabular-nums` for prices, dates, and capacities.

### 5.3 Core Reusable UI Component Mappings
1. **Header & Navigation (`Navbar.jsx`):** 64px fixed height with backdrop blur (`backdrop-blur-md`), institutional logo, search bar quick-link, role switcher/badge, notification bell with unread indicator, and user profile dropdown.
2. **Administrative Sidebar (`Sidebar.jsx`):** 256px (`w-64`) fixed sidebar matching Stitch layout with partitioned nav sections (Main Workspace, Event Controls, Institutional Tools) and an active pill highlight (`bg-primary-container text-on-primary-container font-semibold`).
3. **Event Card (`EventCard.jsx`):** Level-1 surface with subtle border, category badge, event thumbnail, date calendar badge, seat capacity progress bar, and "Register / View Details" action button.
4. **Capacity Meter (`CapacityMeter.jsx`):** 6px track with progressive gradient fill (`#4F46E5` transitioning to warning `#F59E0B` and alert `#F43F5E` when capacity exceeds 90%).
5. **Gate Attendance Roster (`ParticipantsAttendancePage.jsx`):** Multi-pane split view with search bar, presence counters (Total, Present, Absent), status chips, and quick-toggle attendance actions.

---

## 6. Detailed Phase-by-Phase Implementation Roadmap

The implementation is structured into 10 sequential, reviewable phases. Each phase contains atomic implementation tasks, explicit dependencies, and validation criteria.

```
Phase Dependency Chain:
Phase 1 (Setup) ──► Phase 2 (DB Models) ──► Phase 3 (Auth & RBAC)
                                                  │
┌─────────────────────────────────────────────────┴───────────────────┐
▼                                                                     ▼
Phase 4 (Design System & Shells)                       Phase 5 (Event Management Core)
│                                                                     │
└─────────────────────────────────┬───────────────────────────────────┘
                                  ▼
                     Phase 6 (Discovery & Details)
                                  │
                                  ▼
                     Phase 7 (Registrations & Razorpay)
                                  │
                                  ▼
                     Phase 8 (Attendance & Roster)
                                  │
                                  ▼
                     Phase 9 (Notifications & Dashboards)
                                  │
                                  ▼
                     Phase 10 (Admin Control, Security & QA)
```

---

### Phase 1 — Project Foundation & Tooling Setup
**Dependencies:** None.  
**Goal:** Initialize both client and server applications with dependencies, environment configurations, and the Academic Kinetic styling system.

#### Sub-Phase 1.1: Backend Initialization
- [ ] Initialize `server/` with `package.json`.
- [ ] Install production dependencies: `express`, `mongoose`, `cors`, `dotenv`, `jsonwebtoken`, `bcryptjs`, `razorpay`, `helmet`, `express-rate-limit`, `morgan`.
- [ ] Install dev dependencies: `nodemon`.
- [ ] Create basic Express app in `server/server.js` with JSON body parser, CORS whitelist, helmet security headers, and health-check route `/api/health`.
- [ ] Create `server/.env.example` with template keys:
  ```env
  PORT=5000
  NODE_ENV=development
  MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/campusconnect?retryWrites=true&w=majority
  JWT_SECRET=your_super_secret_jwt_key_at_least_32_characters
  JWT_EXPIRES_IN=7d
  RAZORPAY_KEY_ID=rzp_test_YourKeyIdHere
  RAZORPAY_KEY_SECRET=YourRazorpaySecretKeyHere
  ADMIN_NAME=Campus Administrator
  ADMIN_EMAIL=admin@campusconnect.edu
  ADMIN_PASSWORD=AdminSecurePass@2026
  ```

#### Sub-Phase 1.2: Frontend Initialization
- [ ] Initialize `client/` using Vite with React template (`npm create vite@latest client -- --template react`).
- [ ] Install dependencies: `tailwindcss`, `postcss`, `autoprefixer`, `react-router-dom`, `axios`, `lucide-react`.
- [ ] Configure `client/tailwind.config.js` with the exact Academic Kinetic color tokens, border radiuses, and font families (`Plus Jakarta Sans`, `Inter`).
- [ ] Link Google Fonts (`Plus Jakarta Sans`, `Inter`, `Material Symbols Outlined`) in `client/index.html`.
- [ ] Create `client/.env.example` with:
  ```env
  VITE_API_BASE_URL=http://localhost:5000/api
  VITE_RAZORPAY_KEY_ID=rzp_test_YourKeyIdHere
  ```
- [ ] Configure Axios base instance in `client/src/services/api.js` with request interceptor for JWT injection and response interceptor for standard error unwrapping.

#### Phase 1 Verification & Testing:
- Run `npm run dev` on client → Serves on `http://localhost:5173` without console warnings.
- Run `npm run server` or `node server.js` on server → Listens on port 5000, `GET /api/health` returns `{ status: "ok" }`.
- Confirm Tailwind styles compile and custom font families load in browser inspection.

---

### Phase 2 — Database Models & MongoDB Atlas Integration
**Dependencies:** Phase 1.  
**Goal:** Establish persistent MongoDB Atlas connection and define all Mongoose schemas with validation and compound indexes.

#### Sub-Phase 2.1: Database Connection Module
- [ ] Implement `server/config/db.js` with connection retry logic, error handling, and connection event listeners (`connected`, `error`, `disconnected`).
- [ ] Validate connection to MongoDB Atlas URI or fallback local MongoDB instance.

#### Sub-Phase 2.2: Mongoose Schemas & Compaction
- [ ] Implement `User.js` model with email uniqueness, enrollment number sparse uniqueness, password exclusion in JSON serialization, and role validation.
- [ ] Implement `Event.js` model with date constraints, minimum fee of 0, status enum, capacity check, and text index on `title` and `venue`.
- [ ] Implement `Registration.js` model with compound unique index `student_1_event_1` to enforce single registration per student per event.
- [ ] Implement `Payment.js` model with unique `razorpayOrderId` and association to student, event, and registration.
- [ ] Implement `Notification.js` model with user index, type enums, and read status boolean.

#### Phase 2 Verification & Testing:
- Start server and confirm log output: `MongoDB Atlas Connected Successfully`.
- Execute test script to create and query temporary records across all 5 models to verify schema constraints, default values, and compound index rejections.

---

### Phase 3 — Authentication, Authorization & Seed System
**Dependencies:** Phase 1, Phase 2.  
**Goal:** Build secure JWT authentication, password hashing with bcrypt, role-based access middleware, and the administrative provisioning seed script.

#### Sub-Phase 3.1: Password Security & Token Generation
- [ ] Implement bcrypt hashing pre-save hook on `User` model (salt rounds: 10).
- [ ] Implement password comparison method `user.comparePassword(candidatePassword)`.
- [ ] Create JWT generation helper `generateToken(userId, role)` with expiration (7 days).

#### Sub-Phase 3.2: Auth Endpoints & Business Logic
- [ ] `POST /api/auth/register`:
  - Validate student email (college format validation).
  - Check for duplicate email or enrollment number.
  - Enforce password strength (minimum 8 characters).
  - Enforce `role = 'student'` (prevent public escalation to organizer/admin).
  - Return JWT token and sanitized student profile.
- [ ] `POST /api/auth/login`:
  - Verify email & password.
  - Block deactivated accounts (`status: 'deactivated'`).
  - Return JWT token, user profile, and role.
- [ ] `POST /api/auth/institutional-login`:
  - Specialized portal login verifying accounts having role `'organizer'` or `'admin'`.
  - Rejects standard student accounts with prompt: `"Please use the Student Portal to log in"`.
- [ ] `GET /api/auth/me`:
  - Returns authenticated user object based on JWT Bearer token.

#### Sub-Phase 3.3: Middleware Pipeline
- [ ] `authMiddleware.js (`protect`)`: Extracts token from `Authorization: Bearer <token>`, verifies signature, attaches `req.user` to request.
- [ ] `roleMiddleware.js (`authorize(...roles)`)`: Validates `req.user.role` against permitted roles; returns `403 Forbidden` if unauthorized.
- [ ] `rateLimiter.js`: Apply 15-minute rate limit on `/api/auth/login` and `/api/auth/register` to prevent credential stuffing.

#### Sub-Phase 3.4: Automated Admin Seed Script
- [ ] Implement `server/seeds/adminSeed.js`:
  - Reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` from `.env`.
  - Checks if an admin account already exists.
  - If not, hashes password and creates the root Admin account with `role: 'admin'`.
  - Hook into server startup or dedicated command `npm run seed:admin`.

#### Phase 3 Verification & Testing:
- Use automated API test scripts to:
  1. Register student → 201 Created.
  2. Attempt duplicate registration → 400 Bad Request with descriptive message.
  3. Register with role `'admin'` in payload → Model/Controller overrides to `'student'`.
  4. Login with correct credentials → 200 OK + JWT.
  5. Login with invalid password → 401 Unauthorized.
  6. Access protected route without token → 401 Unauthorized.
  7. Access organizer route with student token → 403 Forbidden.
  8. Run `npm run seed:admin` and verify admin account creation.

---

### Phase 4 — Shared Layouts, UI Components & Design System
**Dependencies:** Phase 1, Phase 3.  
**Goal:** Implement the responsive shell layouts, navigation bars, and reusable components matching the Academic Kinetic specification from the Stitch designs.

#### Sub-Phase 4.1: Client State Management & Route Guards
- [ ] Implement `AuthContext.jsx`:
  - Global `user`, `token`, `isAuthenticated`, `loading` states.
  - Persists token in `localStorage`.
  - Automated `logout()` clears token and redirects to login.
- [ ] Implement `ProtectedRoute.jsx`:
  - Redirects unauthenticated users to `/login`.
  - Validates `allowedRoles` array (e.g., `['student']`, `['organizer']`, `['admin']`); redirects to unauthorized page or their role dashboard if mismatched.

#### Sub-Phase 4.2: Shell Layouts & Navigation
- [ ] Build `Navbar.jsx`:
  - Sticky glass header with `backdrop-blur-md` and shadow.
  - Logo and platform title "CampusConnect".
  - Dynamic navigation links based on user role.
  - Notification icon with unread badge.
  - User avatar with dropdown containing Profile and Logout.
- [ ] Build `Sidebar.jsx`:
  - Fixed 256px layout matching Stitch administrative shells.
  - Collapsible on mobile / tablet with slide-over drawer.
  - Segmented sections: "Main Workspace", "Event Controls", "Administration".
  - Active route pill indicator with `#4F46E5` background.
- [ ] Build `PublicLayout.jsx` and `DashboardLayout.jsx`.

#### Sub-Phase 4.3: Core Atomic Components
- [ ] Build `MetricCard.jsx` (KPI display with icon, value, label, and trend chip).
- [ ] Build `StatusBadge.jsx` (Color-coded chips for Published, Pending, Rejected, Cancelled, Completed, Present, Absent).
- [ ] Build `CapacityMeter.jsx` (Smooth progress bar showing seats filled vs. total capacity with color transitions).
- [ ] Build `Modal.jsx` and `ConfirmDialog.jsx` (Accessible modal dialog with backdrop blur).
- [ ] Build `Loader.jsx` and `EmptyState.jsx` (Clean iconography and actionable buttons for empty lists).

#### Phase 4 Verification & Testing:
- Test responsive breakpoints across 375px (mobile), 768px (tablet), and 1440px (desktop).
- Verify sidebar drawer toggle behavior on mobile viewports.
- Confirm fonts render as `Plus Jakarta Sans` for headers and `Inter` for body text.

---

### Phase 5 — Event Management Engine (Organizer & Admin Flow)
**Dependencies:** Phase 2, Phase 3, Phase 4.  
**Goal:** Implement complete event creation, validation, editing, submission, and admin approval/rejection lifecycle.

#### Sub-Phase 5.1: Backend Event Controllers & Routes
- [ ] Implement `POST /api/events`:
  - Organizer/Admin only.
  - Validates that `date` is in the future, `registrationDeadline` is before `date`, `capacity >= 1`, `fee >= 0`.
  - Defaults new event status to `'pending'`.
  - If created by admin, auto-publish with status `'published'`.
- [ ] Implement `PUT /api/events/:id`:
  - Validates ownership (`event.organizer.equals(req.user._id)`) or admin role.
  - Prevents editing cancelled or completed events.
- [ ] Implement `DELETE /api/events/:id`:
  - Cancels event (`status: 'cancelled'`).
  - Triggers in-app cancellation notification to all registered attendees.
- [ ] Implement `PUT /api/admin/events/:id/approve`:
  - Admin only.
  - Changes status from `'pending'` to `'published'`.
  - Sends notification to the event organizer.
- [ ] Implement `PUT /api/admin/events/:id/reject`:
  - Admin only.
  - Accepts `rejectionReason`.
  - Changes status to `'rejected'`.
  - Sends notification with reason to the event organizer.

#### Sub-Phase 5.2: Frontend Organizer Event Management
- [ ] Build `CreateEventPage.jsx` matching Stitch `create_new_event_campusconnect`:
  - Form sections: General Details, Schedule & Venue, Registration Rules, Image URL banner.
  - Input fields: Title, Category (Select dropdown), Description (Textarea), Event Date, Start Time, End Time, Venue, Registration Deadline, Registration Fee (₹), Maximum Participant Capacity.
  - Client-side validation with responsive error feedback.
- [ ] Build `ManageEventsPage.jsx`:
  - Tabular list of organizer's own events with filter by status (`All`, `Pending`, `Published`, `Rejected`, `Cancelled`).
  - Action buttons: View Details, Edit Event, Cancel Event.
- [ ] Build `EventApprovalsPage.jsx` (Admin view):
  - Queue of pending event proposals.
  - Review modal displaying complete submission details.
  - "Approve" button and "Reject" button (opens rejection note dialog).

#### Phase 5 Verification & Testing:
- Log in as Organizer → Create event → Verify saved in DB with status `pending`.
- Log in as Student → Verify pending event is NOT visible in public events list.
- Log in as Admin → Review approval queue → Reject with note → Verify organizer receives rejection notification.
- Resubmit/create another event → Admin approves → Verify status changes to `published`.
- Verify published event immediately appears in public explore events listing.

---

### Phase 6 — Student Event Discovery & Event Details
**Dependencies:** Phase 4, Phase 5.  
**Goal:** Build public-facing and student-facing event discovery with search, category filtering, date filtering, and the comprehensive event details page.

#### Sub-Phase 6.1: Backend Event Discovery APIs
- [ ] Enhance `GET /api/events`:
  - Query filters: `status=published`, `category`, `search` (regex or text search on title/venue), `date` (today, this week, this month), `feeType` (free, paid).
  - Pagination support: `page`, `limit`.
  - Sorting: Upcoming dates first (`date: 1`).
  - Returns metadata: `events`, `total`, `totalPages`, `currentPage`.
- [ ] Enhance `GET /api/events/:id`:
  - Populates organizer details (`name`, `organizationName`, `email`).
  - Computes remaining seats (`capacity - registeredCount`).
  - If authenticated student requests, includes `isRegistered: boolean`.

#### Sub-Phase 6.2: Frontend Event Discovery Pages
- [ ] Build `LandingPage.jsx` matching Stitch `campusconnect_landing_page`:
  - Hero banner with CTA to "Explore Events" and "Get Started".
  - Platform statistics strip (Total events hosted, active students, partner clubs).
  - Event category showcase chips.
  - Curated featured events grid.
  - Why CampusConnect value propositions.
- [ ] Build `ExploreEventsPage.jsx` matching Stitch `explore_events_campusconnect`:
  - Search bar for instant keyword filtering.
  - Horizontal category pill filters (All, Technical, Cultural, Sports, Workshop, etc.).
  - Date filter dropdown (All, Upcoming, This Weekend, This Month).
  - Free vs. Paid toggle filter.
  - Grid of `EventCard` components with capacity meter, fee tag, date badge, and "View Details" button.
- [ ] Build `EventDetailsPage.jsx` matching Stitch `event_details_hacknova_2025`:
  - High-resolution hero banner with category tag.
  - Title, organizer verification badge, published date.
  - Key information cards: Date & Time, Venue, Registration Fee, Seats Remaining / Capacity.
  - About Event rich description and rules.
  - Dynamic Registration Action Card:
    - If free: "Register Now — Free" button.
    - If paid: "Pay ₹[fee] & Register" button.
    - If already registered: "You're Registered" badge with link to ticket/pass.
    - If capacity reached: "Sold Out" disabled button.
    - If deadline passed: "Registration Closed" disabled button.

#### Phase 6 Verification & Testing:
- Search for "HackNova" → Only matching events display.
- Filter by "Technical" → Only technical events display.
- Test responsive view on mobile (375px) to ensure filters and cards stack cleanly.
- Verify that sold-out events and past-deadline events disable the registration trigger.

---

### Phase 7 — Event Registration & Razorpay Payment Integration
**Dependencies:** Phase 2, Phase 5, Phase 6.  
**Goal:** Implement free registration flow and full Razorpay end-to-end integration with server-side HMAC-SHA256 signature verification.

#### Sub-Phase 7.1: Free Event Registration Flow
- [ ] Backend: Implement `POST /api/registrations/free`:
  - Guarded by `protect` and `authorize('student')`.
  - Atomic validation:
    1. Event exists and is `published`.
    2. Current time < `registrationDeadline`.
    3. `registeredCount < capacity`.
    4. Student has not already registered (enforced by DB compound unique index).
    5. Event fee == 0 (rejects paid events).
  - Creates `Registration` record with `paymentStatus: 'free'`, `registrationStatus: 'confirmed'`.
  - Increments `event.registeredCount` atomically using `$inc: { registeredCount: 1 }`.
  - Generates in-app notification to student.
- [ ] Frontend: "Register Now" button triggers API call → Shows success modal → Navigates to `My Events`.

#### Sub-Phase 7.2: Razorpay Paid Event Registration Architecture
- [ ] Backend: Configure Razorpay SDK client in `server/config/razorpay.js` using `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
- [ ] Backend: Implement `POST /api/payments/create-order`:
  - Validates student eligibility, capacity, deadline, and `event.fee > 0`.
  - Calculates amount in paise (`event.fee * 100`).
  - Calls `razorpay.orders.create({ amount, currency: 'INR', receipt: ... })`.
  - Creates pending `Payment` record with `status: 'pending'` and `razorpayOrderId`.
  - Returns `{ orderId, amount, currency, key: process.env.RAZORPAY_KEY_ID }`.
- [ ] Frontend: Implement `RazorpayCheckoutModal.jsx`:
  - Dynamically injects `https://checkout.razorpay.com/v1/checkout.js` script.
  - Configures options with `order_id`, `name: 'CampusConnect'`, `prefill: { name, email }`.
  - Handles payment modal dismissal and failure gracefully.
  - On payment success, sends verification payload to backend.
- [ ] Backend: Implement `POST /api/payments/verify`:
  - Receives `razorpayOrderId`, `razorpayPaymentId`, `razorpaySignature`, `eventId`.
  - Server-side cryptographic signature check:
    ```javascript
    const crypto = require('crypto');
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(razorpayOrderId + '|' + razorpayPaymentId)
      .digest('hex');
    const isAuthentic = generatedSignature === razorpaySignature;
    ```
  - If verification fails: Updates `Payment` record to `'failed'` → Returns `400 Payment Verification Failed`.
  - If verification succeeds:
    1. Updates `Payment` record to `'successful'`, saves `razorpayPaymentId` and `razorpaySignature`.
    2. Creates `Registration` record with `paymentStatus: 'successful'`, `registrationStatus: 'confirmed'`, links `payment` ID.
    3. Atomically increments `event.registeredCount`.
    4. Triggers payment confirmation and registration confirmation notifications.
    5. Returns confirmed registration details.

#### Sub-Phase 7.3: Student "My Events" & Registrations View
- [ ] Backend: `GET /api/registrations/my-events` returning all registrations for current student populated with event details.
- [ ] Frontend: Build `MyRegistrationsPage.jsx`:
  - Tabular and card view of enrolled events.
  - Badges: Confirmed pass, payment status (Free / Paid ₹X), attendance status.
  - Event date, venue, organizer contact.

#### Phase 7 Verification & Testing:
- Test free registration:
  - Register student for free event → Verify registration created and `registeredCount` incremented.
  - Attempt registering the same student again → Verify system rejects with "Already registered for this event".
- Test paid registration with Razorpay test keys:
  - Initiate checkout → Confirm Razorpay test modal opens with correct event fee.
  - Complete with test payment success → Verify backend validates HMAC signature, updates payment to `successful`, and creates registration.
  - Test simulated tampered signature → Verify backend rejects payment and does NOT register the student.
  - Verify event displays in student's `My Events` page.

---

### Phase 8 — Participant Management & Gate Attendance Tracking
**Dependencies:** Phase 5, Phase 7.  
**Goal:** Enable organizers to view real-time participant rosters and mark attendance during event check-in matching the Stitch design.

#### Sub-Phase 8.1: Participant Management Backend APIs
- [ ] Implement `GET /api/events/:id/participants`:
  - Guarded by `protect`, checks event ownership or admin role.
  - Returns attendee list with student details (`name`, `email`, `enrollmentNumber`, `department`), `registrationDate`, `paymentStatus`, `attendanceStatus`.
  - Calculates summary metrics: `totalRegistered`, `totalPresent`, `totalAbsent`, `unmarked`.
- [ ] Implement `PUT /api/registrations/:id/attendance`:
  - Accepts `attendanceStatus` (`'present'` | `'absent'`).
  - Sets `attendedAt` timestamp when marked `'present'`.
  - Returns updated registration record.

#### Sub-Phase 8.2: Organizer Attendance UI
- [ ] Build `ParticipantsAttendancePage.jsx` matching Stitch `participant_attendance_management_campusconnect`:
  - Active workspace event selector dropdown.
  - Metric summary tiles: Total Registered, Total Present, Total Absent, Attendance Rate (%).
  - Search input to filter attendees by student name or enrollment number.
  - Status filter tabs (`All`, `Present`, `Absent`, `Unmarked`).
  - Attendee roster data table:
    - Student Name & Avatar.
    - Enrollment Number & Department.
    - Registration Timestamp.
    - Payment Badge (Free / Paid ₹).
    - Gate Status Pill (`Present` in emerald, `Absent` in rose, `Unmarked` in slate).
    - Action toggles: "Mark Present" / "Mark Absent".

#### Phase 8 Verification & Testing:
- Log in as Organizer → Select event with registered students.
- Search for a specific student by enrollment number → Verify instant filtering.
- Toggle attendance to "Present" → Verify status updates immediately on UI and persists in database.
- Confirm summary metrics (Present count, Attendance rate %) dynamically recalculate without page reload.
- Verify organizer cannot view or modify participants of events owned by another organizer.

---

### Phase 9 — In-App Notifications & Role-Specific KPI Dashboards
**Dependencies:** Phase 4, Phase 5, Phase 7, Phase 8.  
**Goal:** Deliver role-specific executive dashboards (Student, Organizer, Admin) and the real-time notification center matching Stitch designs.

#### Sub-Phase 9.1: In-App Notification System
- [ ] Backend: Internal helper `createNotification(userId, title, message, type, relatedEventId)` integrated across all event actions:
  - Student registers → Registration alert.
  - Payment completes → Payment receipt alert.
  - Event approved/rejected → Organizer alert.
  - Event cancelled → Attendee broadcast alert.
- [ ] Backend: Endpoints `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`.
- [ ] Frontend: `NotificationContext.jsx` polling/fetching unread count on route transitions.
- [ ] Frontend: Notification drop-down popover and dedicated `NotificationsPage.jsx` with "Mark All as Read" action.

#### Sub-Phase 9.2: Student Dashboard
- [ ] Build `StudentDashboardPage.jsx` matching Stitch `student_dashboard_campusconnect`:
  - Welcome greeting: "Welcome back, [Student Name]! 👋".
  - Active semester banner.
  - Quick action buttons: "Explore New Events", "My Passes".
  - 4 KPI metric cards: Registered Events, Upcoming Events This Week, Free Passes, Certificates/Completed.
  - "Upcoming Events Timeline": Visual schedule of registered events.
  - "Recommended for You": Dynamic carousel/grid of top published events.

#### Sub-Phase 9.3: Organizer Dashboard
- [ ] Build `OrganizerDashboardPage.jsx` matching Stitch `organizer_dashboard_campusconnect`:
  - Executive header with "Create New Event" primary button.
  - 4 KPI cards: Total Events Hosted, Active/Published Events, Total Registrations, Pending Approvals.
  - "Live Events Performance" table with registered count, capacity progress bar, and quick actions (View Attendees, Edit, Check-in).
  - Recent Registrations activity feed.

#### Sub-Phase 9.4: Admin Dashboard & Reports
- [ ] Build `AdminDashboardPage.jsx` matching Stitch `admin_dashboard_campusconnect`:
  - System health and platform activity header.
  - KPI statistics matrix: Total Students, Total Organizers, Total Events, Pending Approvals, Total Registrations, Gross Revenue Collected (₹).
  - Quick-action shortcuts: Pending Approvals Queue, Manage Users, View Ledger.
  - Recent platform activity log.

#### Phase 9 Verification & Testing:
- Log in as each role → Confirm redirection to proper role dashboard.
- Verify all KPI counts accurately reflect live database queries.
- Trigger actions (e.g. register for event) → Verify notification counter increments and notification item appears in notification list.
- Mark notification as read → Counter decrements appropriately.

---

### Phase 10 — Admin Management, Security Hardening & Acceptance Testing
**Dependencies:** All previous phases.  
**Goal:** Implement student/organizer user administration, transaction ledger reporting, security policies, and verify against PRD Section 15 acceptance criteria.

#### Sub-Phase 10.1: Admin User Management & Transaction Ledger
- [ ] Backend:
  - `GET /api/admin/students`: Filterable student list with account status.
  - `GET /api/admin/organizers`: Organizer directory with event statistics.
  - `POST /api/admin/organizers`: Provision verified organizer account (Name, Email, Organization, Password).
  - `PUT /api/admin/users/:id/status`: Toggle user active/deactivated state.
  - `GET /api/admin/payments`: Paginated transaction ledger with student name, event title, order ID, payment ID, amount, and status.
- [ ] Frontend:
  - Build `UserManagementPage.jsx`: Tabs for Students and Organizers, search filter, account deactivation modal, and "Add Organizer" modal.
  - Build `PaymentRecordsPage.jsx`: Full transaction audit table with status chips and search by order/payment ID.
  - Build `AdminReportsPage.jsx` & `OrganizerReportsPage.jsx`: Tabular summaries of registration turnout and financial totals.

#### Sub-Phase 10.2: Security Hardening & Defenses
- [ ] Enforce CORS origins restriction to trusted client URL in production.
- [ ] Verify Helmet security headers are active on all HTTP responses.
- [ ] Ensure `express-rate-limit` prevents brute-force on auth routes.
- [ ] Audit all controller endpoints for strict role authorization and resource ownership.
- [ ] Verify environment variables and API secrets are never exposed to client-side bundles (only `VITE_` prefixed public keys).
- [ ] Audit client form inputs for HTML/XSS injection vulnerabilities.

#### Sub-Phase 10.3: Complete PRD Acceptance Criteria Verification
Verify all 20 Acceptance Criteria defined in PRD Section 15:
1. [ ] Students can register and log in securely.
2. [ ] Organizers can log in using authorized accounts.
3. [ ] Admin can log in using a separate provisioned account.
4. [ ] Role-based access control works correctly (Students, Organizers, Admins restricted to proper zones).
5. [ ] Students can explore published events.
6. [ ] Students can search and filter events by keyword, category, and date.
7. [ ] Students can register for free events.
8. [ ] Students can register for paid events using Razorpay.
9. [ ] Payment verification is performed on the backend using HMAC-SHA256 signature checking.
10. [ ] Students can view their registrations on `My Events`.
11. [ ] Organizers can create, edit, and cancel their events.
12. [ ] Organizers can view event participants.
13. [ ] Organizers can mark attendance (`present` / `absent`).
14. [ ] Admin can approve and reject events with feedback.
15. [ ] Admin can manage users (view, activate/deactivate, provision organizers).
16. [ ] Admin can view payment records and ledger.
17. [ ] In-app notifications work across all triggers.
18. [ ] The website is fully responsive across desktop, tablet, and mobile.
19. [ ] Unauthorized API access is strictly prevented.
20. [ ] The application operates cleanly and is ready for production demonstration.

---

## 7. Quality Assurance, Testing Strategy & Verification Procedures

### 7.1 Automated API & Contract Testing Plan
- Create an automated API test suite covering:
  - Authentication flow (Register, Login, Token validation, Password hashing).
  - RBAC protection (Attempt unauthorized access on every route).
  - Event lifecycle (Create -> Pending -> Approve -> Published -> Search -> Details).
  - Registration capacity constraints (Prevent registration when capacity = 0).
  - Payment signature verification (Tampered signature rejection, authentic signature confirmation).
  - Attendance modification constraints (Only event owner can update attendance).

### 7.2 Manual Role-Based Journey Scenarios
- **Scenario A (Student Journey):** Register new student → Search "Hackathon" → View event details → Register for free event → Register for paid event using Razorpay test card → Check "My Events" → Check notifications.
- **Scenario B (Organizer Journey):** Login as Organizer → Create paid and free events → Wait for Admin approval → Receive approval notification → View participant roster → Mark attendee check-in → View attendance percentages.
- **Scenario C (Admin Journey):** Login as Admin → Review pending approvals queue → Reject one event with explanation → Approve another event → Deactivate a violating user → Review financial ledger transactions.

---

## 8. Summary & Next Steps

This implementation plan strictly adheres to the **CampusConnect Product Requirements Document (PRD)** and directly maps every component and page to the provided **Google Stitch Academic Kinetic UI/UX design references**.

- **No out-of-scope features** have been introduced (No AI recommendations, No QR scanners, No external emails as mandated by PRD Section 13).
- **All 17 PRD requirements** and **11 Stitch screens** have direct representation in the architecture and phase deliverables.
- **No code will be written or modified** until this implementation plan is formally reviewed and approved by you.

Please review this plan and let me know if you would like any modifications or if you approve proceeding with **Phase 1: Project Foundation & Tooling Setup**.
