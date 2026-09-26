import type { Book, BorrowRecord, Fine, FineSettings, UserProfile } from '../types';

export const DEMO_STUDENT: UserProfile = {
  id: 'student-demo-001',
  email: 'aravind.s@college.edu',
  full_name: 'Aravind Swaminathan',
  role: 'student',
  created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
};

export const DEMO_ADMIN: UserProfile = {
  id: 'admin-demo-001',
  email: 'librarian@college.edu',
  full_name: 'Dr. Meenakshi Sharma (Head Librarian)',
  role: 'admin',
  created_at: new Date(Date.now() - 365 * 86400000).toISOString(),
};

export const SAMPLE_STUDENTS: UserProfile[] = [
  DEMO_STUDENT,
  {
    id: 'student-demo-002',
    email: 'priya.ramesh@college.edu',
    full_name: 'Priya Ramesh',
    role: 'student',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: 'student-demo-003',
    email: 'rohit.kumar@college.edu',
    full_name: 'Rohit Kumar',
    role: 'student',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
  {
    id: 'student-demo-004',
    email: 'ananya.deshmukh@college.edu',
    full_name: 'Ananya Deshmukh',
    role: 'student',
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
  }
];

export const INITIAL_BOOKS: Book[] = [
  {
    id: 'book-001',
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    category: 'Computer Science',
    description: 'Even bad code can function. But if code isn\'t clean, it can bring a development organization to its knees. Every year, countless hours and significant resources are lost because of poorly written code.',
    publisher: 'Prentice Hall',
    publication_year: 2008,
    total_copies: 5,
    available_copies: 3,
    cover_url: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf A-101 (CS & IT Dept)',
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
  },
  {
    id: 'book-002',
    title: 'Introduction to Algorithms (4th Edition)',
    author: 'Thomas H. Cormen, Charles E. Leiserson',
    isbn: '978-0262046305',
    category: 'Computer Science',
    description: 'A comprehensive update of the leading textbook on algorithms, with new material on matchings in bipartite graphs, online algorithms, machine learning, and other topics.',
    publisher: 'MIT Press',
    publication_year: 2022,
    total_copies: 4,
    available_copies: 2,
    cover_url: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf A-104 (CS & IT Dept)',
    created_at: new Date(Date.now() - 50 * 86400000).toISOString(),
  },
  {
    id: 'book-003',
    title: 'Principles of Physics (10th Edition)',
    author: 'David Halliday, Robert Resnick, Jearl Walker',
    isbn: '978-1118230749',
    category: 'Physics',
    description: 'The 10th edition of Halliday\'s Fundamentals of Physics builds upon previous issues by offering several new features and additions.',
    publisher: 'Wiley',
    publication_year: 2014,
    total_copies: 6,
    available_copies: 4,
    cover_url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf B-202 (Physics Wing)',
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
  },
  {
    id: 'book-004',
    title: 'Artificial Intelligence: A Modern Approach',
    author: 'Stuart Russell, Peter Norvig',
    isbn: '978-0134610993',
    category: 'Artificial Intelligence',
    description: 'The long-awaited revision of this best-selling text offers the most comprehensive, up-to-date introduction to the theory and practice of artificial intelligence.',
    publisher: 'Pearson',
    publication_year: 2020,
    total_copies: 3,
    available_copies: 1,
    cover_url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf A-108 (AI & Data Science)',
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
  },
  {
    id: 'book-005',
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    isbn: '978-1285741550',
    category: 'Mathematics',
    description: 'Success in your calculus course starts here! James Stewart\'s CALCULUS texts are world-wide best-sellers for a reason.',
    publisher: 'Cengage Learning',
    publication_year: 2015,
    total_copies: 8,
    available_copies: 6,
    cover_url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf C-301 (Math Wing)',
    created_at: new Date(Date.now() - 35 * 86400000).toISOString(),
  },
  {
    id: 'book-006',
    title: 'Design Patterns: Reusable Object-Oriented Software',
    author: 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
    isbn: '978-0201633610',
    category: 'Computer Science',
    description: 'Capturing a wealth of experience about the design of object-oriented software, four top-notch designers present a catalog of simple and succinct solutions.',
    publisher: 'Addison-Wesley',
    publication_year: 1994,
    total_copies: 4,
    available_copies: 4,
    cover_url: 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=600&q=80',
    location: 'Shelf A-102 (CS & IT Dept)',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  }
];

export const INITIAL_FINE_SETTINGS: FineSettings = {
  id: 'fine-setting-001',
  fine_per_day: 5, // ₹5 per day
  max_fine_amount: 500, // ₹500 max cap
  grace_period_days: 0,
  currency_symbol: '₹',
  updated_at: new Date().toISOString(),
};

// Initial borrow records including active loans, returned loans, and an overdue loan with fine
export const INITIAL_BORROW_RECORDS: BorrowRecord[] = [
  {
    id: 'borrow-001',
    student_id: 'student-demo-001',
    book_id: 'book-001',
    borrow_date: new Date(Date.now() - 5 * 86400000).toISOString(),
    due_date: new Date(Date.now() + 9 * 86400000).toISOString(), // Due in 9 days
    return_date: null,
    status: 'borrowed',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    id: 'borrow-002',
    student_id: 'student-demo-001',
    book_id: 'book-002',
    borrow_date: new Date(Date.now() - 18 * 86400000).toISOString(), // Overdue by 4 days
    due_date: new Date(Date.now() - 4 * 86400000).toISOString(),
    return_date: null,
    status: 'overdue',
    created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
  },
  {
    id: 'borrow-003',
    student_id: 'student-demo-001',
    book_id: 'book-005',
    borrow_date: new Date(Date.now() - 30 * 86400000).toISOString(),
    due_date: new Date(Date.now() - 16 * 86400000).toISOString(),
    return_date: new Date(Date.now() - 15 * 86400000).toISOString(),
    status: 'returned',
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'borrow-004',
    student_id: 'student-demo-002',
    book_id: 'book-004',
    borrow_date: new Date(Date.now() - 20 * 86400000).toISOString(), // Overdue by 6 days
    due_date: new Date(Date.now() - 6 * 86400000).toISOString(),
    return_date: null,
    status: 'overdue',
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
  {
    id: 'borrow-005',
    student_id: 'student-demo-003',
    book_id: 'book-003',
    borrow_date: new Date(Date.now() - 25 * 86400000).toISOString(),
    due_date: new Date(Date.now() - 11 * 86400000).toISOString(),
    return_date: new Date(Date.now() - 8 * 86400000).toISOString(), // Returned 3 days overdue
    status: 'returned',
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
  }
];

export const INITIAL_FINES: Fine[] = [
  {
    id: 'fine-001',
    borrow_record_id: 'borrow-002',
    student_id: 'student-demo-001',
    overdue_days: 4,
    fine_per_day: 5,
    total_fine: 20, // 4 days * ₹5
    waived_amount: 0,
    final_amount: 20,
    paid_amount: 0,
    fine_status: 'Pending',
    payment_date: null,
    payment_method: null,
    remarks: 'Active overdue loan fine',
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    book_title: 'Introduction to Algorithms (4th Edition)',
    student_name: 'Aravind Swaminathan',
    student_email: 'aravind.s@college.edu',
  },
  {
    id: 'fine-002',
    borrow_record_id: 'borrow-004',
    student_id: 'student-demo-002',
    overdue_days: 6,
    fine_per_day: 5,
    total_fine: 30,
    waived_amount: 0,
    final_amount: 30,
    paid_amount: 0,
    fine_status: 'Pending',
    payment_date: null,
    payment_method: null,
    remarks: 'Awaiting student payment',
    created_at: new Date(Date.now() - 6 * 86400000).toISOString(),
    book_title: 'Artificial Intelligence: A Modern Approach',
    student_name: 'Priya Ramesh',
    student_email: 'priya.ramesh@college.edu',
  },
  {
    id: 'fine-003',
    borrow_record_id: 'borrow-005',
    student_id: 'student-demo-003',
    overdue_days: 3,
    fine_per_day: 5,
    total_fine: 15,
    waived_amount: 0,
    final_amount: 15,
    paid_amount: 15,
    fine_status: 'Paid',
    payment_date: new Date(Date.now() - 8 * 86400000).toISOString(),
    payment_method: 'UPI/Online',
    remarks: 'Paid via GPay at librarian counter',
    created_at: new Date(Date.now() - 8 * 86400000).toISOString(),
    book_title: 'Principles of Physics (10th Edition)',
    student_name: 'Rohit Kumar',
    student_email: 'rohit.kumar@college.edu',
  }
];
