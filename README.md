# Project and Task Management REST API

A Node.js and Express backend for managing projects, team membership and access permissions. The main technical focus is a JWT-based authentication module that handles the user authentication lifecycle, including registration, email verification, login, token renewal, logout and password recovery.

This is a backend-only portfolio project. The authentication, health-check and project routes are registered; task, subtask and note management are part of the broader project scope and are still in development.

## Technology stack

| Technology                     | Purpose                                                           |
| ------------------------------ | ----------------------------------------------------------------- |
| Node.js & Express.js           | REST API, routing and middleware                                  |
| MongoDB & Mongoose             | Document modelling, queries, indexes and database lifecycle hooks |
| JSON Web Tokens (jsonwebtoken) | Access and refresh token generation and verification              |
| bcrypt                         | Password hashing and comparison                                   |
| Node.js Crypto                 | Temporary token generation and SHA-256 hashing                    |
| express-validator              | Request validation                                                |
| cookie-parser & CORS           | Cookie parsing and cross-origin configuration                     |
| Postman                        | Manual endpoint testing                                           |

## Authentication and authorization

### 1. Password hashing and database middleware

Password hashing is implemented at the model level using a Mongoose pre-save hook. When a password is created or modified, it is hashed with bcrypt using a cost factor of 10 before being stored in MongoDB. The hook checks whether the password has changed to avoid rehashing it during unrelated updates.

A custom Mongoose instance method compares the supplied password against the stored hash during login and password changes.

### 2. JWT access and refresh token lifecycle

The User model provides separate methods for signing access and refresh tokens. Each token has its own environment-configured signing secret and expiration period.

- Upon login, the controller verifies the user's credentials and generates both tokens.
- The refresh token is stored against the user in MongoDB.
- Tokens are sent in HttpOnly and Secure cookies, and also returned in the JSON response.
- Protected endpoints verify the access token using custom middleware.
- The refresh endpoint validates the incoming refresh token's signature and compares it against the stored token before issuing another token pair.
- Logout clears the stored refresh token and both cookies. An already-issued access token is not individually revoked by logout.

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth Controller
    participant U as User Model
    participant D as MongoDB
    C->>A: POST /auth/login
    A->>D: Find user
    A->>U: Compare password with bcrypt
    A->>U: Generate access and refresh tokens
    A->>D: Persist refresh token
    A-->>C: Token pair and cookies
    C->>A: POST /auth/refresh-token
    A->>A: Verify refresh JWT
    A->>D: Retrieve user and stored refresh token
    A->>A: Compare incoming and stored tokens
    A->>U: Generate token pair
    A->>D: Save refresh token
    A-->>C: Updated token pair and cookies
```

### 3. Email verification and password recovery

The User model implements a reusable temporary-token generator for both workflows:

- Generate 20 cryptographically random bytes and encode them as a hexadecimal token.
- Hash the token using SHA-256.
- Store the hash and a 20-minute expiration time in MongoDB.
- Send the original token in an email link.
- Hash the token received by the API and query for a matching, unexpired stored hash.
- Clear the token and expiration fields after successful verification or password reset.

Email verification updates the user's verification status. Password recovery updates the password through the same model-level hashing mechanism used during registration. The verification flow is implemented separately from login; login does not currently enforce verified-email status.

```mermaid
flowchart TD
    A[Registration or password reset request] --> B[Generate random temporary token]
    B --> C[SHA-256 hash and 20-minute expiry]
    C --> D[(Store hash and expiry)]
    B --> E[Send original token in email link]
    E --> F[User submits token]
    F --> G[Hash received token]
    G --> H{Stored hash matches and is unexpired?}
    D --> H
    H -->|Yes| I[Verify email or reset password]
    I --> J[Clear stored token and expiry]
    H -->|No| K[Reject request]
```

### 4. Authentication middleware

The custom `verifyJWT` middleware:

1. Extracts the access token from a cookie or the Authorization header.
2. Verifies the token using the configured access-token secret.
3. Retrieves the associated user from MongoDB.
4. Attaches the user document to `req.user` and forwards the request.
5. Returns an authentication error if the token is missing, invalid or the user cannot be found.

All registered project routes pass through this middleware.

### 5. Project-level role-based access control (RBAC)

Authentication establishes the identity of the requesting user; authorization determines whether that user can perform an operation on a particular project.

The `validateProjectPermissions(roles)` middleware factory accepts a list of allowed roles. It queries the ProjectMember collection using the project ID and authenticated user ID, checks the user's assigned role, and rejects disallowed operations with HTTP 403.

This relationship enables a user's role to be evaluated independently for each project rather than assigning a single global project permission.

```mermaid
flowchart TD
    A[Project API request] --> B[verifyJWT]
    B --> C{Valid token and existing user?}
    C -->|No| D[401 Unauthorized]
    C -->|Yes| E[req.user]
    E --> F[validateProjectPermissions]
    F --> G[(ProjectMember lookup)]
    G --> H{Membership exists?}
    H -->|No| I[Reject request]
    H -->|Yes| J{Role allowed?}
    J -->|No| K[403 Forbidden]
    J -->|Yes| L[Controller]
    L --> M[(MongoDB)]
```

This diagram represents project-specific operations that have permission middleware, not the project listing and creation routes.

## Project and member management

- Create projects with a name and optional description.
- Retrieve projects associated with the authenticated user.
- Retrieve details for an individual project.
- Update project information with admin-level permissions.
- Retrieve team members and their project roles.
- Update project member roles and remove memberships using admin-protected routes.
- Use MongoDB aggregation and document relationships to retrieve project and member information.

Project deletion has a controller and route under development. The original requirements also include adding project members, task assignments, subtasks, notes and file attachments; these should not be regarded as completed API functionality until the corresponding routes are connected and tested.

## Backend architecture

```mermaid
flowchart LR
    A[Postman or API client] --> B[Express application]
    B --> C[REST routes]
    C --> D[Authentication, permissions and validation as required]
    D --> E[Controllers]
    E --> F[Mongoose models]
    F --> G[(MongoDB)]
    E --> H[Email utilities]
```

The project separates routing, controllers, middleware, validation, data models and shared utilities. Custom response and error classes and an asynchronous handler wrapper are used to organise controller logic.

## API reference

Base URL for local testing: `http://localhost:8080/api/v1`

### Authentication — `/auth`

| Method | Path                             | JWT middleware required     | Purpose                                          |
| ------ | -------------------------------- | --------------------------- | ------------------------------------------------ |
| POST   | /register                        | No                          | Register an account                              |
| POST   | /login                           | No                          | Authenticate and issue tokens                    |
| GET    | /verify-email/:verificationToken | No                          | Verify email using temporary token               |
| POST   | /refresh-token                   | No (refresh token required) | Renew access and refresh tokens                  |
| POST   | /forgot-password                 | No                          | Request password reset                           |
| POST   | /reset-password/:resetToken      | No                          | Reset password using temporary token             |
| POST   | /logout                          | Yes                         | Clear refresh token and authentication cookies   |
| GET    | /current-user                    | Yes                         | Retrieve authenticated user                      |
| POST   | /change-password                 | Yes                         | Change password after verifying current password |
| POST   | /resend-email-verification       | Yes                         | Request another verification link                |

### Projects — `/projects`

All endpoints below require authentication. Project-specific routes also check project membership and roles.

| Method | Path                        | Permission            | Purpose                                          |
| ------ | --------------------------- | --------------------- | ------------------------------------------------ |
| POST   | /create                     | Authenticated user    | Create project                                   |
| GET    | /create                     | Authenticated user    | List user's projects                             |
| GET    | /:projectId                 | Allowed project roles | Retrieve project details                         |
| PUT    | /:projectId                 | Admin                 | Update project                                   |
| DELETE | /:projectId                 | Admin                 | Delete project (route wiring pending correction) |
| GET    | /:projectId/members         | Allowed project roles | List project members                             |
| PUT    | /:projectId/members/:userId | Admin                 | Update member role                               |
| DELETE | /:projectId/members/:userId | Admin                 | Remove project membership                        |

### Health check

| Method | Path         | Purpose              |
| ------ | ------------ | -------------------- |
| GET    | /healthcheck | Service health check |

## Local setup

Prerequisites: Node.js, npm, a MongoDB database, and an email service configured for the verification and reset workflows.

1. Clone the repository and install dependencies.

   ```bash
   git clone https://github.com/rI-PROG7/project-task-management-api.git
   cd project-task-management-api
   npm ci
   ```

2. Configure a local `.env` file. The following are configuration names confirmed by the shared authentication and application code. They are examples, not real credentials.

   ```dotenv
   ACCESS_TOKEN_SECRET=<your-access-token-secret>
   ACCESS_TOKEN_EXPIRY=15m
   REFRESH_TOKEN_SECRET=<your-refresh-token-secret>
   REFRESH_TOKEN_EXPIRY=7d
   CORS_ORIGIN=http://localhost:3000
   FORGOT_PASSWORD_REDIRECT_URL=<your-password-reset-url>
   ```

   Configure the database connection, port and email service using the environment variable names expected by the project's server entry point, database configuration and mail utility. The complete configuration and startup script still need to be documented.

3. 3. Start the development server:

   ```bash
   npm run dev
   ```

   Alternatively, start the server without Nodemon:

   ```bash
   npm start
   ```

4. Use Postman to send requests to the configured local server. For protected routes, supply an access token using the Authorization header or the authentication cookie.

## Example requests

**Create project**

```http
POST /api/v1/projects/create
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{
  "name": "E-commerce Website",
  "description": "A collaborative development project"
}
```

**Retrieve project members**

```http
GET /api/v1/projects/<project-id>/members
Authorization: Bearer <access-token>
```

**Update project member role**

```http
PUT /api/v1/projects/<project-id>/members/<user-id>
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{
  "newRole": "member"
}
```

Use a test member rather than changing the only administrator's own role.

## Testing and development status

Postman was used to manually test project creation, project listing, project details, project updates and member retrieval.

Further testing and refinement:

- Align generated verification links with the registered authentication route and complete end-to-end tests of email verification, password reset, token refresh and logout.
- Review authentication error handling, token handling and response-field filtering; remove temporary token logging.
- Validate expired and invalid tokens and rejected project permissions.
- Complete and test project deletion, member role changes and member removal.
- Connect and test task, subtask and note management routes.
- Add an exported Postman collection and an environment template with placeholders.
- Add automated tests for authentication and authorization.

This repository is a learning and portfolio project, not a production-ready authentication service.

## Author

Rishabh Singh — [GitHub](https://github.com/rI-PROG7)
