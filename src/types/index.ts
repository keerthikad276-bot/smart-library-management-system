export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  roll_number?: string | null;
  department?: string | null;
  year_of_study?: string | null;
  phone?: string | null;
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface StudentRosterEntry {
  id: string;
  roll_number: string;
  email: string;
  full_name: string;
  department: string;
  year_of_study?: string | null;
  phone?: string | null;
  is_active: boolean;
  linked_profile_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  edition?: string | null;
  description: string;
  publisher: string;
  publication_year: number;
  total_copies: number;
  available_copies: number;
  cover_url: string;
  location: string;
  rack_number?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type BookCopyStatus = 'available' | 'reserved' | 'borrowed' | 'maintenance' | 'lost';
export type BookCopyCondition = 'new' | 'good' | 'fair' | 'damaged';

export interface BookCopy {
  id: string;
  book_id: string;
  accession_number: string;
  barcode?: string | null;
  rack_number?: string | null;
  status: BookCopyStatus;
  condition: BookCopyCondition;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type BorrowRequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'issued';

export interface BorrowRequest {
  id: string;
  student_id: string;
  book_id: string;
  status: BorrowRequestStatus;
  notes?: string | null;
  rejection_reason?: string | null;
  assigned_copy_id?: string | null;
  reviewed_by?: string | null;
  requested_at: string;
  reviewed_at?: string | null;
  updated_at?: string;
  // Hydrated metadata
  book?: Book;
  student?: UserProfile;
  assigned_copy?: BookCopy;
}

export type BorrowStatus = 'borrowed' | 'returned' | 'overdue';

export interface BorrowRecord {
  id: string;
  student_id: string;
  book_id: string;
  copy_id?: string | null;
  request_id?: string | null;
  issued_by?: string | null;
  returned_to?: string | null;
  borrow_date: string;
  due_date: string;
  return_date?: string | null;
  status: BorrowStatus;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
  // Joined relation fields
  book?: Book;
  student?: UserProfile;
  copy?: BookCopy;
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
  updated_at?: string;
  // Joined metadata
  book_title?: string;
  student_name?: string;
  student_email?: string;
  student_roll_number?: string;
}

export interface FineSettings {
  id: string;
  fine_per_day: number;
  max_fine_amount: number;
  grace_period_days: number;
  currency_symbol: string;
  updated_at?: string;
}

export interface Conversation {
  id: string;
  student_id: string;
  subject: string;
  status: 'open' | 'resolved';
  last_message_at?: string | null;
  last_message_preview?: string | null;
  created_at?: string;
  updated_at?: string;
  // Joined / computed
  student?: UserProfile;
  unread_count?: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_role: UserRole;
  body: string;
  read_at?: string | null;
  created_at: string;
}

export interface StudentDashboardStats {
  currentlyBorrowed: number;
  pendingRequests: number;
  dueSoon: number;
  overdue: number;
  totalBorrowed: number;
  pendingFineTotal: number;
}

export interface AdminDashboardStats {
  totalBooks: number;
  totalCopies: number;
  availableCopies: number;
  currentlyBorrowed: number;
  pendingRequests: number;
  returned: number;
  overdue: number;
  totalStudents: number;
  totalPendingFine: number;
  totalPaidFine: number;
  totalWaivedFine: number;
  studentsWithPendingFine: number;
  totalFineCollected: number;
}

export interface ImportRowResult<T> {
  rowNumber: number;
  data: T;
  errors: string[];
  valid: boolean;
}
