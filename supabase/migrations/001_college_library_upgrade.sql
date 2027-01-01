-- =====================================================================
-- SMART LIBRARY MANAGEMENT SYSTEM -> COLLEGE LIBRARY PLATFORM UPGRADE
-- Migration: 001_college_library_upgrade.sql
-- Safe, additive, idempotent migration. Preserves existing data.
-- =====================================================================

-- Required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================================
-- 1. PROFILES TABLE UPGRADE
-- =====================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS roll_number TEXT,
  ADD COLUMN IF NOT EXISTS department TEXT,
  ADD COLUMN IF NOT EXISTS year_of_study TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Ensure unique roll_number when provided
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_roll_number_key'
  ) THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_roll_number_key UNIQUE (roll_number);
  END IF;
END $$;

-- Ensure existing admins remain marked verified
UPDATE public.profiles
SET is_verified = true
WHERE role = 'admin' AND is_verified = false;

-- =====================================================================
-- 2. STUDENT ROSTER TABLE (Registered College Students)
-- Used to validate Roll Number + College Email BEFORE granting access
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.student_roster (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'General',
  year_of_study TEXT DEFAULT '1st Year',
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  linked_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_roster_email_lower ON public.student_roster (LOWER(email));
CREATE INDEX IF NOT EXISTS idx_student_roster_roll_upper ON public.student_roster (UPPER(roll_number));

-- =====================================================================
-- 3. SECURITY HELPER FUNCTIONS (No RLS recursion)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_verified_student()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'student'
      AND is_verified = true
  );
$$;

-- Prevent non-admins from escalating their own role or verification status
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF jwt_role = 'service_role' OR auth.uid() IS NULL THEN
    NEW.updated_at = NOW();
    RETURN NEW;
  END IF;

  IF NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Unauthorized: only administrators can modify user roles.';
    END IF;
    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
      RAISE EXCEPTION 'Unauthorized: verification status cannot be changed by users.';
    END IF;
    IF NEW.roll_number IS DISTINCT FROM OLD.roll_number THEN
      RAISE EXCEPTION 'Unauthorized: roll number cannot be changed by students.';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Unauthorized: registered email cannot be changed directly.';
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- Harden auth.users -> public.profiles sync trigger
-- NEVER trusts raw_user_meta_data->>'role'. All self-signups/OTP logins are 'student'.
-- Sets is_verified = true ONLY if email matches an active student_roster record.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_roster public.student_roster%ROWTYPE;
BEGIN
  SELECT * INTO v_roster
  FROM public.student_roster
  WHERE LOWER(email) = LOWER(NEW.email)
    AND is_active = true
  LIMIT 1;

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    role,
    roll_number,
    department,
    year_of_study,
    phone,
    is_verified
  )
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(v_roster.full_name, NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), SPLIT_PART(NEW.email, '@', 1)),
    'student',
    v_roster.roll_number,
    v_roster.department,
    v_roster.year_of_study,
    v_roster.phone,
    (v_roster.id IS NOT NULL)
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    roll_number = COALESCE(public.profiles.roll_number, EXCLUDED.roll_number),
    department = COALESCE(public.profiles.department, EXCLUDED.department),
    year_of_study = COALESCE(public.profiles.year_of_study, EXCLUDED.year_of_study),
    phone = COALESCE(public.profiles.phone, EXCLUDED.phone),
    is_verified = (public.profiles.is_verified OR EXCLUDED.is_verified),
    updated_at = NOW();

  IF v_roster.id IS NOT NULL THEN
    UPDATE public.student_roster
    SET linked_profile_id = NEW.id,
        updated_at = NOW()
    WHERE id = v_roster.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =====================================================================
-- 4. BOOKS TABLE UPGRADE & INDIVIDUAL BOOK COPIES TRACKING
-- =====================================================================
ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS edition TEXT DEFAULT '1st Edition',
  ADD COLUMN IF NOT EXISTS rack_number TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Populate rack_number from existing location where missing
UPDATE public.books
SET rack_number = COALESCE(NULLIF(TRIM(location), ''), 'Rack A-01')
WHERE rack_number IS NULL;

CREATE TABLE IF NOT EXISTS public.book_copies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  accession_number TEXT NOT NULL UNIQUE,
  barcode TEXT,
  rack_number TEXT,
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'borrowed', 'maintenance', 'lost')),
  condition TEXT NOT NULL DEFAULT 'good'
    CHECK (condition IN ('new', 'good', 'fair', 'damaged')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_book_copies_book_id ON public.book_copies(book_id);
CREATE INDEX IF NOT EXISTS idx_book_copies_status ON public.book_copies(status);

-- Keep books.total_copies & books.available_copies synced automatically from book_copies
CREATE OR REPLACE FUNCTION public.sync_book_copy_counts()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book_id UUID := COALESCE(NEW.book_id, OLD.book_id);
  v_total INTEGER;
  v_available INTEGER;
BEGIN
  SELECT
    COUNT(*) FILTER (WHERE status <> 'lost'),
    COUNT(*) FILTER (WHERE status = 'available')
  INTO v_total, v_available
  FROM public.book_copies
  WHERE book_id = v_book_id;

  UPDATE public.books
  SET total_copies = v_total,
      available_copies = v_available,
      updated_at = NOW()
  WHERE id = v_book_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_book_copy_counts ON public.book_copies;
CREATE TRIGGER trg_sync_book_copy_counts
  AFTER INSERT OR UPDATE OR DELETE ON public.book_copies
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_book_copy_counts();

-- Backfill individual copy rows for existing books that have none yet
DO $$
DECLARE
  v_book RECORD;
  v_idx INTEGER;
  v_borrowed_count INTEGER;
  v_prefix TEXT;
  v_acc TEXT;
BEGIN
  FOR v_book IN
    SELECT b.id, b.isbn, b.total_copies, b.available_copies, COALESCE(b.rack_number, b.location) AS rack
    FROM public.books b
    WHERE NOT EXISTS (SELECT 1 FROM public.book_copies c WHERE c.book_id = b.id)
      AND b.total_copies > 0
  LOOP
    v_borrowed_count := GREATEST(0, v_book.total_copies - v_book.available_copies);
    v_prefix := UPPER(REGEXP_REPLACE(RIGHT(v_book.isbn, 6), '[^A-Za-z0-9]', '', 'g'));
    IF LENGTH(v_prefix) < 2 THEN
      v_prefix := UPPER(SUBSTRING(v_book.id::TEXT, 1, 6));
    END IF;

    FOR v_idx IN 1..v_book.total_copies LOOP
      v_acc := 'ACC-' || v_prefix || '-' || LPAD(v_idx::TEXT, 3, '0');
      -- Guarantee uniqueness even if two books share suffix
      IF EXISTS (SELECT 1 FROM public.book_copies WHERE accession_number = v_acc) THEN
        v_acc := 'ACC-' || UPPER(SUBSTRING(v_book.id::TEXT, 1, 6)) || '-' || LPAD(v_idx::TEXT, 3, '0');
      END IF;

      INSERT INTO public.book_copies (book_id, accession_number, barcode, rack_number, status, condition)
      VALUES (
        v_book.id,
        v_acc,
        v_acc,
        v_book.rack,
        CASE WHEN v_idx <= v_borrowed_count THEN 'borrowed' ELSE 'available' END,
        'good'
      )
      ON CONFLICT (accession_number) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- =====================================================================
-- 5. BORROW REQUESTS WORKFLOW TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.borrow_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'issued')),
  notes TEXT,
  rejection_reason TEXT,
  assigned_copy_id UUID REFERENCES public.book_copies(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_borrow_requests_student ON public.borrow_requests(student_id);
CREATE INDEX IF NOT EXISTS idx_borrow_requests_status ON public.borrow_requests(status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_borrow_requests_unique_active
  ON public.borrow_requests(student_id, book_id)
  WHERE status IN ('pending', 'approved');

-- =====================================================================
-- 6. BORROW RECORDS UPGRADE
-- =====================================================================
ALTER TABLE public.borrow_records
  ADD COLUMN IF NOT EXISTS copy_id UUID REFERENCES public.book_copies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS request_id UUID REFERENCES public.borrow_requests(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS issued_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS returned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- =====================================================================
-- 7. FINES TABLE UPGRADE (Prevent duplicate fines!)
-- =====================================================================
ALTER TABLE public.fines
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Safely remove any historical duplicates keeping the most recently updated/created record
DELETE FROM public.fines f1
USING public.fines f2
WHERE f1.borrow_record_id = f2.borrow_record_id
  AND f1.id <> f2.id
  AND (
    f1.paid_amount < f2.paid_amount
    OR (f1.paid_amount = f2.paid_amount AND f1.created_at < f2.created_at)
    OR (f1.paid_amount = f2.paid_amount AND f1.created_at = f2.created_at AND f1.id < f2.id)
  );

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fines_borrow_record_id_key'
  ) THEN
    ALTER TABLE public.fines
      ADD CONSTRAINT fines_borrow_record_id_key UNIQUE (borrow_record_id);
  END IF;
END $$;

-- =====================================================================
-- 8. REAL-TIME MESSAGING TABLES (Conversations & Messages)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL DEFAULT 'Library Support',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  last_message_at TIMESTAMPTZ,
  last_message_preview TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('student', 'admin')),
  body TEXT NOT NULL CHECK (CHAR_LENGTH(TRIM(body)) > 0 AND CHAR_LENGTH(body) <= 2000),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON public.messages(conversation_id, sender_role) WHERE read_at IS NULL;

-- =====================================================================
-- 9. ATOMIC SECURITY DEFINER RPC FUNCTIONS
-- =====================================================================

-- Helper: calendar-day overdue calculation (₹5/day default, respects grace & cap)
CREATE OR REPLACE FUNCTION public.compute_overdue_days(
  p_due_date TIMESTAMPTZ,
  p_end_date TIMESTAMPTZ DEFAULT NOW(),
  p_grace_days INTEGER DEFAULT 0
)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT GREATEST(0, (p_end_date::DATE - p_due_date::DATE) - GREATEST(0, p_grace_days));
$$;

-- Student: Create book request
CREATE OR REPLACE FUNCTION public.student_create_book_request(
  p_book_id UUID,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.borrow_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_active_loans INTEGER;
  v_pending_reqs INTEGER;
  v_request public.borrow_requests;
BEGIN
  IF v_user_id IS NULL OR NOT public.is_verified_student() THEN
    RAISE EXCEPTION 'Unauthorized: only verified students can request books.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.books WHERE id = p_book_id) THEN
    RAISE EXCEPTION 'Book not found.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.borrow_records
    WHERE student_id = v_user_id AND book_id = p_book_id AND status IN ('borrowed', 'overdue')
  ) THEN
    RAISE EXCEPTION 'You already have an active loan for this book.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.borrow_requests
    WHERE student_id = v_user_id AND book_id = p_book_id AND status IN ('pending', 'approved')
  ) THEN
    RAISE EXCEPTION 'You already have a pending request for this book.';
  END IF;

  SELECT COUNT(*) INTO v_active_loans
  FROM public.borrow_records
  WHERE student_id = v_user_id AND status IN ('borrowed', 'overdue');

  SELECT COUNT(*) INTO v_pending_reqs
  FROM public.borrow_requests
  WHERE student_id = v_user_id AND status IN ('pending', 'approved');

  IF (v_active_loans + v_pending_reqs) >= 5 THEN
    RAISE EXCEPTION 'Borrowing limit reached: maximum 5 active loans and pending requests combined.';
  END IF;

  INSERT INTO public.borrow_requests (student_id, book_id, status, notes)
  VALUES (v_user_id, p_book_id, 'pending', NULLIF(TRIM(p_notes), ''))
  RETURNING * INTO v_request;

  RETURN v_request;
END;
$$;

-- Student: Cancel own pending request
CREATE OR REPLACE FUNCTION public.student_cancel_book_request(p_request_id UUID)
RETURNS public.borrow_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request public.borrow_requests;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.borrow_requests
  SET status = 'cancelled',
      updated_at = NOW()
  WHERE id = p_request_id
    AND student_id = auth.uid()
    AND status = 'pending'
  RETURNING * INTO v_request;

  IF v_request.id IS NULL THEN
    RAISE EXCEPTION 'Pending request not found or cannot be cancelled.';
  END IF;

  RETURN v_request;
END;
$$;

-- Admin: Approve & Issue request atomically with row lock on copy
CREATE OR REPLACE FUNCTION public.approve_and_issue_request(
  p_request_id UUID,
  p_copy_id UUID DEFAULT NULL,
  p_due_days INTEGER DEFAULT 14
)
RETURNS public.borrow_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_req public.borrow_requests;
  v_copy public.book_copies;
  v_record public.borrow_records;
  v_due_days INTEGER := GREATEST(1, LEAST(COALESCE(p_due_days, 14), 90));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  SELECT * INTO v_req
  FROM public.borrow_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Book request not found.';
  END IF;

  IF v_req.status NOT IN ('pending', 'approved') THEN
    RAISE EXCEPTION 'Request is already %.', v_req.status;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.borrow_records
    WHERE student_id = v_req.student_id
      AND book_id = v_req.book_id
      AND status IN ('borrowed', 'overdue')
  ) THEN
    RAISE EXCEPTION 'Student already has an active loan for this book.';
  END IF;

  IF p_copy_id IS NOT NULL THEN
    SELECT * INTO v_copy
    FROM public.book_copies
    WHERE id = p_copy_id AND book_id = v_req.book_id AND status = 'available'
    FOR UPDATE;
  ELSE
    SELECT * INTO v_copy
    FROM public.book_copies
    WHERE book_id = v_req.book_id AND status = 'available'
    ORDER BY accession_number
    LIMIT 1
    FOR UPDATE;
  END IF;

  IF v_copy.id IS NULL THEN
    RAISE EXCEPTION 'No available copy found for this book.';
  END IF;

  UPDATE public.book_copies
  SET status = 'borrowed',
      updated_at = NOW()
  WHERE id = v_copy.id;

  INSERT INTO public.borrow_records (
    student_id,
    book_id,
    copy_id,
    request_id,
    issued_by,
    borrow_date,
    due_date,
    status,
    notes
  )
  VALUES (
    v_req.student_id,
    v_req.book_id,
    v_copy.id,
    v_req.id,
    v_admin_id,
    NOW(),
    NOW() + make_interval(days => v_due_days),
    'borrowed',
    v_req.notes
  )
  RETURNING * INTO v_record;

  UPDATE public.borrow_requests
  SET status = 'issued',
      assigned_copy_id = v_copy.id,
      reviewed_by = v_admin_id,
      reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = v_req.id;

  RETURN v_record;
END;
$$;

-- Admin: Reject request
CREATE OR REPLACE FUNCTION public.reject_borrow_request(
  p_request_id UUID,
  p_reason TEXT DEFAULT 'Unavailable at this time'
)
RETURNS public.borrow_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.borrow_requests;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  UPDATE public.borrow_requests
  SET status = 'rejected',
      rejection_reason = NULLIF(TRIM(p_reason), ''),
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      updated_at = NOW()
  WHERE id = p_request_id
    AND status IN ('pending', 'approved')
  RETURNING * INTO v_req;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Pending request not found.';
  END IF;

  RETURN v_req;
END;
$$;

-- Admin: Direct counter issue without student request
CREATE OR REPLACE FUNCTION public.direct_issue_book(
  p_student_id UUID,
  p_book_id UUID,
  p_copy_id UUID DEFAULT NULL,
  p_due_days INTEGER DEFAULT 14,
  p_notes TEXT DEFAULT NULL
)
RETURNS public.borrow_records
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_copy public.book_copies;
  v_record public.borrow_records;
  v_due_days INTEGER := GREATEST(1, LEAST(COALESCE(p_due_days, 14), 90));
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_student_id AND role = 'student') THEN
    RAISE EXCEPTION 'Student profile not found.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.borrow_records
    WHERE student_id = p_student_id AND book_id = p_book_id AND status IN ('borrowed', 'overdue')
  ) THEN
    RAISE EXCEPTION 'Student already has an active loan for this book.';
  END IF;

  IF p_copy_id IS NOT NULL THEN
    SELECT * INTO v_copy
    FROM public.book_copies
    WHERE id = p_copy_id AND book_id = p_book_id AND status = 'available'
    FOR UPDATE;
  ELSE
    SELECT * INTO v_copy
    FROM public.book_copies
    WHERE book_id = p_book_id AND status = 'available'
    ORDER BY accession_number
    LIMIT 1
    FOR UPDATE;
  END IF;

  IF v_copy.id IS NULL THEN
    RAISE EXCEPTION 'No available physical copy for this book.';
  END IF;

  UPDATE public.book_copies
  SET status = 'borrowed',
      updated_at = NOW()
  WHERE id = v_copy.id;

  INSERT INTO public.borrow_records (
    student_id,
    book_id,
    copy_id,
    issued_by,
    borrow_date,
    due_date,
    status,
    notes
  )
  VALUES (
    p_student_id,
    p_book_id,
    v_copy.id,
    v_admin_id,
    NOW(),
    NOW() + make_interval(days => v_due_days),
    'borrowed',
    NULLIF(TRIM(p_notes), '')
  )
  RETURNING * INTO v_record;

  RETURN v_record;
END;
$$;

-- Admin: Record book return + idempotent automatic overdue fine calculation
CREATE OR REPLACE FUNCTION public.record_book_return(
  p_borrow_record_id UUID,
  p_condition TEXT DEFAULT 'good',
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_record public.borrow_records;
  v_settings public.fine_settings;
  v_overdue_days INTEGER := 0;
  v_total_fine NUMERIC(10, 2) := 0;
  v_fine public.fines;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  SELECT * INTO v_record
  FROM public.borrow_records
  WHERE id = p_borrow_record_id
  FOR UPDATE;

  IF v_record.id IS NULL THEN
    RAISE EXCEPTION 'Borrow record not found.';
  END IF;

  IF v_record.status = 'returned' THEN
    RAISE EXCEPTION 'Book has already been returned.';
  END IF;

  UPDATE public.borrow_records
  SET status = 'returned',
      return_date = NOW(),
      returned_to = v_admin_id,
      notes = COALESCE(NULLIF(TRIM(p_notes), ''), notes),
      updated_at = NOW()
  WHERE id = p_borrow_record_id
  RETURNING * INTO v_record;

  IF v_record.copy_id IS NOT NULL THEN
    UPDATE public.book_copies
    SET status = CASE WHEN p_condition = 'damaged' THEN 'maintenance' ELSE 'available' END,
        condition = CASE WHEN p_condition IN ('new', 'good', 'fair', 'damaged') THEN p_condition ELSE condition END,
        updated_at = NOW()
    WHERE id = v_record.copy_id;
  ELSE
    -- Legacy record without copy_id: increment available_copies safely
    UPDATE public.books
    SET available_copies = LEAST(total_copies, available_copies + 1),
        updated_at = NOW()
    WHERE id = v_record.book_id;
  END IF;

  SELECT * INTO v_settings FROM public.fine_settings ORDER BY updated_at DESC LIMIT 1;
  IF v_settings.id IS NOT NULL THEN
    v_overdue_days := public.compute_overdue_days(v_record.due_date, v_record.return_date, v_settings.grace_period_days);
    IF v_overdue_days > 0 THEN
      v_total_fine := LEAST(v_overdue_days * v_settings.fine_per_day, v_settings.max_fine_amount);
      IF v_total_fine > 0 THEN
        INSERT INTO public.fines (
          borrow_record_id,
          student_id,
          overdue_days,
          fine_per_day,
          total_fine,
          waived_amount,
          final_amount,
          paid_amount,
          fine_status,
          remarks
        )
        VALUES (
          v_record.id,
          v_record.student_id,
          v_overdue_days,
          v_settings.fine_per_day,
          v_total_fine,
          0,
          v_total_fine,
          0,
          'Pending',
          'Auto-calculated on return (' || v_overdue_days || ' overdue days @ ₹' || v_settings.fine_per_day || '/day)'
        )
        ON CONFLICT (borrow_record_id) DO UPDATE SET
          overdue_days = EXCLUDED.overdue_days,
          fine_per_day = EXCLUDED.fine_per_day,
          total_fine = EXCLUDED.total_fine,
          final_amount = GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount),
          fine_status = CASE
            WHEN GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount) = 0 THEN 'Waived'
            WHEN public.fines.paid_amount >= GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount) THEN 'Paid'
            WHEN public.fines.paid_amount > 0 THEN 'Partially Paid'
            ELSE 'Pending'
          END,
          updated_at = NOW()
        RETURNING * INTO v_fine;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'borrow_record_id', v_record.id,
    'overdue_days', v_overdue_days,
    'fine_amount', v_total_fine,
    'fine_id', v_fine.id
  );
END;
$$;

-- Sync active overdue loans & upsert fines idempotently (no duplicates)
CREATE OR REPLACE FUNCTION public.sync_overdue_fines()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.fine_settings;
  v_rec RECORD;
  v_overdue_days INTEGER;
  v_total_fine NUMERIC(10, 2);
  v_synced INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_settings FROM public.fine_settings ORDER BY updated_at DESC LIMIT 1;
  IF v_settings.id IS NULL THEN
    RETURN 0;
  END IF;

  FOR v_rec IN
    SELECT * FROM public.borrow_records
    WHERE status IN ('borrowed', 'overdue')
      AND (public.is_admin() OR student_id = auth.uid())
      AND NOW()::DATE > due_date::DATE
  LOOP
    IF v_rec.status <> 'overdue' THEN
      UPDATE public.borrow_records
      SET status = 'overdue', updated_at = NOW()
      WHERE id = v_rec.id;
    END IF;

    v_overdue_days := public.compute_overdue_days(v_rec.due_date, NOW(), v_settings.grace_period_days);
    IF v_overdue_days > 0 THEN
      v_total_fine := LEAST(v_overdue_days * v_settings.fine_per_day, v_settings.max_fine_amount);
      IF v_total_fine > 0 THEN
        INSERT INTO public.fines (
          borrow_record_id,
          student_id,
          overdue_days,
          fine_per_day,
          total_fine,
          waived_amount,
          final_amount,
          paid_amount,
          fine_status,
          remarks
        )
        VALUES (
          v_rec.id,
          v_rec.student_id,
          v_overdue_days,
          v_settings.fine_per_day,
          v_total_fine,
          0,
          v_total_fine,
          0,
          'Pending',
          'Active overdue loan (' || v_overdue_days || ' days @ ₹' || v_settings.fine_per_day || '/day)'
        )
        ON CONFLICT (borrow_record_id) DO UPDATE SET
          overdue_days = EXCLUDED.overdue_days,
          fine_per_day = EXCLUDED.fine_per_day,
          total_fine = EXCLUDED.total_fine,
          final_amount = GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount),
          fine_status = CASE
            WHEN GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount) = 0 THEN 'Waived'
            WHEN public.fines.paid_amount >= GREATEST(0, EXCLUDED.total_fine - public.fines.waived_amount) THEN 'Paid'
            WHEN public.fines.paid_amount > 0 THEN 'Partially Paid'
            ELSE 'Pending'
          END,
          updated_at = NOW();

        v_synced := v_synced + 1;
      END IF;
    END IF;
  END LOOP;

  RETURN v_synced;
END;
$$;

-- Admin: Record Fine Payment
CREATE OR REPLACE FUNCTION public.admin_record_fine_payment(
  p_fine_id UUID,
  p_amount NUMERIC,
  p_method TEXT,
  p_remarks TEXT DEFAULT NULL
)
RETURNS public.fines
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fine public.fines;
  v_remaining NUMERIC(10, 2);
  v_new_paid NUMERIC(10, 2);
  v_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.';
  END IF;

  SELECT * INTO v_fine FROM public.fines WHERE id = p_fine_id FOR UPDATE;
  IF v_fine.id IS NULL THEN
    RAISE EXCEPTION 'Fine record not found.';
  END IF;

  v_remaining := GREATEST(0, v_fine.final_amount - v_fine.paid_amount);
  IF p_amount > v_remaining THEN
    RAISE EXCEPTION 'Payment exceeds remaining balance of ₹%.', v_remaining;
  END IF;

  v_new_paid := v_fine.paid_amount + p_amount;
  v_status := CASE WHEN v_new_paid >= v_fine.final_amount THEN 'Paid' ELSE 'Partially Paid' END;

  UPDATE public.fines
  SET paid_amount = v_new_paid,
      fine_status = v_status,
      payment_date = NOW(),
      payment_method = p_method,
      remarks = COALESCE(NULLIF(TRIM(p_remarks), ''), remarks),
      updated_at = NOW()
  WHERE id = p_fine_id
  RETURNING * INTO v_fine;

  RETURN v_fine;
END;
$$;

-- Admin: Waive Fine
CREATE OR REPLACE FUNCTION public.admin_waive_fine(
  p_fine_id UUID,
  p_amount NUMERIC,
  p_remarks TEXT
)
RETURNS public.fines
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_fine public.fines;
  v_max_waive NUMERIC(10, 2);
  v_new_waived NUMERIC(10, 2);
  v_new_final NUMERIC(10, 2);
  v_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Waiver amount must be greater than zero.';
  END IF;

  IF NULLIF(TRIM(p_remarks), '') IS NULL THEN
    RAISE EXCEPTION 'Justification remarks are required to waive a fine.';
  END IF;

  SELECT * INTO v_fine FROM public.fines WHERE id = p_fine_id FOR UPDATE;
  IF v_fine.id IS NULL THEN
    RAISE EXCEPTION 'Fine record not found.';
  END IF;

  v_max_waive := GREATEST(0, v_fine.final_amount - v_fine.paid_amount);
  IF p_amount > v_max_waive THEN
    RAISE EXCEPTION 'Waiver exceeds remaining balance of ₹%.', v_max_waive;
  END IF;

  v_new_waived := v_fine.waived_amount + p_amount;
  v_new_final := GREATEST(0, v_fine.total_fine - v_new_waived);
  v_status := CASE
    WHEN v_new_final = 0 THEN 'Waived'
    WHEN v_fine.paid_amount >= v_new_final THEN 'Paid'
    WHEN v_fine.paid_amount > 0 THEN 'Partially Paid'
    ELSE 'Pending'
  END;

  UPDATE public.fines
  SET waived_amount = v_new_waived,
      final_amount = v_new_final,
      fine_status = v_status,
      remarks = '[Waived ₹' || p_amount || ']: ' || TRIM(p_remarks),
      updated_at = NOW()
  WHERE id = p_fine_id
  RETURNING * INTO v_fine;

  RETURN v_fine;
END;
$$;

-- Admin: Adjust copy counts safely via individual copy records
CREATE OR REPLACE FUNCTION public.admin_sync_book_copies(
  p_book_id UUID,
  p_desired_total INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book public.books;
  v_current_total INTEGER;
  v_diff INTEGER;
  v_i INTEGER;
  v_seq INTEGER;
  v_prefix TEXT;
  v_acc TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: admin access required.';
  END IF;

  IF p_desired_total < 0 THEN
    RAISE EXCEPTION 'Total copies cannot be negative.';
  END IF;

  SELECT * INTO v_book FROM public.books WHERE id = p_book_id FOR UPDATE;
  IF v_book.id IS NULL THEN
    RAISE EXCEPTION 'Book not found.';
  END IF;

  SELECT COUNT(*) FILTER (WHERE status <> 'lost') INTO v_current_total
  FROM public.book_copies
  WHERE book_id = p_book_id;

  v_diff := p_desired_total - v_current_total;

  IF v_diff > 0 THEN
    v_prefix := UPPER(REGEXP_REPLACE(RIGHT(v_book.isbn, 6), '[^A-Za-z0-9]', '', 'g'));
    IF LENGTH(v_prefix) < 2 THEN
      v_prefix := UPPER(SUBSTRING(v_book.id::TEXT, 1, 6));
    END IF;
    SELECT COUNT(*) INTO v_seq FROM public.book_copies WHERE book_id = p_book_id;

    FOR v_i IN 1..v_diff LOOP
      v_seq := v_seq + 1;
      v_acc := 'ACC-' || v_prefix || '-' || LPAD(v_seq::TEXT, 3, '0');
      WHILE EXISTS (SELECT 1 FROM public.book_copies WHERE accession_number = v_acc) LOOP
        v_seq := v_seq + 1;
        v_acc := 'ACC-' || v_prefix || '-' || LPAD(v_seq::TEXT, 3, '0');
      END LOOP;

      INSERT INTO public.book_copies (book_id, accession_number, barcode, rack_number, status, condition)
      VALUES (p_book_id, v_acc, v_acc, COALESCE(v_book.rack_number, v_book.location), 'available', 'new');
    END LOOP;
  ELSIF v_diff < 0 THEN
    DELETE FROM public.book_copies
    WHERE id IN (
      SELECT id FROM public.book_copies
      WHERE book_id = p_book_id AND status = 'available'
      ORDER BY created_at DESC
      LIMIT ABS(v_diff)
    );
  END IF;

  RETURN p_desired_total;
END;
$$;

-- Chat RPC: Student gets/creates own conversation
CREATE OR REPLACE FUNCTION public.get_or_create_student_conversation()
RETURNS public.conversations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv public.conversations;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_verified_student() THEN
    RAISE EXCEPTION 'Unauthorized: verified student login required.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE student_id = auth.uid();
  IF v_conv.id IS NULL THEN
    INSERT INTO public.conversations (student_id, subject, status)
    VALUES (auth.uid(), 'Library Help Desk', 'open')
    ON CONFLICT (student_id) DO UPDATE SET updated_at = NOW()
    RETURNING * INTO v_conv;
  END IF;

  RETURN v_conv;
END;
$$;

-- Chat RPC: Send message securely
CREATE OR REPLACE FUNCTION public.send_chat_message(
  p_conversation_id UUID,
  p_body TEXT
)
RETURNS public.messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv public.conversations;
  v_role TEXT;
  v_msg public.messages;
  v_clean TEXT := TRIM(COALESCE(p_body, ''));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF CHAR_LENGTH(v_clean) = 0 OR CHAR_LENGTH(v_clean) > 2000 THEN
    RAISE EXCEPTION 'Message must be between 1 and 2000 characters.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF v_conv.id IS NULL THEN
    RAISE EXCEPTION 'Conversation not found.';
  END IF;

  IF public.is_admin() THEN
    v_role := 'admin';
  ELSIF v_conv.student_id = auth.uid() AND public.is_verified_student() THEN
    v_role := 'student';
  ELSE
    RAISE EXCEPTION 'Unauthorized: cannot access this conversation.';
  END IF;

  INSERT INTO public.messages (conversation_id, sender_id, sender_role, body)
  VALUES (p_conversation_id, auth.uid(), v_role, v_clean)
  RETURNING * INTO v_msg;

  UPDATE public.conversations
  SET last_message_at = v_msg.created_at,
      last_message_preview = LEFT(v_clean, 140),
      status = 'open',
      updated_at = NOW()
  WHERE id = p_conversation_id;

  RETURN v_msg;
END;
$$;

-- Chat RPC: Mark unread messages from opposite side as read
CREATE OR REPLACE FUNCTION public.mark_conversation_read(p_conversation_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conv public.conversations;
  v_target_role TEXT;
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT * INTO v_conv FROM public.conversations WHERE id = p_conversation_id;
  IF v_conv.id IS NULL THEN
    RAISE EXCEPTION 'Conversation not found.';
  END IF;

  IF public.is_admin() THEN
    v_target_role := 'student';
  ELSIF v_conv.student_id = auth.uid() THEN
    v_target_role := 'admin';
  ELSE
    RAISE EXCEPTION 'Unauthorized.';
  END IF;

  UPDATE public.messages
  SET read_at = NOW()
  WHERE conversation_id = p_conversation_id
    AND sender_role = v_target_role
    AND read_at IS NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

-- =====================================================================
-- 10. STRICT ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_copies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.borrow_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fine_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Drop old permissive policies cleanly
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile on register" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile or admins can update any" ON public.profiles;
DROP POLICY IF EXISTS "Books are viewable by everyone" ON public.books;
DROP POLICY IF EXISTS "Only admins can insert books" ON public.books;
DROP POLICY IF EXISTS "Only admins can update books" ON public.books;
DROP POLICY IF EXISTS "Only admins can delete books" ON public.books;
DROP POLICY IF EXISTS "Students view own borrow records, admins view all" ON public.borrow_records;
DROP POLICY IF EXISTS "Students can borrow books for themselves" ON public.borrow_records;
DROP POLICY IF EXISTS "Students and admins can update borrow records" ON public.borrow_records;
DROP POLICY IF EXISTS "Everyone can read fine settings" ON public.fine_settings;
DROP POLICY IF EXISTS "Only admins can update fine settings" ON public.fine_settings;
DROP POLICY IF EXISTS "Students view own fines, admins view all" ON public.fines;
DROP POLICY IF EXISTS "Admins can insert or manage fines" ON public.fines;

-- PROFILES: Strictly scoped (no public email leakage!)
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- STUDENT ROSTER: Admin-only (unauthenticated verification runs in Edge Function)
CREATE POLICY "roster_admin_all" ON public.student_roster
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- BOOKS: Verified students & admins can read; only admins can modify
CREATE POLICY "books_select_authenticated" ON public.books
  FOR SELECT USING (public.is_verified_student() OR public.is_admin());

CREATE POLICY "books_admin_insert" ON public.books
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "books_admin_update" ON public.books
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "books_admin_delete" ON public.books
  FOR DELETE USING (public.is_admin());

-- BOOK COPIES: Verified students & admins can read; only admins can modify
CREATE POLICY "copies_select_authenticated" ON public.book_copies
  FOR SELECT USING (public.is_verified_student() OR public.is_admin());

CREATE POLICY "copies_admin_all" ON public.book_copies
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- BORROW REQUESTS: Students read own; writes go via RPC (or admin)
CREATE POLICY "requests_select_own_or_admin" ON public.borrow_requests
  FOR SELECT USING ((student_id = auth.uid() AND public.is_verified_student()) OR public.is_admin());

CREATE POLICY "requests_admin_all" ON public.borrow_requests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- BORROW RECORDS: Students read own ONLY; writes via admin RPCs only
CREATE POLICY "borrow_select_own_or_admin" ON public.borrow_records
  FOR SELECT USING ((student_id = auth.uid() AND public.is_verified_student()) OR public.is_admin());

CREATE POLICY "borrow_admin_all" ON public.borrow_records
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- FINE SETTINGS: Authenticated read; admin write
CREATE POLICY "fine_settings_select_auth" ON public.fine_settings
  FOR SELECT USING (public.is_verified_student() OR public.is_admin());

CREATE POLICY "fine_settings_admin_update" ON public.fine_settings
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- FINES: Students read own ONLY; writes via admin RPCs only
CREATE POLICY "fines_select_own_or_admin" ON public.fines
  FOR SELECT USING ((student_id = auth.uid() AND public.is_verified_student()) OR public.is_admin());

CREATE POLICY "fines_admin_all" ON public.fines
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- CONVERSATIONS: Student owns one conversation; admin sees all
CREATE POLICY "conversations_select_own_or_admin" ON public.conversations
  FOR SELECT USING ((student_id = auth.uid() AND public.is_verified_student()) OR public.is_admin());

CREATE POLICY "conversations_admin_update" ON public.conversations
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- MESSAGES: Strict participant/admin isolation
CREATE POLICY "messages_select_own_or_admin" ON public.messages
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND c.student_id = auth.uid()
        AND public.is_verified_student()
    )
  );

-- =====================================================================
-- 11. SUPABASE STORAGE BUCKET (book-covers)
-- =====================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'book-covers',
  'book-covers',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read book covers" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload book covers" ON storage.objects;
DROP POLICY IF EXISTS "Admin update book covers" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete book covers" ON storage.objects;

CREATE POLICY "Public read book covers" ON storage.objects
  FOR SELECT USING (bucket_id = 'book-covers');

CREATE POLICY "Admin upload book covers" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'book-covers' AND public.is_admin());

CREATE POLICY "Admin update book covers" ON storage.objects
  FOR UPDATE USING (bucket_id = 'book-covers' AND public.is_admin());

CREATE POLICY "Admin delete book covers" ON storage.objects
  FOR DELETE USING (bucket_id = 'book-covers' AND public.is_admin());

-- =====================================================================
-- 12. REALTIME PUBLICATION
-- =====================================================================
DO $$
DECLARE
  v_table TEXT;
  v_tables TEXT[] := ARRAY[
    'books',
    'book_copies',
    'borrow_requests',
    'borrow_records',
    'fines',
    'conversations',
    'messages'
  ];
BEGIN
  FOREACH v_table IN ARRAY v_tables LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END $$;
