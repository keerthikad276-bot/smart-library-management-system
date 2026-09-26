export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  description: string;
  publisher: string;
  publication_year: number;
  total_copies: number;
  available_copies: number;
  cover_url: string;
  location: string;
  created_at?: string;
}

export type BorrowStatus = 'borrowed' | 'returned' | 'overdue';

export interface BorrowRecord {
  id: string;
  student_id: string;
  book_id: string;
  borrow_date: string;
  due_date: string;
  return_date?: string | null;
  status: BorrowStatus;
  created_at?: string;
  // Joined relation fields for convenience
  book?: Book;
  student?: UserProfile;
}

export type FineStatus = 'Pending' | 'Paid' | 'Partially Paid' | 'Waived';
export type PaymentMethod = 'Cash' | 'UPI/Online' | 'Card' | 'Bank Transfer';

export interface Fine {
  id: string;
  borrow_record_id: string;
  student_id: string;
  overdue_days: number;
  fine_per_day: number;
  total_fine: number;
  waived_amount: number;
  final_amount: number;
  paid_amount: number;
  fine_status: FineStatus;
  payment_date?: string | null;
  payment_method?: PaymentMethod | null;
  remarks?: string | null;
  created_at?: string;
  // Joined metadata
  book_title?: string;
  student_name?: string;
  student_email?: string;
}

export interface FineSettings {
  id: string;
  fine_per_day: number;
  max_fine_amount: number;
  grace_period_days: number;
  currency_symbol: string;
  updated_at?: string;
}

export interface StudentDashboardStats {
  currentlyBorrowed: number;
  dueSoon: number; // due within 3 days
  overdue: number;
  totalBorrowed: number;
  pendingFineTotal: number;
}

export interface AdminDashboardStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  currentlyBorrowed: number;
  returned: number;
  overdue: number;
  totalStudents: number;
  totalPendingFine: number;
  totalPaidFine: number;
  totalWaivedFine: number;
  studentsWithPendingFine: number;
  totalFineCollected: number;
}
