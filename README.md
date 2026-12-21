# Sala7ha — Home Services Marketplace

Sala7ha is a web application that connects customers with home-service technicians for plumbing, electrical work, air conditioning, carpentry, and general maintenance.

- **Live frontend:** [Open Sala7ha](https://sala7ha-seyk-ijem7y72v-sala7ha.vercel.app)
- **Backend health:** Verified successfully by the [latest deployment workflow](https://github.com/YoussefHussien-1/Sala7ha/actions/runs/50705666622).
- **Repository:** [YoussefHussien-1/Sala7ha](https://github.com/YoussefHussien-1/Sala7ha)

The frontend URL is the production deployment URL reported by Vercel. The deployment workflow also confirmed that the backend health endpoint returned HTTP 200.

## Features

### Customers
- Register, sign in, and update account information.
- Browse and search available technicians by name, service, specialty, and governorate.
- View technician profiles, offered services, prices, ratings, and reviews.
- Book services and track request progress.
- Cancel eligible requests before work starts.
- Receive notifications and view request statistics.
- Save favorite technicians.
- Add, edit, delete, and choose saved booking addresses.

### Technicians
- Manage professional profile, offered services, prices, and availability.
- Receive and manage service requests.
- Accept or reject requests, start jobs, and mark them as completed.
- Receive relevant request notifications and view dashboard statistics.
- View received customer ratings and reviews.

### Request lifecycle
Requests use the following statuses:

- PENDING
- ACCEPTED
- IN_PROGRESS
- COMPLETED
- REJECTED
- CANCELLED

Customers can cancel their own requests only while they are PENDING or ACCEPTED.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Deployment | Vercel, GitHub Actions |

The project uses a React frontend and an Express REST API backed by MongoDB.

## Run Locally

### Requirements
- Node.js 22 or later
- npm
- Git
- Access to the MongoDB database

### 1. Clone the repository

~~~bash
git clone https://github.com/YoussefHussien-1/Sala7ha.git
cd Sala7ha
~~~

### 2. Configure and start the backend

~~~bash
cd backend
npm install
~~~

Create **backend/.env** using **backend/.env.example** and set:

~~~env
PORT=5001
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
~~~

Start the backend:

~~~bash
npm run dev
~~~

The local API runs at **http://localhost:5001**.

**Windows PowerShell:** use **npm.cmd** instead of **npm** if PowerShell blocks the npm script. Also set **PORT=5001** in the local .env file: the Vite development proxy targets port 5001, while the checked-in .env.example currently lists port 5000.

### 3. Start the frontend

Open a second terminal:

~~~bash
cd frontend
npm install
npm run dev
~~~

Open **http://localhost:5173**.

Keep both frontend and backend running while testing API-dependent features. Never commit .env files or real credentials.

## API Reference

All endpoints use the **/api** prefix. Protected endpoints require a valid JWT. Customer and technician routes enforce their respective roles.

| Area | Method and endpoint | Access | Purpose |
|---|---|---|---|
| Health | GET /health | Public | Backend health check |
| Authentication | POST /auth/register | Public | Register a customer or technician |
| Authentication | POST /auth/login | Public | Sign in |
| Authentication | GET /auth/me | Authenticated | Get the current user |
| Account | PUT /auth/me | Customer | Update the current customer's name, phone, and governorate |
| Technician profile | GET /technician/profile | Technician | Get own profile |
| Technician profile | PUT /technician/profile | Technician | Update own profile |
| Availability | PATCH /technician/availability | Technician | Update availability |
| Technician services | POST /technician/services | Technician | Add a service and price |
| Technician services | PUT /technician/services/:serviceId | Technician | Update an own service |
| Technician services | DELETE /technician/services/:serviceId | Technician | Delete an own service |
| Technician discovery | GET /technicians | Public | Search and filter available technicians |
| Technician details | GET /technicians/:id | Authenticated | View technician details |
| Service requests | POST /requests | Customer | Create a booking |
| Service requests | GET /requests/customer | Customer | List own requests |
| Service requests | GET /requests/technician | Technician | List assigned requests |
| Service requests | PATCH /requests/:id/status | Technician | Accept, reject, start, or complete a request |
| Service requests | PATCH /requests/:id/cancel | Customer | Cancel an eligible request |
| Reviews | POST /reviews | Customer | Review a completed service |
| Reviews | GET /reviews/mine | Customer | List own reviews |
| Reviews | GET /reviews/received | Technician | List received reviews |
| Reviews | GET /reviews/technician/:technicianId | Authenticated | View a technician's reviews |
| Favorites | GET /favorites | Customer | List own favorites |
| Favorites | POST /favorites | Customer | Add a favorite technician |
| Favorites | DELETE /favorites/:technicianId | Customer | Remove a favorite technician |
| Notifications | GET /notifications | Customer / Technician | List own notifications |
| Notifications | GET /notifications/unread-count | Customer / Technician | Get unread count |
| Notifications | PATCH /notifications/:id/read | Customer / Technician | Mark a notification as read |
| Dashboard | GET /dashboard/customer | Customer | Get customer statistics |
| Dashboard | GET /dashboard/technician | Technician | Get technician statistics |
| Saved addresses | GET /saved-addresses | Customer | List own saved addresses |
| Saved addresses | POST /saved-addresses | Customer | Add an address |
| Saved addresses | PUT /saved-addresses/:id | Customer | Update an address |
| Saved addresses | DELETE /saved-addresses/:id | Customer | Delete an address |
| Saved addresses | PATCH /saved-addresses/:id/default | Customer | Set the default address |

Technician search supports the **q**, **specialty**, **area**, and **sort** query parameters. Sorting supports experience or starting price.

## Testing

Run backend tests:

~~~bash
cd backend
npm test
~~~

Run frontend lint:

~~~bash
cd frontend
npm run lint
~~~

Create a production frontend build:

~~~bash
npm run build
~~~

The GitHub Actions CI workflow runs backend tests and JavaScript syntax checks, then frontend lint and build.

## CI/CD and Security

GitHub Actions also runs CodeQL security analysis and Dependency Review. After a successful CI run on **main**, the deployment workflow deploys the backend and frontend to Vercel and checks the backend health endpoint and frontend response.

Authentication and role checks are enforced by the backend. Sensitive operations use validation, ownership checks, and rate limiting where configured. Store deployment credentials and production environment variables in the hosting provider or GitHub Actions Secrets, never in the repository.

[Latest successful deployment workflow](https://github.com/YoussefHussien-1/Sala7ha/actions/runs/50705666622)

## Project Documentation

- [Software Requirements Specification](docs/srs/SRS.md)
- [System design and sequence diagrams](docs/srs/diagrams/)
- [Phase 2 Scrum meeting notes](docs/scrum/meeting-notes/)
- [Homepage design reference](docs/assets/sala7ha-homepage-reference.png)

## Repository Structure

~~~text
Sala7ha/
├── .github/workflows/   # CI, security, and deployment workflows
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── tests/
│   └── utils/
├── frontend/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       └── hooks/
└── docs/
    ├── assets/
    ├── scrum/meeting-notes/
    └── srs/diagrams/
~~~

---

**Sala7ha — Making Home Maintenance Easier, Clearer, and More Reliable.**
