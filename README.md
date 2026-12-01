# TravelMate — Plan Together. Travel Together.

TravelMate is a full-stack collaborative group trip management platform where friends can plan itineraries, vote on destinations/dates/stays, invite members with role-based permissions, and split expenses with minimum-transaction settlement calculations.

## Tech Stack

- **Frontend:** React.js, Vite, JavaScript, Tailwind CSS, React Router DOM, Lucide React, Framer Motion, Recharts
- **Backend:** Node.js, Express.js, Zod validation, Helmet, CORS, Rate Limiting
- **Database & Auth & Storage:** Supabase PostgreSQL (with Row Level Security), Supabase Authentication (Email + Google OAuth), Supabase Storage (`avatars`, `trip-covers`)
- **Deployment:** Frontend on Vercel, Backend on Render, Database on Supabase

---

## Project Structure

```
TravelMate/
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vercel.json
│   └── .env.example
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── tests/
│   ├── utils/
│   ├── server.js
│   └── .env.example
├── database/
│   ├── migrations/
│   │   ├── 001_schema.sql
│   │   ├── 002_rls.sql
│   │   └── 003_storage.sql
│   └── seed.sql
└── README.md
```

---

## Local Setup

### 1. Supabase Setup
1. Create a new project in [Supabase](https://supabase.com).
2. In the **SQL Editor**, run the migration scripts in order:
   - `database/migrations/001_schema.sql`
   - `database/migrations/002_rls.sql`
   - `database/migrations/003_storage.sql`
3. (Optional) Enable **Google OAuth** under **Authentication → Providers → Google**, and set Site URL to `http://localhost:5173`.
4. (Optional) After creating demo users in Authentication, run `database/seed.sql` (update the UUIDs at the top of the file).

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, CLIENT_URL
npm install
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

---

## Testing & Verification

- **Backend unit & API tests:**
  ```bash
  cd backend
  npm test
  ```
- **Frontend production build:**
  ```bash
  cd frontend
  npm run build
  ```

---

## Deployment

### Frontend (Vercel)
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (pointing to your Render URL + `/api`)
- SPA routing fallback is configured in `frontend/vercel.json`.

### Backend (Render)
- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Environment Variables: `PORT=5000`, `NODE_ENV=production`, `CLIENT_URL` (your Vercel URL), `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
