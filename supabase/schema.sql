-- ========================================================
-- SMART LIBRARY BOOK MANAGEMENT SYSTEM WITH FINE MANAGEMENT
-- Database Schema & Security Policies for Supabase (PostgreSQL)
-- ========================================================

-- 1. PROFILES TABLE (Linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. BOOKS TABLE
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  isbn TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  publisher TEXT,
  publication_year INTEGER,
  total_copies INTEGER NOT NULL DEFAULT 1 CHECK (total_copies >= 0),
  available_copies INTEGER NOT NULL DEFAULT 1 CHECK (available_copies >= 0 AND available_copies <= total_copies),
  cover_url TEXT,
  location TEXT DEFAULT 'General Shelf - Floor 1',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. BORROW_RECORDS TABLE
CREATE TABLE IF NOT EXISTS public.borrow_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  borrow_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  return_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned', 'overdue')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. FINE SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.fine_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fine_per_day NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  max_fine_amount NUMERIC(10, 2) NOT NULL DEFAULT 500.00,
  grace_period_days INTEGER NOT NULL DEFAULT 0,
  currency_symbol TEXT NOT NULL DEFAULT '₹',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Initialize Default Fine Settings if empty
INSERT INTO public.fine_settings (fine_per_day, max_fine_amount, grace_period_days, currency_symbol)
SELECT 5.00, 500.00, 0, '₹'
WHERE NOT EXISTS (SELECT 1 FROM public.fine_settings);

-- 5. FINES TABLE
CREATE TABLE IF NOT EXISTS public.fines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  borrow_record_id UUID NOT NULL REFERENCES public.borrow_records(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  overdue_days INTEGER NOT NULL DEFAULT 0,
  fine_per_day NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  total_fine NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  waived_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  final_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  paid_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  fine_status TEXT NOT NULL DEFAULT 'Pending' CHECK (fine_status IN ('Pending', 'Paid', 'Partially Paid', 'Waived')),
  payment_date TIMESTAMPTZ,
  payment_method TEXT CHECK (payment_method IN ('Cash', 'UPI/Online', 'Card', 'Bank Transfer')),
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fine_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile on register" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile or admins can update any" ON public.profiles
  FOR UPDATE USING (
    auth.uid() = id OR 
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Books Policies
CREATE POLICY "Books are viewable by everyone" ON public.books
  FOR SELECT USING (true);

CREATE POLICY "Only admins can insert books" ON public.books
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Only admins can update books" ON public.books
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Only admins can delete books" ON public.books
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Borrow Records Policies
CREATE POLICY "Students view own borrow records, admins view all" ON public.borrow_records
  FOR SELECT USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Students can borrow books for themselves" ON public.borrow_records
  FOR INSERT WITH CHECK (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Students and admins can update borrow records" ON public.borrow_records
  FOR UPDATE USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Fine Settings Policies
CREATE POLICY "Everyone can read fine settings" ON public.fine_settings
  FOR SELECT USING (true);

CREATE POLICY "Only admins can update fine settings" ON public.fine_settings
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Fines Policies
CREATE POLICY "Students view own fines, admins view all" ON public.fines
  FOR SELECT USING (
    student_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can insert or manage fines" ON public.fines
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ========================================================
-- HELPER STORED PROCEDURES / TRIGGERS
-- ========================================================

-- Trigger to automatically sync auth.users with public.profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Student User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger execution
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
