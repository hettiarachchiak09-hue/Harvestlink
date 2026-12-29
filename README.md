# HarvestLink — Agricultural Marketplace MVP

A full-stack starter application connecting farmers and buyers.

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MySQL 8
- Authentication: JWT + bcrypt
- Hosting: Vercel (frontend), Render/Railway (backend)

## Features included
- Farmer and buyer registration/login
- Role-based dashboards
- Farmers can create, edit, and delete harvest listings
- Buyers can browse/search listings and place orders
- Farmers can view incoming orders and update order status
- Admin summary endpoint (admin role)
- Indicative price suggestion endpoint (rule-based MVP; not a trained AI model)

## Project structure
- `frontend/` — React web app
- `backend/` — Express API
- `database/schema.sql` — MySQL schema and seed admin instructions

## Local setup
### 1. Database
Create a MySQL database and run `database/schema.sql`.

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `JWT_SECRET` in `.env`.

### 3. Create an admin user
Register a normal user through the app, then run this SQL (replace the email):
```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```
Log out and log in again.

### 4. Frontend
In another terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Set `VITE_API_URL=http://localhost:5000/api`.

## Deployment overview
1. Push the `frontend/` folder contents to a GitHub repository for Vercel, or configure Vercel Root Directory as `frontend`.
2. Deploy `backend/` to Render or Railway. Set its environment variables using `backend/.env.example`.
3. Create a managed MySQL database (for example, Railway or another MySQL provider), then run `database/schema.sql` against it.
4. In Vercel, set `VITE_API_URL` to `https://YOUR-BACKEND-DOMAIN/api`, then redeploy.
5. In backend environment variables, set `CLIENT_ORIGIN` to your Vercel URL.

## Important
- This is an MVP foundation, not a production-audited payment platform.
- No real payment gateway is connected.
- The price suggestion is transparent rule-based guidance, not a trained predictive AI model.
- Never commit `.env` files or real credentials to GitHub.
