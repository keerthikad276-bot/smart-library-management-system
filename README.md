# 📚 Smart Library Book Management System with Fine Engine (in ₹)

A modern, responsive, role-based college library management web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Supabase PostgreSQL**.

---

## 🌟 Key Features

### 👨‍🎓 Student Features
- **Account Registration & Authentication**: Student sign up & login powered by Supabase Auth with RLS.
- **Student Dashboard**: Stat metrics (Currently Borrowed, Due Soon, Overdue Count, Total Fine Dues in ₹), active loans breakdown, overdue warnings.
- **Book Catalog & Real-time Search**: Search books by title, author, ISBN, category, and shelf location. Filter by availability ("Available Now" toggle) with Grid & List views.
- **Book Location & Detail Modal**: Inspect physical shelf placement (e.g. `Shelf A-101`), total vs available copies, and book descriptions.
- **1-Click Borrowing**: Automatically decreases available copy count by 1 and sets a 14-day loan due date. Prevents duplicate active loans for the same volume by the same student.
- **Book Return**: Increment available copies by 1, record return date, and automatically calculate overdue fines if returned late.
- **My Borrowed Books**: Active loan tracking with live countdown badges (`Due in 5 days`, `Overdue by 2 days`).
- **Borrowing History**: Complete filterable log of past and present borrowings.
- **Student Fine Portal**: Itemized overdue fines breakdown in **Indian Rupee (₹)** showing daily rate (₹5/day), overdue days, total fine, waived amount, paid amount, net due, and status badges (`Pending`, `Paid`, `Partially Paid`, `Waived`).

### 🛡️ Admin / Librarian Features
- **Librarian Login & Control Dashboard**: High-level library analytics (Total Books, Total Copies, Available Copies, Active Loans, Returned, Overdue, Total Students, Financial Metrics in ₹).
- **Book Inventory Management (CRUD)**: Add new books, edit details, delete volumes, update shelf location, and adjust copy counts.
- **Borrowing Records Log**: Master table of all library transactions across all students.
- **Overdue Books Tracker**: Monitor late loans, calculate daily fines, trigger email reminders, and execute manual return overrides.
- **Student Records Directory**: Inspect registered student accounts, active loans, and borrowing history.
- **Fine Management Control Panel**: Financial metrics (Total Pending Fine ₹, Total Paid Fine ₹, Total Waived Fine ₹, Students with Pending Dues, Total Collected ₹).
- **Collect Fine Payment**: Record full or partial payments with payment methods (`UPI/Online`, `Cash`, `Card`, `Bank Transfer`) and reference receipts.
- **Waive Fines**: Grant partial or full waivers with mandatory justification remarks.
- **Global Fine Settings**: Configure daily fine rate in ₹ (e.g., ₹5.00/day), maximum fine cap in ₹ (e.g., ₹500.00), and grace period days.

---

## 🛠️ Tech Stack

- **Frontend**: React 18/19, TypeScript, Tailwind CSS, Lucide React Icons
- **Database & Backend**: Supabase PostgreSQL, Supabase Authentication, Row Level Security (RLS)
- **Deployment**: Prepared for Vercel / Netlify

---

## ⚡ Quick Start & Local Running

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/smart-library-system.git
cd smart-library-system
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory (or copy `.env.example`):
```env
VITE_SUPABASE_URL=https://your-supabase-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```
> **Note**: If Supabase environment variables are omitted, the app runs in **1-Click Demo Mode out-of-the-box** using reactive local storage persistence!

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🗄️ Supabase Database Configuration

1. Create a new project in [Supabase](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard.
3. Run the SQL schema script in [`supabase/schema.sql`](./supabase/schema.sql) to create tables (`profiles`, `books`, `borrow_records`, `fine_settings`, `fines`), triggers, and RLS policies.
4. Run the seed script in [`supabase/seed.sql`](./supabase/seed.sql) to insert initial books and demo records.

---

## 🚀 Deploying to Vercel

1. Push your code to a GitHub repository.
2. Log in to [Vercel](https://vercel.com) and click **"New Project"**.
3. Import your `smart-library-system` repository.
4. Add the Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Click **"Deploy"**.

---

## 📄 License
This project is open-source and available under the MIT License.
