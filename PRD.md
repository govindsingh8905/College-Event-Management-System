# CampusConnect
## Product Requirements Document (PRD)

**Product Name:** CampusConnect  
**Product Type:** College Event Management System  
**Version:** 1.0  
**Status:** Development Planning  
**Target Platform:** Web Application  
**Frontend:** React.js + Tailwind CSS  
**Backend:** Node.js + Express.js  
**Database:** MongoDB + Mongoose  
**Payment Gateway:** Razorpay  

---

# 1. Product Overview

CampusConnect is a centralized college event management web application designed to simplify the process of discovering, organizing, registering for and managing college events.

The platform will provide three different user roles: Students, Organizers and Administrators. Each role will have a dedicated dashboard and functionality based on its permissions.

Students will be able to explore upcoming and ongoing events, search events by category or date, view event details, register for events, make payments for paid events and manage their registrations.

Organizers will be able to create, edit, publish and manage events, view registered participants, track attendance and generate basic event reports.

Administrators will be able to manage students, organizers, events, approvals and payment records from a centralized admin dashboard.

The platform will support both free and paid events, with Razorpay integration for secure online event registration payments.

The primary objective is to create a simple, secure, responsive and user-friendly platform that improves event management within a college environment.

# 2. Problem Statement

College events are often managed through multiple disconnected platforms such as WhatsApp groups, Google Forms, spreadsheets and manual registration processes.

These processes create several problems:

- Students have difficulty discovering all college events in one place.
- Event registration information is scattered across multiple platforms.
- Organizers find it difficult to manage participants efficiently.
- Attendance tracking is often manual.
- Paid event registration and payment confirmation can be difficult to manage.
- Students may miss event announcements, updates or cancellation notices.
- Administrators lack centralized visibility into college event activities.

CampusConnect aims to solve these problems by providing a centralized platform for college event discovery, registration, event management and administration.

# 3. Product Objectives

The primary objectives of CampusConnect are:

1. Provide a centralized platform for all college events.
2. Make event discovery and registration easy for students.
3. Simplify event creation and management for organizers.
4. Provide role-based dashboards and access control.
5. Support free and paid event registration.
6. Integrate Razorpay for paid event registration.
7. Allow organizers to manage participants and attendance.
8. Allow administrators to control and monitor the platform.
9. Provide event notifications and basic reports.
10. Deliver a responsive and accessible user interface.

# 4. Target Users

## 4.1 Students

Students are the primary users of the platform.

They will use CampusConnect to:

- Create accounts and log in.
- Discover college events.
- Search and filter events.
- View event details.
- Register for events.
- Pay registration fees.
- Track registration status.
- View registered events.
- Receive notifications.

## 4.2 Organizers

Organizers can be college clubs, event coordinators, student societies or authorized college representatives.

They will use CampusConnect to:

- Access their organizer dashboard.
- Create events.
- Submit events for approval.
- Update event details.
- View registrations.
- Manage participants.
- Mark attendance.
- Generate event reports.

## 4.3 Administrators

Administrators will be responsible for managing and monitoring the overall platform.

They will use CampusConnect to:

- Manage student accounts.
- Manage organizer accounts.
- Approve or reject event submissions.
- Monitor events.
- Manage or deactivate users.
- View payment records.
- Monitor event registrations.
- View platform statistics.

# 5. User Roles and Permissions

The application will implement three role-based access levels.

## 5.1 Student

Students can:

- Register using the student registration form.
- Log in securely.
- View published events.
- Search events.
- Filter events by category and date.
- View event details.
- Register for free events.
- Pay for paid events.
- View their registered events.
- View registration and payment statuses.
- Receive notifications.
- Update their profile.

Students cannot:

- Create or publish events.
- Access organizer dashboards.
- Access admin dashboards.
- Modify other students' registrations.
- Modify payment records.

## 5.2 Organizer

Organizers can:

- Log in through organizer authentication.
- View their dashboard.
- Create events.
- Edit events they own.
- Submit events for approval.
- View their event status.
- View participants registered for their events.
- Manage participant records.
- Mark attendance.
- View basic event reports.

Organizers cannot:

- Access admin functionality.
- Modify other organizers' events.
- Approve their own pending events.
- Modify verified payment records.
- Access unauthorized student or organizer information.

## 5.3 Admin

Administrators can:

- Log in using a dedicated admin account.
- View the admin dashboard.
- View all students.
- View all organizers.
- Create or approve organizer accounts.
- Deactivate accounts.
- View all events.
- Approve or reject event submissions.
- Remove or deactivate inappropriate events.
- View registrations.
- View payment transaction records.
- View basic platform analytics.

Admin accounts must not be created through public registration.

Admin accounts will be created through a secure backend seed process.

# 6. Functional Requirements

## 6.1 Authentication and Authorization

The system shall provide secure authentication and role-based authorization.

### Student Registration

Students shall be able to register using:

- Full name
- College email address
- Enrollment number
- Password
- Confirm password

Registration requirements:

- Email must be unique.
- Enrollment number must be unique.
- Password must meet minimum security requirements.
- Password must be stored using bcrypt hashing.
- Public signup must assign the student role only.
- Registration form must validate input.

### Login

The login system shall support:

- Email and password authentication.
- Authentication error handling.
- Secure session/token handling.
- Role-based redirection.
- Logout functionality.

### Organizer Authentication

Organizer accounts shall be created or approved by the administrator.

Organizers shall not receive organizer permissions merely by selecting an organizer role from a public signup form.

### Admin Authentication

Admin accounts shall be provisioned manually through a secure backend seed process.

Admin login shall provide access to the admin dashboard only after authentication and role verification.

### Security Requirements

- Passwords must never be stored in plaintext.
- JWT authentication must be implemented.
- Authentication and authorization must be enforced on the backend.
- Protected APIs must verify user authentication.
- Role-based middleware must restrict access.
- Users must not be able to change their role through frontend requests.
- Secrets must be stored in environment variables.

## 6.2 Student Dashboard

The student dashboard shall display:

- Welcome message.
- Upcoming events.
- Featured events.
- Event categories.
- Recently published events.
- Registered events.
- Notifications.
- Quick access to event exploration.

The dashboard shall provide navigation to:

- Home
- Explore Events
- My Events
- Notifications
- Profile
- Logout

## 6.3 Event Discovery

Students shall be able to discover events through a centralized event listing page.

The system shall display:

- Event title.
- Event image.
- Category.
- Date.
- Time.
- Venue.
- Registration fee.
- Registration deadline.
- Event status.

The system shall support:

- Search by event name.
- Filter by category.
- Filter by date.
- View upcoming events.
- View ongoing events.
- View event details.

Only approved and published events shall be visible to students in the public event listing.

## 6.4 Event Details

Each event shall have a dedicated event details page.

The page shall contain:

- Event title.
- Event description.
- Event image.
- Event category.
- Organizer information.
- Event date.
- Start time.
- End time.
- Venue.
- Registration deadline.
- Registration fee.
- Maximum participant capacity.
- Registration status.
- Register Now button.

The system shall prevent registration when:

- The registration deadline has passed.
- The event is cancelled.
- The event has reached capacity.
- The student has already registered.
- The event is not published.

## 6.5 Event Registration

Students shall be able to register for events.

### Free Events

For free events:

1. Student opens the event details page.
2. Student clicks Register Now.
3. Backend validates registration eligibility.
4. Backend creates a registration record.
5. Registration is confirmed.
6. Student receives registration confirmation.
7. The event appears in My Events.

### Paid Events

For paid events:

1. Student opens the event details page.
2. Student clicks Register Now.
3. Backend validates registration eligibility.
4. Backend creates a Razorpay order.
5. Razorpay checkout opens.
6. Student completes payment.
7. Backend verifies payment signature.
8. Registration is confirmed only after successful verification.
9. Payment record is saved.
10. Event appears in My Events.

Registration shall be unique per student and event.

## 6.6 My Events

Students shall have a My Events page.

The page shall display:

- Event name.
- Event date.
- Venue.
- Registration status.
- Payment status.
- Event status.
- Registration date.

Students shall be able to view their event registration details.

## 6.7 Organizer Dashboard

The organizer dashboard shall display:

- Total events created.
- Published events.
- Pending events.
- Total registrations.
- Upcoming events.
- Recent registrations.

The organizer shall have access to:

- Dashboard
- My Events
- Create Event
- Participants
- Attendance
- Reports
- Profile
- Logout

## 6.8 Event Creation

Organizers shall be able to create events using an event creation form.

The form shall include:

- Event title.
- Event description.
- Event category.
- Event image.
- Event date.
- Start time.
- End time.
- Venue.
- Registration deadline.
- Registration fee.
- Maximum participant capacity.

The event shall be submitted for admin approval.

New events shall have a pending status by default.

Organizers shall be able to edit their events.

The system shall track event statuses:

- Pending
- Published
- Rejected
- Cancelled
- Completed

## 6.9 Event Approval

Administrators shall be able to review event submissions.

Admin shall be able to:

- View pending events.
- View event details.
- Approve events.
- Reject events.
- Provide rejection reasons.
- Cancel published events when necessary.

Only approved events shall be published and visible to students.

## 6.10 Participant Management

Organizers shall be able to view participants for their own events.

Participant information shall include:

- Student name.
- Enrollment number.
- Email.
- Registration date.
- Payment status.
- Attendance status.

Organizers shall be able to:

- View participants.
- Search participants.
- View registration status.
- Mark attendance.
- View participant counts.

Organizers must not access participants of events they do not own.

## 6.11 Attendance Management

Organizers shall be able to mark attendance manually.

Attendance shall support:

- Present
- Absent

Attendance shall be associated with the event registration record.

Organizers shall be able to view:

- Total registered participants.
- Total present participants.
- Total absent participants.

## 6.12 Notifications

The platform shall provide an in-app notification system.

Notifications shall be generated for:

- Registration confirmation.
- Payment confirmation.
- Event publication.
- Event cancellation.
- Event updates.
- Registration deadline reminders.

Notifications shall be displayed in a notification section.

Users shall be able to view notifications and mark them as read.

For MVP, notifications shall be in-app only. Email and push notifications may be added later.

## 6.13 Payment Management

The platform shall integrate Razorpay for paid event registrations.

### Payment Features

- Create payment orders.
- Open Razorpay checkout.
- Verify payment signatures.
- Record payment transactions.
- Associate payments with students and events.
- Display payment statuses.
- Prevent duplicate successful registrations.
- Handle failed payments.
- Handle payment retries.

### Payment Statuses

- Pending
- Successful
- Failed

### Payment Security

- Razorpay order creation shall be handled by the backend.
- Payment verification shall be handled by the backend.
- Razorpay secret keys shall never be exposed in frontend code.
- Payment success shall not be trusted solely from frontend responses.
- Registration shall be confirmed only after backend payment verification.
- Duplicate payment processing shall be prevented.

Refund management and automated payout management shall not be part of the initial MVP.

## 6.14 Admin Dashboard

The admin dashboard shall display:

- Total students.
- Total organizers.
- Total events.
- Pending event approvals.
- Published events.
- Total registrations.
- Successful payments.
- Recent platform activity.

## 6.15 Student Management

Administrators shall be able to:

- View students.
- Search students.
- View student profiles.
- Deactivate student accounts.
- Reactivate accounts when appropriate.

## 6.16 Organizer Management

Administrators shall be able to:

- View organizers.
- Create organizer accounts.
- Approve organizers.
- Deactivate organizers.
- View organizer event activity.

## 6.17 Reports

The platform shall provide basic reports.

### Organizer Reports

- Total registrations per event.
- Total attendance.
- Total absent participants.
- Event participant list.

### Admin Reports

- Total events.
- Total registrations.
- Total students.
- Total organizers.
- Successful payment records.

Reports shall initially be displayed in the dashboard and tables.

Exporting reports to CSV or PDF may be added later.

# 7. User Workflows

## 7.1 Student Workflow

Student Registration/Login  
↓  
Student Dashboard  
↓  
Explore Events  
↓  
Select Event  
↓  
View Event Details  
↓  
Register for Event  
↓  
Free Registration OR Razorpay Payment  
↓  
Backend Registration/Payment Verification  
↓  
Registration Confirmation  
↓  
My Events

## 7.2 Organizer Workflow

Organizer Login  
↓  
Organizer Dashboard  
↓  
Create Event  
↓  
Submit Event  
↓  
Admin Approval  
↓  
Event Published  
↓  
Receive Registrations  
↓  
Manage Participants  
↓  
Mark Attendance  
↓  
Generate Report

## 7.3 Admin Workflow

Admin Login  
↓  
Admin Dashboard  
↓  
Manage Students and Organizers  
↓  
Review Event Submissions  
↓  
Approve or Reject Events  
↓  
Manage Published Events  
↓  
View Registrations and Payments  
↓  
View Reports

# 8. UI/UX Requirements

The application shall follow a modern SaaS-style UI design.

### Design Principles

- Clean and minimal design.
- Responsive layouts.
- Consistent typography.
- Consistent spacing.
- Clear navigation.
- Easy-to-understand forms.
- Reusable UI components.
- Accessible contrast.
- Simple dashboard layouts.
- Avoid unnecessary animations.
- Avoid overly complex UI.

### Design Inspiration

The UI/UX shall be designed using Google Stitch.

The generated designs shall be used as references for React frontend implementation.

### Common Components

- Navbar.
- Sidebar.
- Event cards.
- Search bar.
- Category filters.
- Date filters.
- Forms.
- Tables.
- Status badges.
- Modals.
- Notifications.
- Pagination.
- Loading states.
- Empty states.
- Error messages.

### Responsive Design

The application shall support:

- Desktop.
- Tablet.
- Mobile.

Student-facing event discovery shall be optimized for mobile usage.

# 9. Technical Architecture

## 9.1 Frontend

Technology:

- React.js.
- Vite.
- Tailwind CSS.
- React Router.
- Axios.

Frontend responsibilities:

- UI rendering.
- Navigation.
- Form handling.
- Client-side validation.
- API integration.
- Authentication state.
- Role-based navigation.
- Dashboard rendering.

## 9.2 Backend

Technology:

- Node.js.
- Express.js.
- JWT.
- bcrypt.
- Mongoose.
- Razorpay SDK.

Backend responsibilities:

- Authentication.
- Authorization.
- API management.
- Event management.
- Registration management.
- Payment processing.
- Payment verification.
- Attendance management.
- Notifications.
- Data validation.

## 9.3 Database

Database: MongoDB.

The application shall initially use the following collections:

### User

Stores student, organizer and admin account information.

Fields:

- Name.
- Email.
- Enrollment number, where applicable.
- Password hash.
- Role.
- Account status.
- Created date.

### Event

Stores event information.

Fields:

- Title.
- Description.
- Category.
- Image.
- Date.
- Start time.
- End time.
- Venue.
- Registration deadline.
- Fee.
- Capacity.
- Organizer reference.
- Status.
- Created date.

### Registration

Stores student event registration information.

Fields:

- Student reference.
- Event reference.
- Registration status.
- Payment status.
- Attendance status.
- Registration date.

### Payment

Stores payment transaction information.

Fields:

- Student reference.
- Event reference.
- Registration reference.
- Razorpay order ID.
- Razorpay payment ID.
- Amount.
- Payment status.
- Payment verification information.
- Created date.

### Notification

Stores in-app notifications.

Fields:

- User reference.
- Title.
- Message.
- Notification type.
- Read status.
- Created date.

# 10. API Requirements

The backend shall expose REST APIs.

## Authentication APIs

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

## Event APIs

- GET /api/events
- GET /api/events/:id
- POST /api/events
- PUT /api/events/:id
- DELETE /api/events/:id

## Registration APIs

- POST /api/registrations
- GET /api/registrations/my-events
- GET /api/events/:id/participants
- PUT /api/registrations/:id/attendance

## Payment APIs

- POST /api/payments/create-order
- POST /api/payments/verify
- GET /api/payments/my-payments

## Admin APIs

- GET /api/admin/dashboard
- GET /api/admin/students
- GET /api/admin/organizers
- GET /api/admin/events
- PUT /api/admin/events/:id/approve
- PUT /api/admin/events/:id/reject
- PUT /api/admin/users/:id/status

## Notification APIs

- GET /api/notifications
- PUT /api/notifications/:id/read

API access shall be restricted based on authentication, user role and resource ownership.

# 11. Non-Functional Requirements

## Security

- Password hashing.
- JWT authentication.
- Role-based authorization.
- Secure environment variables.
- Backend validation.
- Payment verification.
- Resource ownership validation.
- Protection against unauthorized access.
- Rate limiting on sensitive authentication endpoints.
- Secure handling of user input.

## Performance

- Event listings shall support pagination.
- Search and filters shall use efficient database queries.
- Dashboard data shall be fetched efficiently.
- Images shall be optimized.
- API responses shall avoid unnecessary data.

## Reliability

- Registration shall not be duplicated.
- Payment processing shall be idempotent where applicable.
- Failed payment attempts shall not confirm registrations.
- Database errors shall be handled.
- Application shall display meaningful error messages.

## Usability

- Users shall be able to navigate easily.
- Forms shall provide validation feedback.
- Empty states shall be handled.
- Loading states shall be displayed.
- Error states shall be displayed clearly.

## Maintainability

- Frontend shall use reusable components.
- Backend shall use modular architecture.
- Controllers, routes, middleware and models shall be organized separately.
- Environment configuration shall be separated.
- Code shall remain practical and maintainable.

# 12. MVP Scope

The initial version shall include:

- Student registration and login.
- Organizer authentication.
- Admin authentication.
- Role-based dashboards.
- Event creation and approval.
- Event discovery.
- Event search and filters.
- Event details.
- Free event registration.
- Paid event registration.
- Razorpay integration.
- My Events.
- Participant management.
- Attendance management.
- In-app notifications.
- Basic reports.
- User management.
- Responsive design.

# 13. Features Excluded from MVP

The following features shall not be implemented in the first version:

- Mobile application.
- AI-based event recommendations.
- Chat system.
- Social media feeds.
- QR-based attendance.
- Automatic certificates.
- Email marketing automation.
- Push notifications.
- Advanced analytics.
- Automated refunds.
- Multi-college marketplace.
- Complex ticketing systems.
- Multiple payment gateways.
- Advanced event scheduling.
- Live event streaming.

These features may be considered in future versions.

# 14. Development Roadmap

## Phase 1 — UI/UX Design

- Generate designs using Google Stitch.
- Design landing page.
- Design student dashboard.
- Design organizer dashboard.
- Design admin dashboard.
- Design event details page.
- Design login and signup pages.

## Phase 2 — Frontend Setup

- Create React application.
- Install dependencies.
- Configure Tailwind CSS.
- Configure React Router.
- Create layout components.
- Create reusable components.

## Phase 3 — Backend Setup

- Setup Node.js.
- Setup Express.js.
- Connect MongoDB.
- Configure environment variables.
- Create modular backend architecture.

## Phase 4 — Authentication

- Student registration.
- Login.
- Password hashing.
- JWT authentication.
- Role-based middleware.
- Admin seed account.
- Organizer account management.

## Phase 5 — Event Management

- Event creation.
- Event editing.
- Event approval.
- Event publishing.
- Event cancellation.
- Event search and filtering.

## Phase 6 — Student Registration

- Event registration.
- Registration validation.
- My Events.
- Participant management.

## Phase 7 — Payment Integration

- Razorpay integration.
- Order creation.
- Checkout.
- Payment verification.
- Payment records.

## Phase 8 — Attendance and Reports

- Attendance management.
- Participant records.
- Basic reports.

## Phase 9 — Notifications

- In-app notification system.
- Event updates.
- Registration notifications.
- Cancellation notifications.

## Phase 10 — Testing and Deployment

- Frontend testing.
- API testing.
- Authentication testing.
- Payment testing.
- Security checks.
- Deployment.
- Final bug fixing.

# 15. Acceptance Criteria

The MVP shall be considered successfully completed when:

1. Students can register and log in securely.
2. Organizers can log in using authorized accounts.
3. Admin can log in using a separate account.
4. Role-based access control works correctly.
5. Students can explore published events.
6. Students can search and filter events.
7. Students can register for free events.
8. Students can register for paid events using Razorpay.
9. Payment verification is performed on the backend.
10. Students can view their registrations.
11. Organizers can create and manage their events.
12. Organizers can view event participants.
13. Organizers can mark attendance.
14. Admin can approve and reject events.
15. Admin can manage users.
16. Admin can view payment records.
17. Notifications work within the application.
18. The website is responsive.
19. Unauthorized API access is prevented.
20. The system can be deployed and used for demonstration.

# 16. Development Instructions for AI Coding Agent

The AI coding agent shall follow these instructions throughout development:

- Implement the project incrementally.
- Do not generate the entire application in one step.
- Follow the approved PRD.
- Follow the approved Google Stitch designs.
- Do not introduce unnecessary features.
- Keep the architecture simple and modular.
- Use React.js for the frontend.
- Use Node.js and Express.js for the backend.
- Use MongoDB and Mongoose.
- Use Razorpay for paid event registration.
- Implement authentication and authorization correctly.
- Do not expose API secrets in frontend code.
- Do not use mock payment verification in production logic.
- Do not create unnecessary files.
- Do not overwrite existing code without inspecting it.
- Explain important implementation decisions.
- Test each phase before proceeding.
- Maintain a consistent project structure.
- Use reusable components.
- Handle errors properly.
- Do not mark tasks as completed unless they have been implemented and verified.

The AI coding agent shall complete one development phase at a time and wait for approval before moving to the next major phase.

# 17. Final Product Vision

CampusConnect aims to become a simple and centralized college event management platform where students can discover and participate in college events, organizers can manage events and participants, and administrators can oversee the complete platform.

The first version shall prioritize functionality, security, usability and simplicity over unnecessary complexity.

The project shall be developed as a maintainable full-stack web application using React.js, Node.js, Express.js, MongoDB and Razorpay.

**End of PRD.**