# HumeHub

HumeHub is a full-stack construction materials marketplace built with React,
Tailwind CSS, Express, MySQL, JWT, bcrypt, Multer, Recharts, and Lucide.

## Project structure

```text
database/
  backend/
    node/
    config/db.js
    controllers/
    middleware/
    models/
    routes/
    uploads/
    server.js
    database/
      schema.sql
      seed.sql
  frontend/
    src/
      components/
      context/
      pages/
      services/
  .env.example
  package.json
  README.md
```

## Install

Requirements:

- Node.js 20 or newer
- npm
- MySQL 8+

From the `database/backend/node` folder:

```bash
npm run install:all
```

## Configure MySQL

1. Create the database and tables:

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

2. Copy `.env.example` to `.env`.
3. Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and a long
   random `JWT_SECRET`.
4. Keep `ADMIN_EMAILS` set to only the two authorized email addresses.

The database credentials are intentionally not stored in source control.

## Run locally

Start backend and frontend together:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

The API runs on:

```text
http://localhost:5000
```

For production:

```bash
npm run build
npm start
```

The Express server serves `database/frontend/dist` when it exists.

## Main APIs

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/select-role`
- `GET /api/products`
- `GET /api/products/:id`
- `POST /api/products` (company owner, multipart media upload)
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`
- `POST /api/products/compare`
- `GET /api/dashboard/home-owner`
- `GET /api/admin/users`
- `GET /api/admin/companies`
- `GET /api/admin/products`
- `PATCH /api/admin/products/:id/status`
- `DELETE /api/admin/products/:id`
- `PATCH /api/admin/users/:id/status`

## Security

- Passwords are hashed with bcrypt.
- JWTs expire after 8 hours.
- Admin role is derived server-side from the two configured admin emails.
- A normal user cannot change their role to admin.
- Company owners can edit/delete only their own products.
- Admin routes require an admin JWT.
- Login requests are rate-limited.
- Uploaded file types and sizes are validated.

## Database credentials unavailable

The schema and configuration instructions are included, but a live MySQL database
cannot be verified without MySQL credentials. No live database connection is
pretended.
