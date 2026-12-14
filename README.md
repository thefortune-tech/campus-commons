# Campus Commons

### A campus resource-sharing, reservation and payment platform

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Novac-Payments-0B6E69?style=for-the-badge" alt="Novac Payments" />
</p>

<p align="center">
  <strong>Discover resources. Share what you have. Borrow what you need.</strong>
</p>

<p align="center">
  <a href="https://campus-commons.netlify.app">Live Application</a> ·
  <a href="https://github.com/thefortune-tech/campus-commons">GitHub Repository</a> ·
  <a href="https://campus-commons-0tb0.onrender.com/api/v1/health">Backend Health Check</a>
</p>

---

## 1. Project Overview

Campus Commons is a digital resource-sharing platform designed to make useful resources more accessible within university communities.

Across campuses, students regularly need temporary access to resources such as projectors, cameras, laboratory equipment, sports equipment, tools, and academic materials. At the same time, other students may own these resources but have limited ways to make them available to people who need them.

Campus Commons connects these two groups through a structured platform where students can list resources, discover available items, request reservations, coordinate approvals, and make payments through an integrated payment workflow.

Rather than relying on informal arrangements, scattered messaging, and manual coordination, Campus Commons provides a centralized system for managing the entire borrowing lifecycle.

The platform is designed around one important principle:

**Resources should be easier to discover, safer to share, and simpler to manage within a campus community.**

### At a glance

| Attribute | Description |
|---|---|
| Project | Campus Commons |
| Product category | Campus resource-sharing platform |
| Primary users | University students and campus communities |
| Core functionality | Resource discovery, listings, reservations and payments |
| Payment integration | Novac |
| Authentication | Firebase Authentication |
| Backend | NestJS and Node.js |
| Frontend | React and TypeScript |
| Database | PostgreSQL hosted on Neon |
| ORM | Prisma |
| Frontend deployment | Netlify |
| Backend deployment | Render |

## 2. The Problem We Are Solving

University communities have access to valuable resources, but access is not always organized.

Consider a student who needs a projector for a presentation, a camera for a school project, or a piece of equipment for a practical assignment.

The student may not need to purchase that resource permanently. Another student may already own it and be willing to make it available temporarily.

However, several challenges arise:

- There is no centralized place to discover resources available within the community.
- Students may not know who owns a particular resource.
- Availability and usage arrangements are often coordinated informally.
- Owners need a way to review and manage borrowing requests.
- Payment arrangements can become difficult to track.
- Both parties need clarity about handover, receipt, and return.
- There may be limited visibility into the status of a reservation.

These challenges make useful resources less accessible and create unnecessary friction between people who could otherwise benefit from sharing.

### Our solution

Campus Commons introduces a centralized resource-sharing and reservation system.

It allows students to participate in a structured exchange:

1. Resource owners publish resources they are willing to make available.
2. Other students discover resources through browsing and search.
3. Interested students submit reservation requests.
4. Resource owners review and approve or reject requests.
5. Approved reservations proceed to payment through Novac.
6. Both parties confirm the handover and eventual return of the resource.

The result is a more organized process that gives both resource owners and requesters a clearer view of what is happening at every stage.

## 3. Product Capabilities

Campus Commons is built around the complete resource-sharing lifecycle rather than treating resource discovery as an isolated feature.

### 3.1 Authentication and Account Management

The platform uses Firebase Authentication to manage user identity and authentication.

Capabilities include:

- Email and password registration.
- Email verification through Firebase verification links.
- Google sign-in.
- Password reset through Firebase.
- Authenticated sessions using Firebase ID tokens.
- Protected backend operations.
- User account synchronization with the Campus Commons database.

The frontend handles the authentication experience using the Firebase Web SDK.

The backend uses Firebase Admin SDK to verify incoming ID tokens before granting access to protected resources.

A user's Firebase identity is linked to their Campus Commons profile, allowing the application to retain platform-specific information such as their profile, role, and activity.

### 3.2 Resource Discovery

Students can discover resources made available by other members of the campus community.

Each listing can contain information such as:

- Resource name and description.
- Resource category.
- Location.
- Rental price per day.
- Availability status.
- Resource owner information.

The discovery experience helps students identify resources that meet their needs without having to contact multiple people individually.

### 3.3 Resource Listings and Ownership

Students can contribute to the platform by publishing resources they own or are authorized to make available.

Listing management includes:

- Creating a resource listing.
- Updating listing information.
- Managing resource descriptions and pricing.
- Managing availability.
- Viewing personal listings.
- Identifying the owner of a resource.

Students can participate as both resource owners and requesters. These are roles within the resource-sharing process, rather than necessarily separate account types.

### 3.4 Reservation Management

Reservations provide the coordination layer between resource owners and students requesting access.

A requester selects a resource and submits a reservation for a specified period.

The resource owner can then:

- Review incoming reservation requests.
- Approve a request.
- Reject a request.

Requesters can:

- View their reservation requests.
- Track reservation status.
- Cancel eligible reservations.

The backend manages reservation state and validates reservation operations. It also checks for conflicting reservation periods to help prevent overlapping bookings.

### 3.5 Payments — Novac Integration

Payments are an important part of the Campus Commons borrowing workflow.

Instead of relying on users to arrange and manually report payments, the platform integrates Novac to support the payment process associated with approved reservations.

The payment workflow includes:

- Initiating checkout for an approved reservation.
- Calculating the payable amount on the backend.
- Creating a payment record.
- Redirecting the requester to Novac's hosted checkout experience.
- Verifying the transaction with Novac from the backend.
- Processing payment webhook events.
- Maintaining payment records and transaction statuses.

The backend is responsible for determining the amount due and verifying payment results. The frontend does not independently decide whether a transaction is successful.

This separation is important because a successful browser redirect alone should not be treated as proof that a payment has been completed.

### 3.6 Handover and Return Management

A successful payment is not the end of the borrowing process.

Campus Commons includes a two-sided handover and return workflow that gives both parties explicit actions to confirm the exchange.

The process is:

1. The owner confirms that the resource has been handed over.
2. The requester confirms receipt of the resource.
3. The requester initiates the return process.
4. The owner confirms that the resource has been returned.
5. The reservation reaches its completed state.

This creates a clearer record of the resource exchange and reduces ambiguity around responsibility at each stage.

### 3.7 Notifications

The platform provides in-app notifications to keep users informed about relevant activities.

Notification events include:

- New reservation requests.
- Reservation approvals and rejections.
- Payment-related updates.
- Handover and return activities.

Users can also track read and unread notifications.

### 3.8 User Profiles

Campus Commons provides personal and public profile functionality.

Users can:

- View their personal profile.
- Update profile information.
- View public profiles of other users.
- See relevant resource and reservation activity information.

Profiles help provide context about the people participating in resource sharing.

## 4. How Campus Commons Works

The platform follows a reservation lifecycle that connects resource discovery, owner approval, payment, and physical resource exchange.

### Request-to-return workflow

```mermaid
flowchart TD
    A["Student creates an account or signs in"] --> B["Explore available resources"]
    B --> C["Open a resource listing"]
    C --> D["Submit reservation request"]
    D --> E["Owner reviews request"]
    E -->|Rejected| F["Requester receives rejection update"]
    E -->|Approved| G["Reservation approved"]
    G --> H["Requester initiates Novac checkout"]
    H --> I["Novac processes payment"]
    I --> J["Backend verifies transaction"]
    J -->|Unsuccessful| K["Payment remains unsuccessful"]
    J -->|Successful| L["Owner confirms handover"]
    L --> M["Requester confirms receipt"]
    M --> N["Requester initiates return"]
    N --> O["Owner confirms returned resource"]
    O --> P["Reservation completed"]
```

### Why this workflow matters

Each stage has a defined responsibility.

- The requester initiates the borrowing process.
- The owner controls whether a reservation is accepted.
- Novac facilitates the payment experience.
- The backend verifies the transaction.
- Both parties participate in confirming the physical exchange.

This makes Campus Commons more than a directory of available resources. It is a platform for coordinating and tracking the complete borrowing process.

## 5. System Architecture

Campus Commons uses a client-server architecture.

The frontend provides the user interface and communicates with the backend through versioned REST API endpoints.

The backend contains the application logic, authentication verification, reservation management, payment integration, and database operations.

PostgreSQL stores the platform's persistent application data, while Firebase provides the authentication infrastructure.

### Architecture overview

```mermaid
flowchart TB
    U["Students and Resource Owners"]

    subgraph CLIENT["Frontend — React Application"]
        UI["React UI and Pages"]
        STATE["Application State and Context"]
        API["Axios API Client"]
        FIREBASE["Firebase Web SDK"]
        UI --> STATE
        STATE --> API
        UI --> FIREBASE
    end

    subgraph SERVER["Backend — NestJS REST API"]
        AUTH["Authentication and Firebase Token Verification"]
        RES["Resource Module"]
        BOOK["Reservation Module"]
        PAY["Payment Module"]
        PROF["Profile Module"]
        NOTIF["Notification Module"]
    end

    subgraph SERVICES["External Services"]
        FB["Firebase Authentication"]
        NOVAC["Novac Payment Gateway"]
    end

    subgraph DATA["Data Layer"]
        PRISMA["Prisma ORM"]
        DB[("Neon PostgreSQL")]
    end

    U --> UI
    FIREBASE <--> FB
    API --> AUTH
    AUTH --> RES
    AUTH --> BOOK
    AUTH --> PAY
    AUTH --> PROF
    AUTH --> NOTIF
    PAY <--> NOVAC
    RES --> PRISMA
    BOOK --> PRISMA
    PAY --> PRISMA
    PROF --> PRISMA
    NOTIF --> PRISMA
    PRISMA <--> DB
```

### Architectural responsibilities

| Component | Responsibility |
|---|---|
| React frontend | User interface, navigation and user interactions |
| Axios API client | Communication with the backend and authenticated requests |
| Firebase Web SDK | User registration, login, Google sign-in and session management |
| Firebase Admin SDK | Backend verification of Firebase ID tokens |
| NestJS | Application services, API routing and business logic |
| Prisma | Database access and data operations |
| PostgreSQL | Persistent application data |
| Neon | Managed PostgreSQL hosting |
| Novac | Hosted payment checkout and transaction services |

## 6. Technology Stack

The project uses a TypeScript-based development stack across the frontend and backend.

### Frontend

| Technology | Purpose |
|---|---|
| React | Component-based user interface |
| TypeScript | Type-safe application development |
| Vite | Frontend development and build tooling |
| Tailwind CSS | Styling and responsive interface development |
| Axios | HTTP communication with the backend |
| Firebase SDK | Client-side authentication |
| React Router | Application navigation |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| TypeScript | Type-safe backend development |
| NestJS | Modular server-side application framework |
| Prisma ORM | Database access and schema management |
| PostgreSQL | Relational database |
| Neon | Managed database hosting |
| Firebase Admin SDK | Authentication token verification |
| Novac | Payment integration |
| Helmet | HTTP security headers |
| class-validator | Request validation |
| class-transformer | Data transformation |

### Infrastructure and Deployment

| Service | Purpose |
|---|---|
| Netlify | Frontend deployment |
| Render | Backend deployment |
| Neon | PostgreSQL database hosting |
| Firebase | Authentication infrastructure |
| GitHub | Source control and collaboration |
| Novac | Payment services |

## 7. Backend Organization

The backend is organized into NestJS modules. Each module is responsible for a distinct application capability.

```text
backend/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── auth/
│   │   ├── firebase/
│   │   ├── guards/
│   │   └── ...
│   ├── notifications/
│   ├── payments/
│   ├── profiles/
│   ├── reservations/
│   ├── resources/
│   ├── prisma/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── prisma7.config.ts
├── package.json
└── .env.example
```

### Module responsibilities

**Authentication module**

Handles Firebase token verification, account synchronization, and protected access to application resources.

**Resources module**

Manages resource listings, categories, availability, discovery, and ownership.

**Reservations module**

Manages reservation requests, approval, rejection, cancellation, handover, and return confirmation.

**Payments module**

Handles Novac checkout initiation, payment records, transaction verification, and webhook processing.

**Profiles module**

Manages personal profile operations and public profile information.

**Notifications module**

Manages in-app notifications and notification read status.

**Prisma module**

Provides database connectivity and Prisma client access to the application modules.

This organization separates business responsibilities and makes the backend easier to maintain and extend.

## 8. Database and Data Integrity

Campus Commons uses PostgreSQL as its relational database, with Prisma providing a structured interface for database operations.

The database stores the application's core records, including:

- User accounts and profile information.
- Firebase identity references.
- Resource listings and ownership.
- Reservation records and statuses.
- Payment records and transaction references.
- Notification records.

Prisma migrations are used to manage database schema changes.

The application also maintains a distinction between reservation status and payment status.

For example, an approved reservation does not automatically mean that payment has been completed. The payment must be verified independently before the process can proceed to the appropriate handover stage.

This separation helps maintain consistency between the borrowing workflow and the financial workflow.

## 9. Authentication and Security

Security is considered across authentication, API access, data handling, and payment processing.

### Authentication flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Firebase
    participant Backend
    participant Database

    User->>Frontend: Sign in or register
    Frontend->>Firebase: Authenticate user
    Firebase-->>Frontend: Firebase ID token
    Frontend->>Backend: Send token with API request
    Backend->>Firebase: Verify ID token
    Firebase-->>Backend: Verified identity
    Backend->>Database: Resolve Campus Commons account
    Database-->>Backend: User profile and role
    Backend-->>Frontend: Authorized response
```

### Security measures

- Firebase manages user authentication and email verification.
- The backend verifies Firebase ID tokens before granting access to protected endpoints.
- Protected operations use authenticated user information rather than trusting user identifiers supplied by the client.
- Account status and ownership are checked where relevant.
- Incoming request data is validated.
- Helmet provides additional HTTP security headers.
- Database credentials and payment secrets are configured through environment variables.
- Payment verification is performed server-side.
- Browser redirects are not treated as authoritative payment confirmation.

### Payment security

The payment integration is designed around backend verification.

The backend is responsible for calculating reservation charges, maintaining payment records, and confirming transaction outcomes with Novac.

Sensitive payment credentials remain on the server and should never be exposed in frontend code or committed to the repository.

## 10. API Overview

The backend exposes a versioned REST API.

**Production API base URL**

`https://campus-commons-0tb0.onrender.com/api/v1`

**Local development API base URL**

`http://localhost:5000/api/v1`

### Core endpoints

| Module | Method | Endpoint | Purpose |
|---|---|---|---|
| Authentication | POST | `/auth/firebase` | Establish a Campus Commons session using a Firebase ID token |
| Resources | GET | `/resources` | Browse resources |
| Resources | GET | `/resources/categories` | Retrieve resource categories |
| Resources | GET | `/resources/my-listings` | Retrieve personal listings |
| Resources | GET | `/resources/:id` | Retrieve resource details |
| Resources | POST | `/resources` | Create a resource listing |
| Resources | PATCH | `/resources/:id` | Update a resource listing |
| Reservations | POST | `/reservations/:resourceId` | Request a reservation |
| Reservations | GET | `/reservations/my-requests` | Retrieve personal reservation requests |
| Reservations | GET | `/reservations/for-my-resources` | Retrieve requests for owned resources |
| Reservations | PATCH | `/reservations/:id/approve` | Approve a reservation |
| Reservations | PATCH | `/reservations/:id/reject` | Reject a reservation |
| Reservations | PATCH | `/reservations/:id/cancel` | Cancel an eligible reservation |
| Payments | POST | `/payments/reservations/:reservationId/checkout` | Initiate payment checkout |
| Payments | GET | `/payments/my-payments` | Retrieve payment history |
| Profiles | GET | `/profiles/me` | Retrieve personal profile |
| Profiles | PATCH | `/profiles/me` | Update personal profile |
| Notifications | GET | `/notifications` | Retrieve notifications |
| Notifications | GET | `/notifications/unread-count` | Retrieve unread notification count |

Additional reservation, payment, profile, resource, and notification operations are available in their respective modules.

Protected API requests use a Firebase ID token:

```http
Authorization: Bearer FIREBASE_ID_TOKEN
```

The backend verifies this token before processing protected operations.

## 11. Project Structure

The repository is organized into separate frontend and backend applications.

```text
campus-commons/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── ...
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── auth/
│   │   ├── notifications/
│   │   ├── payments/
│   │   ├── profiles/
│   │   ├── reservations/
│   │   ├── resources/
│   │   └── prisma/
│   ├── test/
│   ├── prisma7.config.ts
│   └── package.json
│
└── README.md
```

## 12. Running the Project Locally

### Prerequisites

Before running Campus Commons locally, ensure you have:

- Node.js and npm installed.
- Git installed.
- A PostgreSQL database or Neon project.
- A Firebase project with Authentication enabled.
- Novac developer credentials for payment integration.

### Step 1: Clone the repository

```bash
git clone https://github.com/thefortune-tech/campus-commons.git

cd campus-commons
```

### Step 2: Configure the backend

```bash
cd backend
npm install
```

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Configure the required backend variables.

| Variable | Purpose |
|---|---|
| `PORT` | Backend server port |
| `NODE_ENV` | Application environment |
| `DATABASE_URL` | Pooled PostgreSQL connection |
| `DIRECT_URL` | Direct PostgreSQL connection for migrations |
| `FRONTEND_URL` | Allowed frontend origin |
| `FIREBASE_PROJECT_ID` | Firebase project identifier |
| `FIREBASE_CLIENT_EMAIL` | Firebase Admin service-account email |
| `FIREBASE_PRIVATE_KEY` | Firebase Admin private key |
| `NOVAC_BASE_URL` | Novac API base URL |
| `NOVAC_PUBLIC_KEY` | Novac public API credential |
| `NOVAC_SECRET_KEY` | Novac secret API credential |
| `NOVAC_WEBHOOK_ALLOWED_IPS` | Optional webhook IP allowlist |

Use the exact variable names in `backend/.env.example` as the source of truth for your local configuration.

Never commit `.env` files, service-account JSON files, or private credentials.

### Step 3: Configure the database

Set the PostgreSQL connection strings in the backend environment.

Apply existing migrations:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Generate the Prisma client if required by the local setup:

```bash
npx prisma generate --config prisma7.config.ts
```

### Step 4: Start the backend

```bash
npm run start:dev
```

The backend should be available at:

`http://localhost:5000/api/v1`

Health check:

`http://localhost:5000/api/v1/health`

### Step 5: Configure the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create the frontend environment file:

```powershell
Copy-Item .env.example .env
```

Configure the frontend variables:

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend API base URL, including `/api/v1` |
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project identifier |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web application ID |

Use the Firebase Web App configuration from your Firebase project.

### Step 6: Start the frontend

```bash
npm run dev
```

Vite will display the local development URL in the terminal.

### Step 7: Build the applications

Frontend:

```bash
cd frontend
npm run build
```

Backend:

```bash
cd backend
npm run build
```

Both applications should build successfully before deployment.

## 13. Deployment

Campus Commons uses separate hosting services for the frontend and backend.

| Application component | Hosting provider | Deployment |
|---|---|---|
| Frontend | Netlify | `https://campus-commons.netlify.app` |
| Backend | Render | `https://campus-commons-0tb0.onrender.com` |
| Database | Neon | Managed PostgreSQL |
| Authentication | Firebase | Firebase Authentication |
| Payment processing | Novac | External payment service |

The frontend communicates with the deployed backend through the configured API URL.

The backend connects to Neon PostgreSQL and uses Firebase Admin for authentication verification.

Production environment variables must be configured through the respective hosting dashboards rather than committed to source control.

**Note:** Render's free service may experience a cold start after periods of inactivity. The first request after inactivity can therefore take longer than subsequent requests.

## 14. Testing and Quality Assurance

Testing and validation are important parts of the Campus Commons development process.

The project includes build checks and application-level testing during development.

### Areas of validation

- User registration and authentication.
- Email verification.
- Google sign-in.
- Protected API access.
- Resource creation and discovery.
- Reservation request submission.
- Reservation approval and rejection.
- Payment checkout and transaction verification.
- Handover and return operations.
- Notification handling.
- Database migration and persistence.

### Useful backend commands

```bash
npm run build
npm test
npm run test:e2e
npm run lint
```

### Useful frontend command

```bash
npm run build
```

The actual availability of each test and lint script depends on the scripts configured in the corresponding `package.json`.

## 15. Future Development Opportunities

Campus Commons is designed to provide a foundation that can grow beyond its initial implementation.

Potential areas of further development include:

- Stronger user and resource-owner trust mechanisms.
- Resource ratings and reviews.
- More advanced discovery and filtering.
- Reservation history and improved activity tracking.
- More detailed analytics for resource owners.
- Improved dispute and issue-resolution workflows.
- Expanded campus and institutional support.
- Additional payment and transaction reporting capabilities.

These opportunities can extend the platform while preserving its central focus: making resources more accessible within university communities.

## 16. Project Links

| Resource | Link |
|---|---|
| Live application | https://campus-commons.netlify.app |
| Backend API | https://campus-commons-0tb0.onrender.com/api/v1 |
| Backend health check | https://campus-commons-0tb0.onrender.com/api/v1/health |
| GitHub repository | https://github.com/thefortune-tech/campus-commons |

### Project screenshots

Screenshots of the running application can be added here to demonstrate the product interface.

Suggested screenshots:

1. Login and registration.
2. Main dashboard.
3. Resource discovery.
4. Resource details.
5. Reservation management.
6. Payment experience.
7. User profile.

Store screenshots in a repository folder such as `docs/images/` and reference them using relative Markdown image paths.

## 17. Team

**Team VEXORA**

Built for the Google Developer Group on Campus, OAU hackathon challenge.

---

<p align="center">
  <strong>Campus Commons</strong>
  <br />
  Making campus resources more accessible through trusted sharing.
</p>