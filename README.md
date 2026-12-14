# Secure Expense API

A RESTful Expense Management API built using Node.js, Express.js and PostgreSQL. The application provides authenticated expense management, account-level authorization, and protection against duplicate requests through database-backed idempotency.

## 1. Project Overview

The Secure Expense API allows users to register, log in and manage their personal expenses through REST API endpoints.

Each user can access and modify only their own expense records. JWT-based authentication protects the API, while PostgreSQL constraints enforce data integrity and prevent duplicate expense creation.

The project also includes automated security tests and a load test to evaluate the reliability and performance of the API.

### Key Features

- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Account-level authorization.
- Create, read, update and delete expense operations.
- Idempotency-based duplicate request prevention.
- Database constraints for data integrity.
- Automated security and concurrency tests.
- Load testing using Autocannon.

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| Docker | Database containerization |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Jest | Automated testing |
| Supertest | API endpoint testing |
| Autocannon | Load testing |
| Helmet | HTTP security headers |
| CORS | Cross-origin request handling |

## 3. Project Structure

```text
SecureExpenseAPI/
│
├── database/
│   ├── schema.sql
│   └── seed.js
│
├── load-test/
│   └── expenses.js
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   └── expenseController.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── expenseRoutes.js
│   │
│   ├── utils/
│   │   └── token.js
│   │
│   ├── app.js
│   └── server.js
│
├── tests/
│   └── expenses.test.js
│
├── .env
├── .gitignore
├── docker-compose.yml
├── package.json
└── package-lock.json
```

## 4. Database Design

The application uses PostgreSQL with two tables: `users` and `expenses`.

### Users Table

Stores account information.

| Column | Description |
|---|---|
| id | Primary key |
| name | User's name |
| email | Unique email address |
| password_hash | Hashed password |
| created_at | Account creation timestamp |

The email column has a case-insensitive unique index to prevent duplicate accounts.

### Expenses Table

Stores expenses associated with individual users.

| Column | Description |
|---|---|
| id | Primary key |
| user_id | Foreign key referencing users |
| title | Expense description |
| amount | Expense amount |
| category | Expense category |
| idempotency_key | Unique request identifier per user |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### Database Constraints

The database enforces the following constraints:

- Primary keys uniquely identify users and expenses.
- Foreign key relationships associate expenses with their owners.
- Expense amounts must be positive.
- Names, titles and categories cannot be empty.
- Email addresses must be unique regardless of letter case.
- An idempotency key cannot be reused by the same user for another expense.

The following composite unique constraint is particularly important:

```sql
UNIQUE (user_id, idempotency_key)
```

It ensures that duplicate expense creation requests cannot insert multiple records for the same user and idempotency key.

## 5. Authentication and Authorization

The application uses JSON Web Tokens (JWT) to authenticate users.

### Registration

Users register by providing their name, email and password.

Passwords are hashed using bcrypt with 12 salt rounds before being stored in PostgreSQL.

### Login

During login, the application compares the submitted password against the stored password hash.

If the credentials are valid, the server generates a JWT containing the authenticated user's ID and email.

The configured token expiration is 15 minutes.

### Authorization

Protected expense endpoints require a valid JWT in the Authorization header.

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

The authentication middleware verifies the token and attaches the authenticated user's identity to the request.

Expense queries use the authenticated user's ID to restrict access to their records.

For example:

```sql
SELECT *
FROM expenses
WHERE id = $1 AND user_id = $2;
```

This prevents users from reading, updating or deleting expenses belonging to other accounts.

Unauthorized cross-account access returns HTTP 404, without revealing whether another user's expense exists.

## 6. Idempotency and Duplicate Request Prevention

Idempotency prevents repeated API requests from creating duplicate expense records.

When creating an expense, the client must provide an `Idempotency-Key` header.

Example:

```http
POST /api/expenses
Authorization: Bearer YOUR_JWT_TOKEN
Idempotency-Key: expense-001
Content-Type: application/json
```

The server attempts to insert the expense using PostgreSQL's `ON CONFLICT DO NOTHING` mechanism.

If the key already exists for that user, the application retrieves the existing expense and compares its title, amount and category with the new request.

The following outcomes are supported:

| Situation | Response |
|---|---|
| New idempotency key | 201 Created |
| Same key and same data | 200 OK |
| Same key with different data | 409 Conflict |

### Concurrent Request Handling

The database's composite unique constraint handles simultaneous requests using the same idempotency key.

If multiple requests attempt to insert the same key concurrently, PostgreSQL ensures that only one expense record is inserted. Other requests retrieve the existing record.

This avoids relying solely on application-level checks, which can fail when multiple requests arrive simultaneously.

No separate idempotency table is required.

## 7. API Documentation

Base URL:

```text
http://localhost:5000
```

### Health Check

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API availability |

### Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate an existing user |

### Expense Endpoints

All expense endpoints require JWT authentication.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/expenses` | Create an expense |
| GET | `/api/expenses` | Retrieve all expenses belonging to the user |
| GET | `/api/expenses/:id` | Retrieve a specific expense |
| PUT | `/api/expenses/:id` | Update an expense |
| DELETE | `/api/expenses/:id` | Delete an expense |

### Example Expense Request

```json
{
    "title": "Groceries",
    "amount": 1200,
    "category": "Food"
}
```

Expense creation additionally requires an `Idempotency-Key` header.

## 8. Installation and Execution

### Prerequisites

- Node.js 18 or later.
- npm.
- Docker Desktop.
- Postman (recommended for API testing).

### Step 1: Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd SecureExpenseAPI
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root.

```dotenv
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://expense_admin:expense_password@localhost:5433/secure_expense_db
JWT_SECRET=YOUR_RANDOM_SECRET
JWT_EXPIRES_IN=15m
```

Replace `YOUR_RANDOM_SECRET` with a securely generated secret.

Do not commit the `.env` file to Git.

### Step 4: Start PostgreSQL

Run:

```bash
docker compose up -d
```

This starts the PostgreSQL container using the provided Docker Compose configuration.

### Step 5: Create Database Tables

In PowerShell, execute:

```powershell
Get-Content .\database\schema.sql | docker exec -i secure-expense-db psql -U expense_admin -d secure_expense_db
```

### Step 6: Seed the Database

Run:

```bash
npm run seed
```

This creates two synthetic user accounts and four sample expenses.

Sample credentials:

| User | Email | Password |
|---|---|---|
| Raj | raj@example.com | Raj@12345 |
| Alex | alex@example.com | Alex@12345 |

These credentials are for local demonstration purposes only.

### Step 7: Start the API

Run:

```bash
npm run dev
```

The API will run at:

```text
http://localhost:5000
```

Verify availability using:

```text
http://localhost:5000/api/health
```

## 9. Automated Testing

Jest and Supertest are used to test API security, authorization and idempotency.

Run the test suite using:

```bash
npm test
```

### Test Cases

| Test Case | Expected Result |
|---|---|
| Raj attempts to read Alex's expense | 404 Not Found |
| Raj attempts to update Alex's expense | 404 Not Found |
| Raj attempts to delete Alex's expense | 404 Not Found |
| Invalid JWT token | 401 Unauthorized |
| Expired JWT token | 401 Unauthorized |
| Repeated request with the same key | Existing expense returned |
| Same key with different data | 409 Conflict |
| Ten concurrent duplicate requests | Only one record inserted |

### Actual Test Results

- Test suites passed: 1
- Tests passed: 8
- Tests failed: 0
- Overall test pass rate: 100%

All eight automated tests passed successfully.

## 10. Load Testing

Autocannon is used to evaluate API performance under concurrent requests.

The load test targets:

```text
GET /api/expenses
```

Configuration:

- Concurrent connections: 10
- Test duration: 10 seconds
- Authentication: Valid JWT
- Operation: Expense retrieval

Run the load test using:

```bash
npm run load
```

### Actual Load Test Results

| Metric | Result |
|---|---:|
| Requests per second | 371.2 |
| Average latency | 26.48 ms |
| Total requests | 3,712 |
| Successful responses | 3,712 |
| Non-2xx responses | 0 |
| Errors | 0 |
| Timeouts | 0 |

All 3,712 requests completed successfully during the test.

The results demonstrate that the API handled the tested workload without reported request errors or timeouts.

These measurements represent a local development environment and should not be interpreted as production performance guarantees.

## 11. Security and Data Integrity

The application implements several mechanisms to protect user information and maintain database consistency:

1. Passwords are stored as bcrypt hashes rather than plain text.
2. JWT authentication protects expense endpoints.
3. Expense queries are restricted using the authenticated user's ID.
4. Parameterized SQL queries are used to prevent SQL injection.
5. PostgreSQL constraints enforce data integrity.
6. Idempotency prevents duplicate expense creation.
7. Helmet adds standard HTTP security headers.
8. Invalid and expired authentication tokens are rejected.

## 12. Conclusion

The Secure Expense API demonstrates the development of a small authenticated REST API with an emphasis on security, account isolation and reliable request handling.

JWT authentication and bcrypt provide secure account access, while PostgreSQL constraints enforce ownership relationships and prevent duplicate expense records.

The implementation also demonstrates idempotency under concurrent requests through database-level uniqueness constraints.

Automated testing confirmed that all eight security and idempotency test cases passed. The load test successfully processed 3,712 requests at an observed average throughput of 371.2 requests per second, with no reported errors or timeouts.

The project provides a working demonstration of backend API development, database integrity, authentication, authorization, concurrency handling and performance testing.

---

**Project:** Secure Expense API  
**Environment:** Local development  
**Database:** PostgreSQL  
**Testing:** Jest, Supertest and Autocannon


## AI USE
AI assistance has been utilized in writing tests, documentation and debugging.