-- =====================================================================
-- SMART LIBRARY MANAGEMENT SYSTEM - SAMPLE SEED DATA (IDEMPOTENT)
-- Safe to run multiple times; uses ON CONFLICT DO NOTHING.
-- Replace sample student/book rows with real college Excel imports later.
-- =====================================================================

-- 1. Sample Books (with Edition and Rack Number)
INSERT INTO public.books (title, author, isbn, category, edition, description, publisher, publication_year, total_copies, available_copies, cover_url, location, rack_number)
VALUES
(
  'Clean Code: A Handbook of Agile Software Craftsmanship',
  'Robert C. Martin',
  '978-0132350884',
  'Computer Science',
  '1st Edition',
  'Even bad code can function. But if code isn''t clean, it can bring a development organization to its knees.',
  'Prentice Hall',
  2008,
  5,
  5,
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
  'Shelf A-101 (CS & IT)',
  'RACK-A101'
),
(
  'Introduction to Algorithms',
  'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
  '978-0262046305',
  'Computer Science',
  '4th Edition',
  'A comprehensive update of the leading textbook on algorithms, covering bipartite matching, online algorithms, and machine learning.',
  'MIT Press',
  2022,
  4,
  4,
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  'Shelf A-104 (CS & IT)',
  'RACK-A104'
),
(
  'Principles of Physics',
  'David Halliday, Robert Resnick, Jearl Walker',
  '978-1118230749',
  'Physics',
  '10th Edition',
  'Fundamentals of Physics covering classical mechanics, thermodynamics, electromagnetism, and optics.',
  'Wiley',
  2014,
  6,
  6,
  'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
  'Shelf B-202 (Science)',
  'RACK-B202'
),
(
  'Artificial Intelligence: A Modern Approach',
  'Stuart Russell, Peter Norvig',
  '978-0134610993',
  'Artificial Intelligence',
  '4th Edition',
  'Comprehensive introduction to the theory and practice of artificial intelligence, search, reasoning, and learning.',
  'Pearson',
  2020,
  3,
  3,
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
  'Shelf A-108 (AI & Data Science)',
  'RACK-A108'
),
(
  'Calculus: Early Transcendentals',
  'James Stewart',
  '978-1285741550',
  'Mathematics',
  '8th Edition',
  'Clear, accurate, and filled with relevant real-world engineering and science calculus examples.',
  'Cengage Learning',
  2015,
  8,
  8,
  'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
  'Shelf C-301 (Mathematics)',
  'RACK-C301'
),
(
  'Design Patterns: Elements of Reusable Object-Oriented Software',
  'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
  '978-0201633610',
  'Computer Science',
  '1st Edition',
  'A catalog of simple and succinct solutions to commonly occurring object-oriented design problems.',
  'Addison-Wesley',
  1994,
  4,
  4,
  'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=600&q=80',
  'Shelf A-102 (CS & IT)',
  'RACK-A102'
)
ON CONFLICT (isbn) DO UPDATE SET
  edition = COALESCE(public.books.edition, EXCLUDED.edition),
  rack_number = COALESCE(public.books.rack_number, EXCLUDED.rack_number);

-- 2. Ensure Individual Copy Rows exist for seeded books
DO $$
DECLARE
  v_book RECORD;
  v_idx INTEGER;
  v_prefix TEXT;
  v_acc TEXT;
BEGIN
  FOR v_book IN
    SELECT b.id, b.isbn, b.total_copies, COALESCE(b.rack_number, b.location) AS rack
    FROM public.books b
    WHERE NOT EXISTS (SELECT 1 FROM public.book_copies c WHERE c.book_id = b.id)
  LOOP
    v_prefix := UPPER(REGEXP_REPLACE(RIGHT(v_book.isbn, 6), '[^A-Za-z0-9]', '', 'g'));
    FOR v_idx IN 1..GREATEST(v_book.total_copies, 1) LOOP
      v_acc := 'ACC-' || v_prefix || '-' || LPAD(v_idx::TEXT, 3, '0');
      INSERT INTO public.book_copies (book_id, accession_number, barcode, rack_number, status, condition)
      VALUES (v_book.id, v_acc, v_acc, v_book.rack, 'available', 'good')
      ON CONFLICT (accession_number) DO NOTHING;
    END LOOP;
  END LOOP;
END $$;

-- 3. Sample Registered College Student Roster (replace/extend via Excel import)
INSERT INTO public.student_roster (roll_number, email, full_name, department, year_of_study, phone, is_active)
VALUES
  ('24CSE001', 'aravind.s@college.edu', 'Aravind Swaminathan', 'Computer Science & Engineering', '3rd Year', '+91 98400 11001', true),
  ('24CSE002', 'priya.ramesh@college.edu', 'Priya Ramesh', 'Computer Science & Engineering', '3rd Year', '+91 98400 11002', true),
  ('24ECE014', 'rohit.kumar@college.edu', 'Rohit Kumar', 'Electronics & Communication', '2nd Year', '+91 98400 11003', true),
  ('24AID009', 'ananya.deshmukh@college.edu', 'Ananya Deshmukh', 'AI & Data Science', '2nd Year', '+91 98400 11004', true),
  ('24MECH021', 'karthik.nair@college.edu', 'Karthik Nair', 'Mechanical Engineering', '4th Year', '+91 98400 11005', true)
ON CONFLICT (roll_number) DO NOTHING;

-- 4. Default fine rule (₹5 / overdue day)
INSERT INTO public.fine_settings (fine_per_day, max_fine_amount, grace_period_days, currency_symbol)
SELECT 5.00, 500.00, 0, '₹'
WHERE NOT EXISTS (SELECT 1 FROM public.fine_settings);
