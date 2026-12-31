# College Library Management Platform — Deployment & Handover Guide

This project upgrades your existing Smart Library Management System into a secure, production-ready College Library Management Platform using **React + TypeScript + Supabase (PostgreSQL, Auth OTP, Realtime, Storage, Edge Functions) + ExcelJS + Vercel**.

> **Security Rule:** Never put `SUPABASE_SERVICE_ROLE_KEY`, database passwords, or initial admin passwords in frontend `.env` files, GitHub commits, or chat.

---

## 1. Supabase Database Migration (Preserves Existing Data)

1. Open your Supabase Dashboard → **SQL Editor**.
2. Run [`supabase/migrations/001_college_library_upgrade.sql`](./supabase/migrations/001_college_library_upgrade.sql).
   - Safe & idempotent (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`, `ON CONFLICT`).
   - Preserves existing `books`, `profiles`, `borrow_records`, `fine_settings`, and `fines`.
   - Backfills individual physical copy rows (`book_copies`) for existing books.
   - Adds `UNIQUE (borrow_record_id)` on `fines` to prevent duplicate fine records.
   - Enables strict **Row Level Security (RLS)** on every table and creates the `book-covers` Storage bucket.
   - Enables **Supabase Realtime** on `books`, `book_copies`, `borrow_requests`, `borrow_records`, `fines`, `conversations`, and `messages`.
3. *(Optional sample data)* Run [`supabase/seed.sql`](./supabase/seed.sql) to insert sample books, copies, and sample `student_roster` entries (`24CSE001`–`24MECH021`). Replace or extend with real college data anytime via **Admin → Excel Tools**.

---

## 2. Deploy the Student Eligibility Edge Function

Student OTP login validates **College Roll Number + College Email ID** server-side against `student_roster` so student emails are never publicly exposed.

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy verify-student-eligibility --no-verify-jwt
```

Supabase automatically injects `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into the Edge Function runtime.

---

## 3. Configure Supabase Authentication (Real OTP + Recovery)

In **Supabase Dashboard → Authentication**:

1. **Providers → Email**:
   - Enable **Email** provider.
   - Set **OTP Expiration** (e.g., `600` seconds = 10 minutes).
   - Set **Email OTP Length** to `6`.
2. **Email Templates → Magic Link**:
   - Update the template body to display the 6-digit code (`{{ .Token }}`) clearly, for example:
     ```html
     <h2>Your SmartLib Verification Code</h2>
     <p>Enter this one-time code to sign in to the College Library Portal:</p>
     <h1 style="letter-spacing: 6px;">{{ .Token }}</h1>
     <p>This code expires in 10 minutes. If you did not request it, ignore this email.</p>
     ```
3. **SMTP Settings (Production):**
   - Connect your college/custom SMTP provider (Resend, Brevo, SendGrid, Google Workspace SMTP, etc.) under **Authentication → SMTP Settings** so real OTP emails deliver reliably beyond Supabase's default 2–4 emails/hour sandbox limit.
4. **Rate Limits:**
   - Keep **Email send rate limit** and **OTP verification rate limit** enabled.
5. **URL Configuration:**
   - **Site URL:** `https://your-production-domain.vercel.app`
   - **Redirect URLs:**
     - `http://localhost:5173/reset-password`
     - `https://your-production-domain.vercel.app/reset-password`

---

## 4. Create the Initial Admin / Librarian Account (Handover Ready)

1. In **Supabase Dashboard → Authentication → Users → Add User**:
   - Create the librarian account with their email and a strong temporary password (e.g., auto-confirmed).
2. In **SQL Editor**, promote that user to admin:
   ```sql
   UPDATE public.profiles
   SET role = 'admin',
       is_verified = true,
       full_name = 'Head Librarian'
   WHERE LOWER(email) = LOWER('librarian@college.edu');
   ```
3. Sign in at **`/admin/login`** (kept separate from the Student Login screen at `/`).
4. When handing over the application to the college librarian:
   - Have them go to **Admin → Settings → Change Administrator Password**.
   - Enter the current (initial) password, a strong new password, and confirm.
   - The previous password immediately stops working, and other active sessions are revoked.

---

## 5. Deploy to Vercel

1. Push the upgraded branch to GitHub:
   ```bash
   git push -u origin upgrade/college-library-platform
   ```
   Merge into `main` once ready (or deploy directly from the branch).
2. In [Vercel](https://vercel.com), import `KAVIYARASAN-47/smart-library-management-system`.
3. Add **only these two public Environment Variables**:
   - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
4. Deploy! [`vercel.json`](./vercel.json) already handles SPA routing for `/`, `/admin/login`, `/reset-password`, `/student/*`, and `/admin/*`.

---

## 6. Local Verification Commands

```bash
npm install
npm run lint
npm run build
```

For local live testing, copy `.env.example` to `.env`, populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then run `npm run dev`.

---

## 7. Live Production Verification Checklist

- [ ] **Student OTP Auth:** Try an unregistered Roll No + Email → blocked. Try a valid `student_roster` pair → receives real email OTP → verify code → opens `/student/dashboard`. Resend cooldown & expiry timer work.
- [ ] **Unauthorized Access:** Open `/admin/dashboard` while logged out or signed in as a student → redirected. Open `/student/dashboard` while logged out → redirected to `/`.
- [ ] **Separate Admin Login:** `/` shows NO Admin Login link. `/admin/login` rejects student credentials.
- [ ] **Password Change & Recovery:** Admin changes password in `/admin/settings` → old password fails, new password works. Forgot password link redirects to `/reset-password`.
- [ ] **Book Covers & Copy Tracking:** Admin uploads a cover photo (stored in `book-covers` bucket), adds edition/rack/copies, edits individual copy accession numbers & conditions.
- [ ] **Request → Issue → Return Workflow:** Student requests book online → Admin approves & assigns copy → Student sees due date → Admin records return → copy becomes available.
- [ ] **Automatic ₹5/day Fines:** Overdue loan calculates fine automatically (`₹5 × overdue days`, capped at `max_fine_amount`). Re-running `sync_overdue_fines()` creates zero duplicates.
- [ ] **Real-Time Messaging & Presence:** Open student session & admin session in two browsers → send messages both ways → instant updates, timestamps, unread badge clears on read, online/offline dot updates live.
- [ ] **Excel Import/Export:** Download Student & Book templates, fill rows, upload `.xlsx`, verify validation preview, import valid rows into Supabase, and export Inventory / Borrowing / Fine reports.
