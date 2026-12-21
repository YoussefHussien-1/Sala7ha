# Sala7ha – Software Requirements Specification (SRS)

## 1. Project Overview

Sala7ha is a web-based home services marketplace that connects customers with technicians providing plumbing, electrical, air conditioning, carpentry, and general maintenance services.

**Purpose:** Help customers find technicians, book services, and track service requests.

**Scope:** The system supports customer and technician accounts, technician discovery, service booking, request management, reviews, favorites, notifications, dashboards, customer account settings, and saved addresses.

## 2. User Roles

| Role | Permissions |
|---|---|
| Visitor | Browse and search technicians, register, and log in. |
| Customer | Book services, manage own requests, cancel eligible requests, submit reviews, manage favorites, account settings, and saved addresses. |
| Technician | Manage own profile, services, and availability; view and process assigned requests; view received reviews and notifications. |

Only `CUSTOMER` and `TECHNICIAN` roles are implemented. There is no Admin role.

## 3. Functional Requirements

### Authentication
- FR-01: Users can register as customers or technicians.
- FR-02: Users can log in using email and password.
- FR-03: The system uses JWT to authenticate protected requests.
- FR-04: Customers can view and update their own account information.

### Technician Management
- FR-05: Users can browse and search technicians.
- FR-06: Technicians can manage their own profiles, offered services, prices, and availability.

### Service Requests
- FR-07: Customers can book an available technician using a description, address, and future date/time.
- FR-08: Customers can view their own service requests.
- FR-09: Technicians can view requests assigned to them.
- FR-10: Technicians can accept, reject, start, and complete requests.
- FR-11: Customers can cancel their own eligible requests.

### Customer Engagement
- FR-12: Customers can review technicians after completed services.
- FR-13: Customers can add and remove favorite technicians.
- FR-14: Customers can add, edit, delete, and select a default saved address.

### Notifications and Dashboard
- FR-15: The system creates notifications for relevant service request events.
- FR-16: Users can view their own notifications and mark them as read.
- FR-17: Customers and technicians can view their own dashboard statistics.

## 4. Non-Functional Requirements

- NFR-01: Passwords must be stored as secure hashes.
- NFR-02: Protected endpoints must require valid JWT authentication.
- NFR-03: Backend authorization must enforce roles and data ownership.
- NFR-04: Sensitive endpoints must use rate limiting where configured.
- NFR-05: The system must validate user input and return appropriate error responses.
- NFR-06: The application must use a modular architecture that supports maintenance and testing.
- NFR-07: Secrets and database credentials must be stored in environment variables.

## 5. Main Use Cases

| ID | Use Case | Actor |
|---|---|---|
| UC-01 | Register and log in | Visitor |
| UC-02 | Browse and search technicians | Visitor / Customer |
| UC-03 | Book a service | Customer |
| UC-04 | View and cancel requests | Customer |
| UC-05 | Process request lifecycle | Technician |
| UC-06 | Submit a review | Customer |
| UC-07 | Manage favorites | Customer |
| UC-08 | Manage account and saved addresses | Customer |
| UC-09 | View notifications and statistics | Customer / Technician |
| UC-10 | Manage profile and offered services | Technician |

## 6. Business Rules and Constraints

- BR-01: Only `CUSTOMER` and `TECHNICIAN` roles are supported.
- BR-02: Each technician account has one associated technician profile.
- BR-03: Users can access or modify only records they are authorized to access.
- BR-04: A booking requires an existing, available technician and a valid future date.
- BR-05: Every new service request starts with `PENDING`.
- BR-06: Allowed technician transitions are:
  - `PENDING → ACCEPTED`
  - `PENDING → REJECTED`
  - `ACCEPTED → IN_PROGRESS`
  - `IN_PROGRESS → COMPLETED`
- BR-07: Customers can cancel only their own `PENDING` or `ACCEPTED` requests.
- BR-08: A customer can review only their own completed request.
- BR-09: Each service request can have only one review. Ratings must be whole numbers from 1 to 5.
- BR-10: Favorite records must be unique per customer and technician.
- BR-11: Saved addresses belong to their customer. The system maintains a default address when addresses exist.
- BR-12: Notifications belong to a specific user and service request.

## 7. System Design Diagrams

The following diagrams are provided as separate Mermaid files in `docs/srs/diagrams/`.

| Diagram | File |
|---|---|
| Use Case Diagram | [use-case.mmd](diagrams/use-case.mmd) |
| Class Diagram | [class-diagram.mmd](diagrams/class-diagram.mmd) |
| System Architecture | [system-architecture.mmd](diagrams/system-architecture.mmd) |
| Login Sequence | [sequence-login.mmd](diagrams/sequence-login.mmd) |
| Service Booking Sequence | [sequence-service-booking.mmd](diagrams/sequence-service-booking.mmd) |
| Request Lifecycle Sequence | [sequence-request-lifecycle.mmd](diagrams/sequence-request-lifecycle.mmd) |
| Request Cancellation Sequence | [sequence-request-cancellation.mmd](diagrams/sequence-request-cancellation.mmd) |
| Review Submission Sequence | [sequence-review-submission.mmd](diagrams/sequence-review-submission.mmd) |
| Notification Creation Sequence | [sequence-notification-creation.mmd](diagrams/sequence-notification-creation.mmd) |

## 8. Technology Stack

- **Frontend:** React, Vite, Tailwind CSS.
- **Backend:** Node.js and Express.
- **Database:** MongoDB with Mongoose.
- **Authentication:** JWT and bcrypt.
- **Communication:** REST API using JSON.
