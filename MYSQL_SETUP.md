# MySQL + Prisma setup

## Local Docker setup

From the `infra` directory:

```bash
cp .env.example .env
# Edit .env and set strong passwords and the n8n encryption key.
docker compose up -d
```

## Backend setup

From the `backend` directory, copy `.env.example` to `.env`. The default local connection is:

```env
DATABASE_URL="mysql://salon:change-me@localhost:3306/salon_db"
```

Make sure the password matches `MYSQL_PASSWORD` in `infra/.env`.

Then run:

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

For production, use `npx prisma migrate deploy` after creating and testing migrations. Keep MySQL private (do not expose 3306 to the public internet), use strong secrets, automated backups, and a persistent volume.
