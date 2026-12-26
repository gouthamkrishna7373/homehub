# Deploy HomeHub to Render

This project is ready for Render deployment with SQLite on a persistent disk.
The disk preserves database records and uploaded images/videos across deploys.

## 1. Push the project to GitHub

Create a GitHub repository and push the contents of this project folder.
Do not commit `.env`, `*.db`, uploaded files, or secrets.

## 2. Create the Render Blueprint

1. Sign in to Render.
2. Choose **Blueprints** → **New Blueprint**.
3. Connect the GitHub repository.
4. Render reads `render.yaml`.
5. Use the service name `homehub` or change it before creating the service.

## 3. Configure email OTP

The Blueprint leaves SMTP values unset. In Render's service environment:

- `SMTP_HOST`: `smtp.gmail.com`
- `SMTP_PORT`: `587`
- `SMTP_USER`: your Gmail address
- `SMTP_PASSWORD`: a Google App Password, not your normal Gmail password
- `SMTP_FROM`: the same Gmail address
- `SMTP_USE_TLS`: `true`

Without SMTP values, forgot-password requests show a clear configuration message.

## 4. Deploy

Render runs:

```text
pip install -r requirements.txt
python scripts/init_sqlite.py && gunicorn app:app
```

The initializer creates tables only when needed. It does not delete existing records.

## 5. Verify the public URL

Render provides a URL similar to:

```text
https://homehub.onrender.com
```

Verify:

1. `/` shows no data on a fresh database.
2. Registration saves a real account.
3. Company owners can upload images/videos.
4. The two authorized admin emails can access `/admin/dashboard`.
5. Normal users receive 403 from `/api/admin/users`.
6. Refreshing preserves records.

## Production database and storage

- Database: SQLite at `/var/data/homehub.db`
- Uploads: `/var/data/uploads`
- Persistent disk: `homehub-data`, mounted at `/var/data`
- Database and uploads survive normal redeploys.
- The `starter` plan is used because persistent disks require a paid web-service plan.
- The service may still restart during platform maintenance, but the persistent disk preserves data.

## Important

- The persistent disk is not a database backup. Export `homehub.db` periodically.
- Do not use the local `homehub.db` as a production database unless it is intentionally uploaded.
- For a managed MySQL database, configure `DB_BACKEND=mysql` and the MySQL environment variables instead. The current Render Blueprint uses SQLite for a simple production deployment.
