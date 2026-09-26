-- ========================================================
-- SMART LIBRARY BOOK MANAGEMENT SYSTEM - SEED DATA
-- ========================================================

-- Insert Sample Books
INSERT INTO public.books (title, author, isbn, category, description, publisher, publication_year, total_copies, available_copies, cover_url, location) VALUES
(
  'Clean Code: A Handbook of Agile Software Craftsmanship',
  'Robert C. Martin',
  '978-0132350884',
  'Computer Science',
  'Even bad code can function. But if code isn''t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code.',
  'Prentice Hall',
  2008,
  5,
  3,
  'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
  'Shelf A-101 (CS & IT)'
),
(
  'Introduction to Algorithms (4th Edition)',
  'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein',
  '978-0262046305',
  'Computer Science',
  'A comprehensive update of the leading textbook on algorithms, with new material on matchings in bipartite graphs, online algorithms, machine learning, and other topics.',
  'MIT Press',
  2022,
  4,
  2,
  'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  'Shelf A-104 (CS & IT)'
),
(
  'Principles of Physics (10th Edition)',
  'David Halliday, Robert Resnick, Jearl Walker',
  '978-1118230749',
  'Physics',
  'The 10th edition of Halliday''s Fundamentals of Physics builds upon previous issues by offering several new features and additions.',
  'Wiley',
  2014,
  6,
  4,
  'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
  'Shelf B-202 (Science)'
),
(
  'Artificial Intelligence: A Modern Approach',
  'Stuart Russell, Peter Norvig',
  '978-0134610993',
  'Artificial Intelligence',
  'The long-awaited revision of this best-selling text offers the most comprehensive, up-to-date introduction to the theory and practice of artificial intelligence.',
  'Pearson',
  2020,
  3,
  1,
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
  'Shelf A-108 (AI & Data Science)'
),
(
  'Calculus: Early Transcendentals',
  'James Stewart',
  '978-1285741550',
  'Mathematics',
  'Success in your calculus course starts here! James Stewart''s CALCULUS texts are world-wide best-sellers for a reason: they are clear, accurate, and filled with relevant, real-world examples.',
  'Cengage Learning',
  2015,
  8,
  6,
  'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
  'Shelf C-301 (Mathematics)'
),
(
  'Design Patterns: Elements of Reusable Object-Oriented Software',
  'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
  '978-0201633610',
  'Computer Science',
  'Capturing a wealth of experience about the design of object-oriented software, four top-notch designers present a catalog of simple and succinct solutions to commonly occurring design problems.',
  'Addison-Wesley',
  1994,
  4,
  4,
  'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=600&q=80',
  'Shelf A-102 (CS & IT)'
);
