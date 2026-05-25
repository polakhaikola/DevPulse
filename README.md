# DevPulse API

A collaborative REST API for software teams to report bugs, suggest features, and coordinate resolutions.

---

## 🔗 Live Demo

- **Base URL:** `https://your-app.vercel.app/api`
- **Health Check:** `https://your-app.vercel.app/api/health`

> Replace `your-app.vercel.app` with your Vercel deployment URL after deploying.

---

## ✨ Features

- JWT-based authentication (signup & login)
- Role-based access control (contributor vs maintainer)
- Full issue lifecycle: create, read, update, delete
- Filter issues by type and status
- Sort issues by newest or oldest
- Centralized error handling with descriptive messages
- Input validation across all endpoints
- PostgreSQL with raw SQL (no ORM)
- Production-ready with Vercel + NeonDB deployment

---

## 🛠️ Tech Stack

| Technology   | Purpose                          |
|--------------|----------------------------------|
| Node.js      | Runtime (LTS 24.x)               |
| TypeScript   | Static typing                    |
| Express.js   | HTTP framework                   |
| PostgreSQL   | Relational database              |
| pg           | Raw PostgreSQL driver            |
| bcrypt       | Password hashing (salt: 10)      |
| jsonwebtoken | JWT authentication               |
| dotenv       | Environment variable management  |
| cors         | Cross-origin resource sharing    |

---

## 📁 Project Structure

```
devpulse/
├── src/
│   ├── config/         # Database connection pool
│   ├── middleware/     # Auth guard, error handler
│   ├── modules/
│   │   ├── auth/       # Signup, Login
│   │   └── issues/     # CRUD + permissions
│   ├── utils/          # AppError, validate, response helpers
│   ├── app.ts
│   └── server.ts
├── .env.example
├── vercel.json
└── tsconfig.json
```

---

## ⚙️ Local Setup

### Prerequisites

- Node.js 24.x or higher
- PostgreSQL database (local, NeonDB, or Supabase)

### Steps

**1. Clone the repository**

```bash
git clone https://github.com/yourusername/devpulse.git
cd devpulse
```

**2. Install dependencies**

```bash
npm install
```

**3. Create environment file**

```bash
cp .env.example .env
```

**4. Fill in your `.env` values**

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/dbname
JWT_SECRET=your_secret_key_here
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5000
```

**5. Create database tables**

Run the following SQL on your PostgreSQL database:

```sql
CREATE TABLE IF NOT EXISTS users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100)  NOT NULL,
  email       VARCHAR(150)  UNIQUE NOT NULL,
  password    TEXT          NOT NULL,
  role        VARCHAR(20)   NOT NULL DEFAULT 'contributor'
                            CHECK (role IN ('contributor', 'maintainer')),
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS issues (
  id           SERIAL PRIMARY KEY,
  title        VARCHAR(150)  NOT NULL,
  description  TEXT          NOT NULL,
  type         VARCHAR(30)   NOT NULL CHECK (type IN ('bug', 'feature_request')),
  status       VARCHAR(30)   NOT NULL DEFAULT 'open'
                             CHECK (status IN ('open', 'in_progress', 'resolved')),
  reporter_id  INTEGER       NOT NULL,
  created_at   TIMESTAMPTZ   DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   DEFAULT NOW()
);
```

**6. Start development server**

```bash
npm run dev
```

The API will be available at `http://localhost:5000/api`.

**7. Build for production**

```bash
npm run build
npm start
```

---

## 👥 User Roles

| Role        | Permissions                                                                 |
|-------------|-----------------------------------------------------------------------------|
| contributor | Register, login, create issues, view issues, edit own open issues           |
| maintainer  | All contributor permissions + edit any issue, delete issues, change status  |

---

## 🌐 API Endpoints

### Authentication

| Method | Endpoint           | Access | Description          |
|--------|--------------------|--------|----------------------|
| POST   | /api/auth/signup   | Public | Register new user    |
| POST   | /api/auth/login    | Public | Login and get token  |

### Issues

| Method | Endpoint         | Access          | Description              |
|--------|------------------|-----------------|--------------------------|
| POST   | /api/issues      | Authenticated   | Create a new issue       |
| GET    | /api/issues      | Public          | Get all issues (filters) |
| GET    | /api/issues/:id  | Public          | Get a single issue       |
| PATCH  | /api/issues/:id  | Authenticated   | Update an issue          |
| DELETE | /api/issues/:id  | Maintainer only | Delete an issue          |

### System

| Method | Endpoint    | Access | Description      |
|--------|-------------|--------|------------------|
| GET    | /api/health | Public | API health check |

### Query Parameters (GET /api/issues)

| Parameter | Values                              | Default  |
|-----------|-------------------------------------|----------|
| sort      | `newest`, `oldest`                  | `newest` |
| type      | `bug`, `feature_request`            | (all)    |
| status    | `open`, `in_progress`, `resolved`   | (all)    |

---

## 🔐 Authentication

All protected routes require the JWT token in the `Authorization` header:

```
Authorization: <your_jwt_token>
```

The token is returned from `POST /api/auth/login` and expires after 7 days.

---

## 📋 Request & Response Examples

### POST /api/auth/signup

**Request:**

```json
{
  "name": "John Doe",
  "email": "john@devpulse.com",
  "password": "securePass123",
  "role": "contributor"
}
```

**Response (201):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@devpulse.com",
    "role": "contributor",
    "created_at": "2026-01-20T09:00:00Z",
    "updated_at": "2026-01-20T09:00:00Z"
  }
}
```

### POST /api/auth/login

**Request:**

```json
{
  "email": "john@devpulse.com",
  "password": "securePass123"
}
```

**Response (200):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "John Doe",
      "email": "john@devpulse.com",
      "role": "contributor",
      "created_at": "2026-01-20T09:00:00Z",
      "updated_at": "2026-01-20T09:00:00Z"
    }
  }
}
```

### POST /api/issues

**Headers:** `Authorization: <token>`

**Request:**

```json
{
  "title": "Database connection timeout under load",
  "description": "Pool exhausts after 50+ concurrent queries causing 500 errors",
  "type": "bug"
}
```

**Response (201):**

```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "id": 1,
    "title": "Database connection timeout under load",
    "description": "Pool exhausts after 50+ concurrent queries causing 500 errors",
    "type": "bug",
    "status": "open",
    "reporter_id": 1,
    "created_at": "2026-01-20T10:30:00Z",
    "updated_at": "2026-01-20T10:30:00Z"
  }
}
```

### GET /api/issues?sort=newest&type=bug&status=open

**Response (200):**

```json
{
  "success": true,
  "message": "Issues fetched successfully",
  "data": [
    {
      "id": 1,
      "title": "Database connection timeout under load",
      "description": "Pool exhausts after 50+ concurrent queries causing 500 errors",
      "type": "bug",
      "status": "open",
      "reporter": {
        "id": 1,
        "name": "John Doe",
        "role": "contributor"
      },
      "created_at": "2026-01-20T10:30:00Z",
      "updated_at": "2026-01-20T10:30:00Z"
    }
  ]
}
```

### PATCH /api/issues/:id (contributor)

Contributors may only update their own open issues. They cannot change `status`.

### PATCH /api/issues/:id (maintainer)

Maintainers may update any issue, including `status` (`open`, `in_progress`, `resolved`).

### DELETE /api/issues/:id

Maintainer only. Returns success with no `data` field.

---

## 📊 Database Schema

### users

| Column     | Type         | Constraints                              |
|------------|--------------|------------------------------------------|
| id         | SERIAL       | PRIMARY KEY                              |
| name       | VARCHAR(100) | NOT NULL                                 |
| email      | VARCHAR(150) | UNIQUE, NOT NULL                         |
| password   | TEXT         | NOT NULL (bcrypt hashed)                 |
| role       | VARCHAR(20)  | DEFAULT `contributor`, CHECK constraint  |
| created_at | TIMESTAMPTZ  | DEFAULT NOW()                            |
| updated_at | TIMESTAMPTZ  | DEFAULT NOW()                            |

### issues

| Column      | Type         | Constraints                              |
|-------------|--------------|------------------------------------------|
| id          | SERIAL       | PRIMARY KEY                              |
| title       | VARCHAR(150) | NOT NULL                                 |
| description | TEXT         | NOT NULL                                 |
| type        | VARCHAR(30)  | CHECK (`bug`, `feature_request`)         |
| status      | VARCHAR(30)  | DEFAULT `open`, CHECK constraint         |
| reporter_id | INTEGER      | NOT NULL (validated in application code) |
| created_at  | TIMESTAMPTZ  | DEFAULT NOW()                            |
| updated_at  | TIMESTAMPTZ  | DEFAULT NOW()                            |

---

## ⚡ HTTP Status Codes Used

| Code | Meaning               | When Used                              |
|------|-----------------------|----------------------------------------|
| 200  | OK                    | Successful GET, PATCH, DELETE          |
| 201  | Created               | Successful POST                        |
| 400  | Bad Request           | Validation errors, invalid input       |
| 401  | Unauthorized          | Missing or invalid JWT                 |
| 403  | Forbidden             | Insufficient role or permissions       |
| 404  | Not Found             | Resource or route not found            |
| 409  | Conflict              | Status conflict (editing closed issue) |
| 500  | Internal Server Error | Unexpected server error                |

---

## 🚀 Deployment

### Backend: Vercel

1. Push your code to GitHub.
2. Import the repository at [vercel.com](https://vercel.com).
3. Framework Preset: **Other**
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Install Command: `npm install`
7. Add environment variables (see below).
8. Deploy and test `GET /api/health`.

### Database: NeonDB (recommended)

1. Create a project at [neon.tech](https://neon.tech).
2. Copy the connection string (include `?sslmode=require`).
3. Run the `users` and `issues` CREATE TABLE SQL in the Neon SQL editor.
4. Set `DATABASE_URL` in Vercel environment variables.

### Database: Supabase (alternative)

1. Create a project at [supabase.com](https://supabase.com).
2. Copy the URI connection string from Settings → Database.
3. Run the same CREATE TABLE SQL in the SQL editor.
4. Set `DATABASE_URL` in Vercel.

### Vercel Environment Variables

| Variable         | Example / Notes                                      |
|------------------|------------------------------------------------------|
| `DATABASE_URL`   | NeonDB/Supabase PostgreSQL connection string         |
| `JWT_SECRET`     | Minimum 32-character secret key                      |
| `NODE_ENV`       | `production`                                         |
| `ALLOWED_ORIGINS`| `*` or comma-separated frontend URLs                 |

---

## 🧪 Quick Smoke Test (local)

```bash
# Health
curl http://localhost:5000/api/health

# Signup
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'

# Login (save token)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

---

## 📜 License

MIT
