# Sala7ha — Home Services Marketplace

> **Find trusted help for your home.**
> Sala7ha connects customers who need home maintenance with technicians who provide services such as plumbing, electrical work, air conditioning, carpentry, and general maintenance.

**Project repository:** [YoussefHussien-1/Sala7ha](https://github.com/YoussefHussien-1/Sala7ha)
**Live application:** `TO_BE_ADDED_AFTER_DEPLOYMENT_AND_VERIFICATION`

> The live URL must be replaced with the public deployed application URL after the team verifies that the frontend, backend, and database work together online. Do not use a localhost URL here.

---

## Contents

- [1. Project Overview](#1-project-overview)
- [2. Current Application](#2-current-application)
- [3. Phase 2 Features](#3-phase-2-features)
- [4. Team Responsibilities](#4-team-responsibilities)
- [5. Design System and UI Rules](#5-design-system-and-ui-rules)
- [6. Technology and Architecture](#6-technology-and-architecture)
- [7. Repository Structure](#7-repository-structure)
- [8. Local Setup](#8-local-setup)
- [9. Current API Reference](#9-current-api-reference)
- [10. Vibe Coding Guide](#10-vibe-coding-guide)
- [11. Git and Pull Request Workflow](#11-git-and-pull-request-workflow)
- [12. Testing Requirements](#12-testing-requirements)
- [13. Agile Project Management](#13-agile-project-management)
- [14. SRS and System Design Documentation](#14-srs-and-system-design-documentation)
- [15. CI/CD and Deployment](#15-cicd-and-deployment)
- [16. Definition of Done](#16-definition-of-done)

---

## 1. Project Overview

Sala7ha is a web-based home-services marketplace. Customers can discover available technicians, review their professional information, submit service requests, and follow request progress. Technicians can manage their professional profiles, control their availability, and respond to incoming service requests.

### Main user journeys

**Customer journey**

1. Create an account or sign in.
2. Browse service categories.
3. Search and filter available technicians.
4. Open a technician's details.
5. Submit a service request.
6. Track the request and receive updates.
7. After the service is completed, leave a rating and review.

**Technician journey**

1. Create an account or sign in.
2. Complete a professional profile.
3. Set availability and manage offered services.
4. Receive service requests.
5. Accept or reject requests.
6. Update accepted jobs as work progresses.
7. Complete the service.

### Project status terminology

This README separates existing functionality from planned work:

- **Current:** already present in the repository.
- **Phase 2 planned:** agreed work that must not be described as implemented until its PR is merged and tested.
- **Required delivery:** testing, documentation, project management, CI/CD, and deployment tasks needed for the course submission.

The repository code is the source of truth. When this README and the code differ, inspect the code and update the documentation through a PR.

---

## 2. Current Application

The following functionality is currently present in the codebase:

| Area | Current functionality |
|---|---|
| Authentication | Customer and technician registration and login |
| User roles | `CUSTOMER` and `TECHNICIAN` |
| Navigation | Role-aware links and page access in the frontend |
| Technician profile | View and update technician professional information |
| Availability | Technician can switch between Available and Busy |
| Technician discovery | Browse available technicians |
| Search filters | Filter by specialty and Egyptian governorate |
| Technician details | View a technician's details |
| Reviews and ratings | Customer rates the technician of a completed request; average rating and reviews appear on technician cards and details, and on the technician's own profile and incoming requests |
| Booking | Customer submits a request with description, address, and scheduled date/time |
| Customer dashboard | Customer views their own service requests |
| Technician dashboard | Technician views assigned incoming requests |
| Request decisions | Technician accepts or rejects a pending request |
| Request lifecycle | Technician starts an accepted job and marks an in-progress job as completed (implemented in the current feature branch; pending PR merge) |
| Favorite technicians | Customer saves or removes technicians and opens them from a Favorites page |

### Current request statuses

The `ServiceRequest` model in this feature branch supports:

- `PENDING`
- `ACCEPTED`
- `IN_PROGRESS`
- `COMPLETED`
- `REJECTED`
- `CANCELLED`

The technician lifecycle transitions and their timestamps are implemented in this branch and are pending PR review and merge. `CANCELLED` is included as a terminal status value for the dependent cancellation feature; the customer cancellation endpoint and UI will be added in Feature 1.2.

### Current user roles

- `CUSTOMER`
- `TECHNICIAN`

An `ADMIN` role is not currently implemented. Do not add admin pages or APIs unless the team agrees on an additional scope and implements backend authorization for it.

---

## 3. Phase 2 Features

Every student must implement **at least two new features during Phase 2**. Features completed in Phase 1 do not count toward this Phase 2 requirement.

The team has agreed on the following ten features. Each feature must have its own GitHub Issue, feature branch, commits, tests, and Pull Request.

### Member 1 — Service Request Management

#### Feature 1.1 — Complete Request Lifecycle

**Implementation status:** Implemented in the local `feature/request-lifecycle` branch; pending Pull Request review and merge.

Extend requests beyond `PENDING`, `ACCEPTED`, and `REJECTED`.

Planned statuses:

- `PENDING`
- `ACCEPTED`
- `IN_PROGRESS`
- `COMPLETED`
- `REJECTED`
- `CANCELLED`

Requirements:

- Define which transitions are allowed and which role can perform each transition.
- A technician can start an accepted job and mark it completed.
- A rejected or completed request cannot be started again.
- Enforce transition rules on the backend, not only in React.
- Save timestamps for important status changes.
- Display the latest status in both customer and technician dashboards.
- Add tests for valid transitions, invalid transitions, and unauthorized attempts.

#### Feature 1.2 — Cancel Service Request

**Implementation status:** Planned; this feature will be implemented in its own branch and Pull Request after Feature 1.1 is merged.

Allow a customer to cancel an eligible request.

Requirements:

- Define a simple cancellation rule with the team. Recommended first version: the customer can cancel before the request becomes `IN_PROGRESS`.
- Ask for or record a cancellation reason if practical.
- Reject cancellation of completed or rejected requests.
- Enforce ownership and status rules on the backend.
- Update the customer and technician views after cancellation.
- Add tests for allowed and rejected cancellation attempts.

**Dependency:** Feature 1.1. Agree on status transitions before implementing cancellation.

### Member 2 — Technician Marketplace

#### Feature 2.1 — Technician Services and Pricing

Allow each technician to manage the specific services they offer.

Each service should have a simple structure:

- Service name
- Short description
- Category
- Price or starting price

Requirements:

- Technician can add, edit, and delete their own services.
- Reject missing names and invalid or negative prices.
- Customers can view the services and prices on the technician details page.
- A technician cannot manage another technician's services.
- Keep the first version simple. Do not add quotations, invoices, or online payments as part of this feature.

#### Feature 2.2 — Enhanced Technician Search

Improve the existing technician search instead of creating a second search system.

Requirements:

- Search by technician name or service keyword.
- Keep the existing specialty and governorate filters.
- Add sorting by experience and price when the required data exists.
- Add rating-based sorting only after Member 3's review data is available.
- Add pagination if the current result size makes it useful.
- Handle invalid filters, no results, loading, and errors.

**Dependency:** Price sorting depends on Feature 2.1. Rating sorting depends on Member 3's Feature 3.1.

### Member 3 — Reviews and Customer Engagement

#### Feature 3.1 — Customer Reviews and Ratings

Allow a customer to review a technician after a service is completed.

Requirements:

- Rating must be an integer from 1 to 5.
- A written comment is optional or required according to the team's final decision; keep a reasonable length limit.
- Only the customer who owns a `COMPLETED` request can review the technician.
- A request can have only one review.
- Display average rating and review count on technician cards or details.
- Display customer reviews on the technician details page.
- Enforce all rules on the backend and add tests.

**Dependency:** Member 1 must implement the `COMPLETED` status first.

#### Feature 3.2 — Favorite Technicians

Allow a customer to save technicians for later.

Requirements:

- Add and remove a technician from Favorites.
- Display the signed-in customer's saved technicians on a Favorites page.
- Allow the customer to open a saved technician's details.
- Prevent duplicate favorites.
- A customer can access only their own favorites.
- Add tests for adding, removing, duplicates, and ownership.

### Member 4 — Notifications and Dashboard Insights

#### Feature 4.1 — In-App Notifications

Create a simple notification center stored in MongoDB. Real-time sockets are not required for the first version.

Start with these events:

- A technician receives a new service request.
- A customer is notified when a request is accepted or rejected.
- The relevant users are notified when a request becomes in progress or completed.
- A customer is notified when a request is cancelled.

Requirements:

- Store the notification recipient, title/message, related request, read state, and creation time.
- A user can view only their own notifications.
- Display a notification icon and unread count.
- Allow a user to mark a notification as read.
- Add tests for notification creation, ownership, and read/unread behavior.

#### Feature 4.2 — Dashboard Statistics

Add a small set of summary cards to the customer and technician dashboards.

Customer cards:

- Total requests
- Pending requests
- Accepted requests
- Completed requests

Technician cards:

- Total incoming requests
- Pending requests
- Accepted requests
- In-progress requests
- Completed requests

Requirements:

- Calculate counts from the database for the currently signed-in user.
- Enforce role and ownership rules on the backend.
- Use simple reusable statistic cards; charts are optional and not required.
- Add tests to verify counts for each role.

### Member 5 — Customer Experience

#### Feature 5.1 — Customer Account Settings

Allow customers to view and update their account information.

Requirements:

- View account details.
- Update name, phone number, and governorate.
- Validate all submitted values on the backend.
- If password change is included, require the current password and validate the new password before saving it.
- A customer can update only their own account.
- Display clear success and error messages.

#### Feature 5.2 — Saved Service Addresses

Allow customers to save addresses they often use for bookings.

Examples: Home, Work, or Family Home.

Requirements:

- Add, edit, and delete saved addresses.
- Set one address as the default address.
- Choose a saved address during booking.
- A customer can manage only their own addresses.
- Validate required address fields on the backend.
- Add tests for CRUD operations, default-address behavior, and ownership.

### Shared responsibility: visual consistency

Member 5 coordinates the shared Design System, but all members must use it when implementing their feature pages. The redesign itself does not replace the requirement for each member to implement two functional features.

---

## 4. Team Responsibilities

| Member | Feature 1 | Feature 2 | Coordination responsibility |
|---|---|---|---|
| Member 1 | Complete Request Lifecycle | Cancel Service Request | Coordinate request status rules and request API changes |
| Member 2 | Technician Services and Pricing | Enhanced Technician Search | Coordinate technician profile data and search filters |
| Member 3 | Reviews and Ratings | Favorite Technicians | Coordinate review display and technician profile integration |
| Member 4 | In-App Notifications | Dashboard Statistics | Coordinate event notifications and GitHub Actions deployment pipeline |
| Member 5 | Customer Account Settings | Saved Service Addresses | Coordinate the shared UI template and design components |

A coordination responsibility is additional teamwork; it does not replace either of the member's two features.

---

## 5. Design System and UI Rules

The image below is the shared visual reference for the Phase 2 redesign. Keep it in the repository at `docs/assets/sala7ha-homepage-reference.png`.

![Sala7ha homepage design reference](docs/assets/sala7ha-homepage-reference.png)

### 5.1 Visual direction

**Style:** clean, modern, calm, minimal home-services marketplace.

The reference has:

- White header with the brand on the left and authentication actions on the right.
- Warm cream/off-white background.
- Orange accent for primary buttons, search action, and icons.
- Dark navy headings and readable grey body text.
- White service cards with soft shadows and rounded corners.
- Simple line icons inside pale-orange circles.
- Centered hero heading and subtitle.
- Wide rounded search field.
- Three-column service card grid on desktop, adapting to smaller screens.
- Comfortable whitespace. Avoid crowded sections and unnecessary decoration.

The screenshot is a layout and visual reference, not a source of application data. Use the categories defined in `frontend/src/constants/serviceCategories.js`; do not hardcode a different category list in each page. Update the shared category source only when the team agrees.

### 5.2 Shared colors

Use these initial tokens consistently. They are suggested values inspired by the reference and may be tuned through one agreed Design System PR.

| Token | Color | Usage |
|---|---|---|
| Page background | `#FFF8F0` | Main page background |
| Header / cards | `#FFFFFF` | Navbar, cards, forms |
| Primary orange | `#F97316` | Main buttons, active states, key icons |
| Primary hover | `#EA580C` | Hover state |
| Soft orange | `#FFEDD5` | Icon circles and subtle highlights |
| Headings | `#172033` | Main headings |
| Body text | `#4B5563` | Paragraphs and labels |
| Muted text | `#9CA3AF` | Hints and placeholders |
| Borders | `#F1E5D8` | Inputs and card borders |
| Success | `#16A34A` | Successful states |
| Warning | `#D97706` | Pending states |
| Danger | `#DC2626` | Errors and rejected states |

Do not introduce a new shade of orange or a different primary color inside an individual feature. Keep colors in shared Tailwind/CSS tokens.

### 5.3 Typography and layout

- Use Inter for English and Cairo for Arabic where Arabic text is displayed.
- Use clear heading sizes and readable body text.
- Keep consistent spacing between sections and cards.
- Use rounded corners and light shadows; avoid heavy borders.
- Keep buttons and form controls consistent.
- Support desktop, tablet, and mobile layouts.
- Use readable labels and visible keyboard focus.
- Do not rely on color alone for statuses; display a text label and, where useful, an icon.
- Ensure long names and Arabic/English text wrap without breaking the layout.

### 5.4 Shared page layouts

| Page | Layout rules |
|---|---|
| Homepage | White navbar, centered hero, search field, service category cards |
| Technician search | Page title, search and filters, consistent technician cards, sorting controls |
| Technician details | Technician information, offered services, ratings/reviews, clear booking section |
| Customer dashboard | Summary cards, request list, status badges and progress timeline |
| Technician dashboard | Summary cards, incoming/active requests and clear actions |
| Account settings | Simple form sections with labels and save/cancel actions |
| Favorites | Saved technician cards using the same TechnicianCard design |
| Notifications | Simple dropdown or list with unread indicator and timestamps |

### 5.5 Reusable UI components

Reuse existing components before creating new ones. Build shared components when more than one page needs the same UI, such as:

- Navbar / header
- Primary and secondary buttons
- Form input, select, and labels
- Search bar
- Service category card
- Technician card
- Status badge and request timeline
- Dashboard statistic card
- Notification item
- Loading, empty, error, and success states
- Confirmation dialog

Do not create duplicate components with different names or styles when an existing component can be extended.

### 5.6 UI rule for every contributor

Before opening a PR that changes the frontend:

1. Reuse the agreed colors and shared components.
2. Follow the relevant page layout above.
3. Include loading, empty, error, and success states where needed.
4. Check desktop and mobile widths.
5. Add screenshots to the PR description.

---

## 6. Technology and Architecture

### Current technology stack

**Frontend**

- React
- Vite
- Tailwind CSS
- React Router DOM
- Axios

**Backend**

- Node.js
- Express.js
- Mongoose

**Database**

- MongoDB Atlas

### Architecture rules

- Keep the current React frontend and Express backend.
- Use a modular monolith: one frontend app and one backend app organized by feature.
- Reuse existing code and APIs where practical; do not rebuild Phase 1 functionality without a clear reason.
- Keep routes responsible for URL/middleware setup, controllers responsible for request/response handling, models responsible for data structure, and shared services/utilities for reusable business logic.
- Use the shared Axios instance at `frontend/src/services/api.js` for API requests.
- The backend is responsible for validation, business rules, authorization, and database updates.
- Do not add microservices, Socket.IO, or large new libraries unless the feature genuinely needs them and the team agrees.

### Important security rule

Hiding a button or page in React is not authorization. Every protected action must be checked on the backend. A user must never access or modify another user's private records.

---

## 7. Repository Structure

This is the current main structure. Some Phase 2 folders and files shown below are planned documentation locations; create them when the team starts that work.

```text
Sala7ha/
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── constants/
│   │   ├── egyptGovernorates.js
│   │   └── specialties.js
│   ├── controllers/
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Review.js
│   │   ├── TechnicianProfile.js
│   │   ├── ServiceRequest.js
│   │   └── Favorite.js
│   ├── routes/
│   ├── tests/
│   ├── utils/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   ├── assets/
│   │   └── sala7ha-homepage-reference.png
│   ├── diagrams/
│   ├── scrum/
│   └── srs/
├── .gitignore
└── README.md
```

Add new files to the relevant existing feature folders. Avoid creating a second copy of an existing controller, model, API client, or UI component.

---

## 8. Local Setup

### Requirements

Install:

- Node.js (LTS)
- npm
- Git
- Access to the team's MongoDB Atlas database

### Step 1 — Clone the repository

```bash
git clone https://github.com/YoussefHussien-1/Sala7ha.git
cd Sala7ha
```

### Step 2 — Install backend dependencies

```bash
cd backend
npm install
```

### Step 3 — Configure backend environment variables

Create `backend/.env` using `backend/.env.example` as a guide.

```env
PORT=5001
MONGO_URI=YOUR_MONGODB_CONNECTION_STRING
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
```

Use the actual connection string and secret provided through the team's approved private channel. Never put real credentials in README, source code, screenshots, Issues, or Pull Requests. Never commit `.env`.

**Port note:** the current Vite proxy targets `http://127.0.0.1:5001`. The checked-in `backend/.env.example` has previously used `PORT=5000`; the team should standardize the example and local setup on `5001` so the backend and proxy agree.

### Step 4 — Start the backend

From the `backend` folder:

```bash
npm run dev
```

Expected local backend address:

```text
http://localhost:5001
```

### Step 5 — Install frontend dependencies

Open a second terminal at the project root:

```bash
cd frontend
npm install
```

### Step 6 — Start the frontend

From the `frontend` folder:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

Keep both terminals running when testing features that call the backend. The frontend can start alone, but authentication, database reads, booking, and other API-dependent functionality need the backend.

### Windows PowerShell note

If PowerShell blocks `npm.ps1`, use `npm.cmd`, for example:

```powershell
npm.cmd install
npm.cmd run dev
```

---

## 9. Current API Reference

The frontend uses the shared Axios client at `frontend/src/services/api.js`. Local Vite requests under `/api` are proxied to the backend.

All paths below are current endpoints. Do not document a planned endpoint here until it has been implemented and merged.

### Health

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Check that the backend is running |

### Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a customer or technician |
| POST | `/api/auth/login` | Public | Sign in and receive an authentication token |
| GET | `/api/auth/me` | Authenticated | Get the currently signed-in user |

### Technician profile and availability

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/technician/profile` | Technician | Get the signed-in technician's profile |
| PUT | `/api/technician/profile` | Technician | Update the signed-in technician's profile |
| PATCH | `/api/technician/availability` | Technician | Update availability |

### Technician discovery and details

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/technicians` | Public | List available technicians; supports current specialty and governorate filters. Each result includes `averageRating` and `reviewCount` |
| GET | `/api/technicians/:id` | Authenticated | Get technician details by profile ID |

### Reviews

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/reviews` | Customer | Review the technician of one of the signed-in customer's completed requests |
| GET | `/api/reviews/mine` | Customer | List the signed-in customer's own reviews |
| GET | `/api/reviews/received` | Technician | Get the signed-in technician's rating summary and all reviews they received |
| GET | `/api/reviews/technician/:technicianId` | Authenticated | Get a technician's rating summary and most recent reviews |

- **Submit:** body `{"serviceRequestId":"<request id>","rating":4,"comment":"Optional text"}`. Returns `201` with `review` (`id`, `serviceRequestId`, `technicianId`, `rating`, `comment`, `createdAt`).
  - `400`: invalid request ID, a rating that is not a whole number from 1 to 5, or a comment that is not text or is longer than 500 characters.
  - `403`: the request belongs to another customer.
  - `404`: the request does not exist.
  - `409`: the request is not `COMPLETED` (the response includes `currentStatus`), or it was already reviewed.
- **My reviews:** returns `{ success, count, reviews }`, newest first, in the same shape as a submitted review.
- **Received reviews:** returns `{ success, averageRating, reviewCount, reviews }` for the signed-in technician's own profile. Every review is included, and each also has its `serviceRequestId` so the technician dashboard can show it on the matching request. Returns `404` if the account has no technician profile.
- **Technician reviews:** returns `{ success, averageRating, reviewCount, reviews }`. `averageRating` is rounded to one decimal place and is `null` when there are no reviews. `reviews` holds the 50 most recent, each `{ id, rating, comment, createdAt, reviewerName }`; the average and count cover all reviews. `technicianId` is the technician's profile ID.

Rules enforced by the backend:

- Only the customer who owns a `COMPLETED` request can review it. The technician is taken from the request, never from the request body.
- A unique database index on `serviceRequestId` allows one review per request, including two simultaneous submissions.
- Reviewers are shown as first name and last initial, for example `Sara A.`. Customer IDs, emails, and phone numbers are never returned with reviews.
- A missing or invalid token returns `401`. Technician accounts receive `403` on the customer-only endpoints, and customer accounts receive `403` on `/api/reviews/received`.
- Submitting is limited to 20 requests per 15 minutes per client; reading reviews to 100. Both return `429` when exceeded.

### Service requests

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/requests` | Customer | Create a service request |
| GET | `/api/requests/customer` | Customer | Get the signed-in customer's requests |
| GET | `/api/requests/technician` | Technician | Get requests assigned to the signed-in technician |
| PATCH | `/api/requests/:id/status` | Technician | Accept, reject, start, or complete an assigned request |

The status endpoint accepts one of these bodies:

- `{"status":"ACCEPTED"}` or `{"status":"REJECTED"}` when the current status is `PENDING`.
- `{"status":"IN_PROGRESS"}` when the current status is `ACCEPTED`.
- `{"status":"COMPLETED"}` when the current status is `IN_PROGRESS`.

The backend checks the assigned technician and expected current status in the database update itself. Each successful transition records its corresponding timestamp: `acceptedAt`, `rejectedAt`, `startedAt`, or `completedAt`. The customer cancellation endpoint is not part of this first PR and will be documented with Feature 1.2.

### Favorites

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/favorites` | Customer | List the signed-in customer's saved technicians, newest first |
| POST | `/api/favorites` | Customer | Save a technician to the signed-in customer's favorites |
| DELETE | `/api/favorites/:technicianId` | Customer | Remove a technician from the signed-in customer's favorites |

`technicianId` is the technician's profile ID: the same `id` returned by `GET /api/technicians` and used by `GET /api/technicians/:id`.

- **List:** returns `{ success, count, favorites }`. Each favorite is `{ id, technicianId, createdAt, technician }`. `technician` has the same fields as a `GET /api/technicians` result (`id`, `name`, `area`, `specialty`, `experienceYears`, `bio`, `services`, `startingPrice`) plus `isAvailable`, because a saved technician may be busy. Favorites whose technician account no longer exists are left out. Email and phone are never returned.
- **Add:** body `{"technicianId":"<technician profile id>"}`. Returns `201` with `favorite` in the same shape as a list item. Returns `400` for a missing or invalid ID, `404` if the technician does not exist, and `409` if the technician is already saved.
- **Remove:** returns `200` with `technicianId`. Returns `400` for an invalid ID and `404` if the technician is not in the signed-in customer's favorites.

Rules enforced by the backend:

- The owner always comes from the authentication token. A `customerId` sent in the body or query string is ignored, so a customer can only read and change their own favorites.
- A unique database index on `(customerId, technicianId)` prevents duplicate favorites, including two simultaneous requests.
- A missing or invalid token returns `401`. Technician accounts receive `403`.
- All favorites routes share a rate limit of 100 requests per 15 minutes per client and return `429` when it is exceeded.

When a feature changes an API, update this section in the same PR. Include the method, endpoint, access rule, request body, and response summary. Keep planned API endpoints in the related Phase 2 Issue until implemented.

---

### Notifications API

All notification endpoints require a valid JWT and are available to CUSTOMER and TECHNICIAN roles.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/notifications | List the current user's notifications, newest first |
| GET | /api/notifications/unread-count | Get the current user's unread notification count |
| PATCH | /api/notifications/:id/read | Mark an owned notification as read |

#### Notification events

| Event | Customer | Technician |
| --- | --- | --- |
| NEW_REQUEST | No | Yes |
| ACCEPTED | Yes | No |
| REJECTED | Yes | No |
| IN_PROGRESS | Yes | Yes |
| COMPLETED | Yes | Yes |
| CANCELLED | No | Yes |

#### Security and behavior

- Notifications are stored in MongoDB.
- Recipients are identified by their User ID, not their TechnicianProfile ID.
- Users can only access and update their own notifications.
- New notifications are unread by default.
- A unique compound index on recipientId, requestId, and eventType prevents duplicate events.
- Duplicate events preserve the existing notification's read state.
- Legacy notifications without eventType remain supported.
- Failed request transitions do not generate notifications.
- Notification delivery is best-effort: a notification failure does not roll back a successful service request operation.
- Rate limiting allows 300 requests per client IP every 15 minutes and runs before authentication.
- Rate limit counters are stored in server memory.
- Real-time WebSockets are not required.

#### HTTP status codes

| Code | Meaning |
| --- | --- |
| 200 | Successful operation |
| 400 | Invalid notification ID |
| 401 | Authentication required |
| 403 | Unsupported user role |
| 404 | Notification not found or not owned by the user |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

#### Testing

From the backend directory, run:

```bash
node --test tests/notificationController.test.js tests/notificationService.test.js tests/notificationRoutes.test.js tests/serviceRequestController.test.js
```

Coverage includes notification events, recipient ownership, read/unread behavior, authentication, authorization, duplicate prevention, rate limiting, and failed request transitions.

---

## 10. Vibe Coding Guide

AI coding tools may help the team understand the code, plan changes, write code, and debug. **The developer who owns the feature remains responsible for understanding, testing, and explaining every change.** AI-generated code must not be merged without review.

### 10.1 Required workflow when using AI

For every feature, follow these steps:

1. **Give the AI the repository context.** Connect the GitHub repository or open the relevant project files.
2. **Ask it to inspect before coding.** It must read the existing pages, routes, controllers, models, API client, and components related to the feature.
3. **Ask for a short plan.** The plan should list the files to reuse, files to create/change, API behavior, data changes, and tests.
4. **Implement one feature at a time.** Do not ask the AI to implement several unrelated features in one large change.
5. **Review the diff.** Check every changed file and reject unrelated edits.
6. **Run the application and tests.** Do not rely only on the AI saying that the code should work.
7. **Ask the AI to explain the code.** The feature owner must understand the data flow and important functions.
8. **Commit and open a PR.** Include test results and screenshots for UI changes.

### 10.2 Rules for AI-generated changes

Always tell the AI to:

- Read the existing implementation before suggesting a solution.
- Reuse the current stack, patterns, API client, authentication, and design components.
- Keep the implementation simple and suitable for a university project.
- Change only files related to the assigned feature.
- Avoid unnecessary packages, microservices, real-time infrastructure, or advanced abstractions.
- Keep current working features intact.
- Enforce validation, authorization, and ownership on the backend.
- Never hardcode secrets, database URLs, passwords, tokens, or private user data.
- Add or update tests for the feature.
- Explain every new model, route, controller, service, component, and important function.
- State clearly what was not tested or could not be verified.

The AI must not:

- Make up files, endpoints, database fields, or existing behavior without checking the repository.
- rewrite unrelated files or reformat the whole project without approval.
- remove existing features to make a new feature easier.
- claim tests passed unless the commands were actually run and passed.
- commit directly to `main` or rewrite another member's commits.

### 10.3 Standard prompt for every feature

Copy this prompt and replace the bracketed values with the assigned Issue and feature name.

```text
I am working on the Sala7ha repository:
https://github.com/YoussefHussien-1/Sala7ha

My assigned Phase 2 feature is: [FEATURE NAME]
GitHub Issue: [ISSUE LINK OR NUMBER]

The project uses React, Vite, Tailwind CSS, React Router, Axios,
Node.js, Express, Mongoose, and MongoDB Atlas.

Before writing code:
1. Inspect the existing code related to this feature.
2. Explain how the current implementation works.
3. Identify the exact files that should be reused, created, or changed.
4. Check related database models, API routes, controllers,
   authentication, and frontend components.
5. Propose a simple step-by-step implementation plan.
6. Identify dependencies on other members' features.

After the plan is clear, implement ONLY this feature.

Project rules:
- Reuse existing code and patterns where possible.
- Do not modify unrelated files.
- Follow the Sala7ha Design System in README.md.
- Use the existing Axios API client.
- Keep backend validation and authorization on the server.
- Check that users can only access or modify their own data.
- Do not add unnecessary libraries or complicated architecture.
- Do not change existing API behavior without explaining why.
- Never add secrets or real .env values to the repository.

After implementation:
1. Explain each changed and new file.
2. Explain the frontend-to-backend-to-database flow.
3. Explain the important functions and business rules.
4. Add suitable automated tests.
5. Give me the exact commands to run lint, tests, and build.
6. Help me test successful and unsuccessful scenarios.
7. Review the final diff for unrelated changes and possible bugs.
8. List any limitations or tests that were not run.

Do not commit or push changes unless I explicitly ask you to.
```

### 10.4 What every feature owner must understand

Before presenting a feature, its owner should be able to explain:

- What problem does the feature solve?
- Which user role can use it?
- Which frontend page/component implements it?
- Which API endpoint is called?
- Which controller and model handle the data?
- What validation and authorization rules exist?
- What happens when the request succeeds or fails?
- Which tests verify the feature?

---

## 11. Git and Pull Request Workflow

The course requires each student to implement at least two new Phase 2 features, use feature branches, and preserve individual commit histories.

### One feature = one branch = one PR

Start every feature from the latest `main` branch:

```bash
git switch main
git pull origin main
git switch -c feature/short-feature-name
```

After implementation and local testing:

```bash
git status
git add <related-files>
git commit -m "feat: describe the feature"
git push -u origin feature/short-feature-name
```

Then open a Pull Request:

- **Base:** `main`
- **Compare:** your feature branch
- Link the related GitHub Issue.
- Explain what changed and how it was tested.
- Add screenshots for frontend changes.
- Ask another member to review it.
- Merge only after review and required checks pass.

After the first feature is merged, update local `main` before creating the second feature branch.

### Branch naming examples

```text
feature/request-lifecycle
feature/request-cancellation
feature/technician-services-pricing
feature/enhanced-technician-search
feature/customer-reviews
feature/favorite-technicians
feature/in-app-notifications
feature/dashboard-statistics
feature/customer-account-settings
feature/saved-addresses
```

### Commit message examples

```text
feat: add request completion action
feat: add technician service pricing
feat: implement customer reviews
feat: add saved technicians
fix: prevent unauthorized request cancellation
test: cover review ownership rules
docs: update phase 2 feature requirements
```

Use small commits that describe actual work. Do not create one large bulk commit for an entire feature if it can be split into meaningful steps. Do not change another member's author information or rewrite their commit history.

### Pull Request checklist

- [ ] The PR implements one assigned feature or a clearly related fix.
- [ ] The related Issue is linked.
- [ ] Only relevant files were changed.
- [ ] Backend validation and authorization are included where needed.
- [ ] Tests were added or updated and run.
- [ ] Frontend lint/build pass when frontend files changed.
- [ ] UI screenshots are attached when applicable.
- [ ] README, API reference, SRS, or diagrams are updated when needed.
- [ ] No `.env`, secrets, credentials, or private user data are included.
- [ ] Another member reviewed the PR.

---

## 12. Testing Requirements

The current backend test suite is small. Phase 2 must expand it to test real application behavior, not only helper functions.

### Local commands

Backend tests:

```bash
cd backend
npm test
```

Frontend lint:

```bash
cd frontend
npm run lint
```

Frontend production build:

```bash
npm run build
```

Run the commands from the relevant package directory. In Windows PowerShell, use `npm.cmd` if needed.

### Minimum Phase 2 test coverage

| Area | Important test cases |
|---|---|
| Authentication and roles | Missing/invalid token; correct and incorrect role |
| Request lifecycle | Valid transitions; invalid transitions; wrong owner/technician |
| Cancellation | Allowed cancellation; completed/rejected request cannot be cancelled |
| Services and pricing | Create/update/delete; invalid price; technician ownership |
| Technician search | Keyword, specialty, area, sorting, invalid query, no results |
| Reviews | Only completed request owner can review; rating range; duplicate review |
| Favorites | Add, remove, duplicate prevention, ownership |
| Notifications | Create, list own notifications, mark read, prevent access to others |
| Dashboard statistics | Correct counts for customer and technician |
| Account settings | Valid update, invalid phone/governorate, unauthorized update |
| Saved addresses | Add, edit, delete, default address, ownership |

Each feature owner must add tests for their own feature. Use isolated test data or a test database. Do not use production customer data in tests.

A page rendering successfully is not enough. Test success paths, invalid input, unauthorized access, missing records, and empty/loading/error UI states where relevant.

---

## 13. Agile Project Management

Use GitHub Issues and GitHub Projects to manage the Phase 2 work.

### Issue requirements

Each feature Issue should contain:

- Clear title
- Short problem/goal description
- Scope (what is included and excluded)
- Acceptance criteria (how the team knows it is done)
- Dependencies on other features
- Priority
- Assignee
- Testing notes

### Project board statuses

| Status | Meaning |
|---|---|
| Backlog | Accepted work not scheduled yet |
| Todo | Ready to start |
| In Progress | Currently being implemented |
| In Review | Pull Request is open and waiting for review |
| Done | Acceptance criteria met, checks passed, and PR merged |

### Suggested milestones

1. **M1 — Design and Foundation:** shared UI template, code audit, validation and security review.
2. **M2 — Marketplace:** technician services/pricing and enhanced search.
3. **M3 — Requests and Engagement:** request lifecycle, cancellation, reviews, favorites, notifications, and statistics.
4. **M4 — Customer Experience and Release:** account settings, saved addresses, testing, documentation, CI/CD, and deployment.

The team may adjust milestone contents based on dependencies and the agreed schedule. Do not assign every backlog item at once; schedule work milestone by milestone.

### Scrum meeting notes

Store meeting notes in `docs/scrum/`. Each note should record:

- Date and attendees
- Completed work
- Work planned next
- Blockers
- Decisions made
- Task owners

---

## 14. SRS and System Design Documentation

Store the final documentation inside the repository so the instructor and team can review it.

Recommended structure:

```text
docs/
├── assets/
│   └── sala7ha-homepage-reference.png
├── diagrams/
│   ├── use-case-diagram.png
│   ├── class-diagram.png
│   ├── system-architecture.png
│   └── sequence/
├── scrum/
│   └── meeting-notes/
└── srs/
    └── SRS.md
```

### SRS should include

- Project purpose and scope
- User roles and permissions
- Functional requirements
- Non-functional requirements
- Main use cases
- Business rules and constraints
- Assumptions and dependencies

### Required diagrams

- **Use Case Diagram:** actors and the actions each role can perform.
- **Class Diagram:** main data models and their relationships.
- **Sequence Diagrams:** important flows such as login, booking, request status update, cancellation, review submission, and notification creation.
- **System Architecture Diagram:** frontend, backend, database, and deployment components.
- Any additional diagrams required by the course lectures.

Each feature owner should explain the data model and flow for their own feature. Combine and review all diagrams so they describe one consistent system. Update diagrams when the implementation changes.

---

## 15. CI/CD and Deployment

### Current CI workflow

The repository already has `.github/workflows/ci.yml`. It currently runs:

- Backend tests
- Backend JavaScript syntax checks
- Frontend ESLint
- Frontend production build

Extend the existing workflow. Do not create duplicate workflows for the same checks.

### Phase 2 delivery requirements

The final project must have:

- Automated tests and checks through GitHub Actions.
- An automated deployment step or workflow linked to successful checks.
- A deployed frontend and backend.
- Secure production environment variables.
- Correct production API URL and CORS configuration.
- Database access configured for the deployed backend.
- Successful online tests for registration/login, technician search, booking, request tracking, and Phase 2 features.

The team should review hosting options available through the GitHub Student Developer Pack and choose services that fit the project. Keep provider credentials in GitHub Actions Secrets or the hosting provider's secret settings, never in source code.

### Live application

**Live URL:** `TO_BE_ADDED_AFTER_DEPLOYMENT_AND_VERIFICATION`

Replace this placeholder with the actual public URL before final submission. Also include the deployed backend health-check URL if appropriate.

---

## 16. Definition of Done

A feature is complete only when:

- Its GitHub Issue acceptance criteria are met.
- The frontend and backend work together.
- Backend validation, authorization, and ownership rules are enforced.
- Relevant automated tests are added and pass.
- Loading, empty, error, and success states are handled where relevant.
- The UI follows the shared Sala7ha Design System.
- Frontend lint and production build pass when frontend code changes.
- Required GitHub Actions checks pass.
- The feature has its own reviewed and merged PR.
- Relevant README/API/SRS/diagram documentation is updated.
- No secrets, `.env` files, or private user data are committed.

---

## Project Closing Note

Sala7ha Phase 2 aims to deliver a consistent, reliable, and well-documented home-services marketplace. The team should prefer clear, tested features over unnecessary complexity. Every member must understand and be able to explain their own implementation, tests, and Git history during the project discussion.

**Sala7ha — Making Home Maintenance Easier, Clearer, and More Reliable.**
