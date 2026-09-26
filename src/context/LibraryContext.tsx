import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import type { Book, BorrowRecord, Fine, FineSettings, PaymentMethod, StudentDashboardStats, AdminDashboardStats } from '../types';
import { INITIAL_BOOKS, INITIAL_BORROW_RECORDS, INITIAL_FINES, INITIAL_FINE_SETTINGS, SAMPLE_STUDENTS } from '../lib/mockData';
import { calculateOverdueDays } from '../lib/utils';
import { useAuth } from './AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface LibraryContextType {
  books: Book[];
  borrowRecords: BorrowRecord[];
  fines: Fine[];
  fineSettings: FineSettings;
  loading: boolean;
  toastMessage: { title: string; desc?: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (title: string, desc?: string, type?: 'success' | 'error' | 'info') => void;
  // Book actions
  addBook: (book: Omit<Book, 'id' | 'created_at'>) => Promise<boolean>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<boolean>;
  deleteBook: (id: string) => Promise<boolean>;
  // Borrowing & Return actions
  borrowBook: (bookId: string) => Promise<{ success: boolean; message?: string }>;
  returnBook: (borrowRecordId: string) => Promise<{ success: boolean; message?: string }>;
  // Fine actions
  payFine: (fineId: string, amountPaid: number, method: PaymentMethod, remarks?: string) => Promise<{ success: boolean; message?: string }>;
  waiveFine: (fineId: string, amountWaived: number, remarks: string) => Promise<{ success: boolean; message?: string }>;
  updateFineSettings: (newSettings: Partial<FineSettings>) => Promise<boolean>;
  // Dynamic metrics
  studentStats: StudentDashboardStats;
  adminStats: AdminDashboardStats;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ title: string; desc?: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Local storage reactive state for smooth demo experience
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem('smart_lib_books');
    return saved ? JSON.parse(saved) : INITIAL_BOOKS;
  });

  const [borrowRecords, setBorrowRecords] = useState<BorrowRecord[]>(() => {
    const saved = localStorage.getItem('smart_lib_borrows');
    return saved ? JSON.parse(saved) : INITIAL_BORROW_RECORDS;
  });

  const [fines, setFines] = useState<Fine[]>(() => {
    const saved = localStorage.getItem('smart_lib_fines');
    return saved ? JSON.parse(saved) : INITIAL_FINES;
  });

  const [fineSettings, setFineSettings] = useState<FineSettings>(() => {
    const saved = localStorage.getItem('smart_lib_fine_settings');
    return saved ? JSON.parse(saved) : INITIAL_FINE_SETTINGS;
  });

  // Save changes to local persistence
  useEffect(() => {
    localStorage.setItem('smart_lib_books', JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem('smart_lib_borrows', JSON.stringify(borrowRecords));
  }, [borrowRecords]);

  useEffect(() => {
    localStorage.setItem('smart_lib_fines', JSON.stringify(fines));
  }, [fines]);

  useEffect(() => {
    localStorage.setItem('smart_lib_fine_settings', JSON.stringify(fineSettings));
  }, [fineSettings]);

  // Load from Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const [booksRes, recordsRes, finesRes, settingsRes] = await Promise.all([
          supabase.from('books').select('*'),
          supabase.from('borrow_records').select('*'),
          supabase.from('fines').select('*'),
          supabase.from('fine_settings').select('*').limit(1).single()
        ]);

        if (booksRes.data && booksRes.data.length > 0) setBooks(booksRes.data);
        if (recordsRes.data && recordsRes.data.length > 0) setBorrowRecords(recordsRes.data);
        if (finesRes.data && finesRes.data.length > 0) setFines(finesRes.data);
        if (settingsRes.data) setFineSettings(settingsRes.data);
      } catch (err) {
        console.error('Error fetching Supabase data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const showToast = (title: string, desc?: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ title, desc, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Add Book
  const addBook = async (newBookData: Omit<Book, 'id' | 'created_at'>) => {
    const newBook: Book = {
      ...newBookData,
      id: `book-${Date.now()}`,
      created_at: new Date().toISOString()
    };

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('books').insert(newBookData).select().single();
        if (error) {
          showToast('Failed to add book', error.message, 'error');
          return false;
        }
        if (data) {
          setBooks(prev => [data, ...prev]);
          showToast('Book Added', `"${data.title}" is now available in the library.`, 'success');
          return true;
        }
      } catch (err: any) {
        showToast('Error adding book', err.message, 'error');
        return false;
      }
    }

    setBooks(prev => [newBook, ...prev]);
    showToast('Book Added', `"${newBook.title}" is now available in library catalog.`, 'success');
    return true;
  };

  // Update Book
  const updateBook = async (id: string, updates: Partial<Book>) => {
    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('books').update(updates).eq('id', id);
        if (error) {
          showToast('Update failed', error.message, 'error');
          return false;
        }
      } catch (err: any) {
        showToast('Update error', err.message, 'error');
        return false;
      }
    }

    setBooks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    showToast('Book Details Updated', 'Changes saved successfully.', 'success');
    return true;
  };

  // Delete Book
  const deleteBook = async (id: string) => {
    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('books').delete().eq('id', id);
        if (error) {
          showToast('Delete failed', error.message, 'error');
          return false;
        }
      } catch (err: any) {
        showToast('Delete error', err.message, 'error');
        return false;
      }
    }

    setBooks(prev => prev.filter(b => b.id !== id));
    showToast('Book Removed', 'Book has been removed from the system.', 'info');
    return true;
  };

  // Borrow Book
  const borrowBook = async (bookId: string): Promise<{ success: boolean; message?: string }> => {
    if (!user) return { success: false, message: 'You must be logged in to borrow books.' };
    
    const targetBook = books.find(b => b.id === bookId);
    if (!targetBook) return { success: false, message: 'Book not found.' };

    if (targetBook.available_copies <= 0) {
      return { success: false, message: 'No available copies left for this book.' };
    }

    // Check duplicate active borrowing
    const activeBorrow = borrowRecords.find(
      r => r.student_id === user.id && r.book_id === bookId && r.status !== 'returned'
    );

    if (activeBorrow) {
      return {
        success: false,
        message: 'You already have an active loan for this book. Please return your current copy before borrowing again.'
      };
    }

    const borrowDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14); // 14 Days loan period

    const newRecord: BorrowRecord = {
      id: `borrow-${Date.now()}`,
      student_id: user.id,
      book_id: bookId,
      borrow_date: borrowDate.toISOString(),
      due_date: dueDate.toISOString(),
      return_date: null,
      status: 'borrowed',
      created_at: new Date().toISOString(),
      book: targetBook,
      student: user
    };

    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('borrow_records').insert({
          student_id: user.id,
          book_id: bookId,
          borrow_date: borrowDate.toISOString(),
          due_date: dueDate.toISOString(),
          status: 'borrowed'
        }).select().single();

        if (error) return { success: false, message: error.message };

        // Decrease available copies
        await supabase.from('books').update({
          available_copies: targetBook.available_copies - 1
        }).eq('id', bookId);
      } catch (err: any) {
        return { success: false, message: err.message || 'Borrow failed' };
      }
    }

    // Update local state
    setBooks(prev => prev.map(b => b.id === bookId ? { ...b, available_copies: b.available_copies - 1 } : b));
    setBorrowRecords(prev => [newRecord, ...prev]);

    showToast(
      'Book Borrowed Successfully!',
      `You borrowed "${targetBook.title}". Due date: ${dueDate.toLocaleDateString()}`,
      'success'
    );

    return { success: true };
  };

  // Return Book
  const returnBook = async (borrowRecordId: string): Promise<{ success: boolean; message?: string }> => {
    const record = borrowRecords.find(r => r.id === borrowRecordId);
    if (!record) return { success: false, message: 'Borrow record not found.' };

    const returnDate = new Date().toISOString();
    const overdueDays = calculateOverdueDays(record.due_date, returnDate, fineSettings.grace_period_days);
    const totalFineAmount = Math.min(overdueDays * fineSettings.fine_per_day, fineSettings.max_fine_amount);

    let newFineObj: Fine | null = null;
    if (overdueDays > 0 && totalFineAmount > 0) {
      const bookObj = books.find(b => b.id === record.book_id);
      newFineObj = {
        id: `fine-${Date.now()}`,
        borrow_record_id: record.id,
        student_id: record.student_id,
        overdue_days: overdueDays,
        fine_per_day: fineSettings.fine_per_day,
        total_fine: totalFineAmount,
        waived_amount: 0,
        final_amount: totalFineAmount,
        paid_amount: 0,
        fine_status: 'Pending',
        payment_date: null,
        payment_method: null,
        remarks: `Overdue fine generated upon book return (${overdueDays} days late)`,
        created_at: new Date().toISOString(),
        book_title: bookObj?.title || record.book?.title || 'Borrowed Book',
        student_name: user?.full_name || record.student?.full_name || 'Student',
        student_email: user?.email || record.student?.email || 'student@college.edu'
      };
    }

    if (isSupabaseConfigured) {
      try {
        await supabase.from('borrow_records').update({
          return_date: returnDate,
          status: 'returned'
        }).eq('id', borrowRecordId);

        // Increase available copies
        const targetBook = books.find(b => b.id === record.book_id);
        if (targetBook) {
          await supabase.from('books').update({
            available_copies: targetBook.available_copies + 1
          }).eq('id', record.book_id);
        }

        if (newFineObj) {
          await supabase.from('fines').insert({
            borrow_record_id: record.id,
            student_id: record.student_id,
            overdue_days: overdueDays,
            fine_per_day: fineSettings.fine_per_day,
            total_fine: totalFineAmount,
            waived_amount: 0,
            final_amount: totalFineAmount,
            paid_amount: 0,
            fine_status: 'Pending',
            remarks: newFineObj.remarks
          });
        }
      } catch (err: any) {
        return { success: false, message: err.message || 'Return failed' };
      }
    }

    // Update Local state
    setBorrowRecords(prev => prev.map(r => r.id === borrowRecordId ? {
      ...r,
      return_date: returnDate,
      status: 'returned'
    } : r));

    setBooks(prev => prev.map(b => b.id === record.book_id ? {
      ...b,
      available_copies: b.available_copies + 1
    } : b));

    if (newFineObj) {
      setFines(prev => [newFineObj!, ...prev]);
      showToast(
        'Book Returned (Overdue Notice)',
        `Book returned. An overdue fine of ₹${totalFineAmount} (${overdueDays} days) has been added to the student account.`,
        'info'
      );
    } else {
      showToast('Book Returned!', 'Thank you! The book copy is now available in library.', 'success');
    }

    return { success: true };
  };

  // Pay Fine
  const payFine = async (fineId: string, amountPaid: number, method: PaymentMethod, remarks?: string) => {
    const targetFine = fines.find(f => f.id === fineId);
    if (!targetFine) return { success: false, message: 'Fine record not found.' };

    const newPaidTotal = targetFine.paid_amount + amountPaid;
    const remainingNet = targetFine.final_amount - newPaidTotal;

    let newStatus: Fine['fine_status'] = 'Partially Paid';
    if (remainingNet <= 0) {
      newStatus = 'Paid';
    }

    const updates = {
      paid_amount: newPaidTotal,
      fine_status: newStatus,
      payment_date: new Date().toISOString(),
      payment_method: method,
      remarks: remarks || targetFine.remarks
    };

    if (isSupabaseConfigured) {
      try {
        await supabase.from('fines').update(updates).eq('id', fineId);
      } catch (err: any) {
        return { success: false, message: err.message };
      }
    }

    setFines(prev => prev.map(f => f.id === fineId ? { ...f, ...updates } : f));
    showToast(
      'Payment Recorded',
      `Payment of ₹${amountPaid} via ${method} recorded. Status: ${newStatus}`,
      'success'
    );

    return { success: true };
  };

  // Waive Fine
  const waiveFine = async (fineId: string, amountWaived: number, remarks: string) => {
    const targetFine = fines.find(f => f.id === fineId);
    if (!targetFine) return { success: false, message: 'Fine record not found.' };

    const newWaivedTotal = targetFine.waived_amount + amountWaived;
    const newFinalAmount = Math.max(0, targetFine.total_fine - newWaivedTotal);
    
    let newStatus: Fine['fine_status'] = targetFine.fine_status;
    if (newFinalAmount === 0 || targetFine.paid_amount >= newFinalAmount) {
      newStatus = newFinalAmount === 0 ? 'Waived' : 'Paid';
    }

    const updates = {
      waived_amount: newWaivedTotal,
      final_amount: newFinalAmount,
      fine_status: newStatus,
      remarks: remarks ? `[Waived ₹${amountWaived}]: ${remarks}` : targetFine.remarks
    };

    if (isSupabaseConfigured) {
      try {
        await supabase.from('fines').update(updates).eq('id', fineId);
      } catch (err: any) {
        return { success: false, message: err.message };
      }
    }

    setFines(prev => prev.map(f => f.id === fineId ? { ...f, ...updates } : f));
    showToast(
      'Fine Waived',
      `Waived ₹${amountWaived}. Reason: "${remarks}"`,
      'info'
    );

    return { success: true };
  };

  // Update Fine Settings
  const updateFineSettings = async (newSettings: Partial<FineSettings>) => {
    const updated: FineSettings = {
      ...fineSettings,
      ...newSettings,
      updated_at: new Date().toISOString()
    };

    if (isSupabaseConfigured) {
      try {
        await supabase.from('fine_settings').update(newSettings).eq('id', fineSettings.id);
      } catch (err: any) {
        showToast('Error updating fine settings', err.message, 'error');
        return false;
      }
    }

    setFineSettings(updated);
    showToast('Fine Rules Updated', `Daily rate set to ₹${updated.fine_per_day}/day, Cap: ₹${updated.max_fine_amount}`, 'success');
    return true;
  };

  // Student Dashboard metrics computation
  const studentStats: StudentDashboardStats = useMemo(() => {
    if (!user) {
      return { currentlyBorrowed: 0, dueSoon: 0, overdue: 0, totalBorrowed: 0, pendingFineTotal: 0 };
    }

    const userRecords = borrowRecords.filter(r => r.student_id === user.id);
    const activeLoans = userRecords.filter(r => r.status !== 'returned');
    const totalBorrowed = userRecords.length;

    let dueSoonCount = 0;
    let overdueCount = 0;

    activeLoans.forEach(r => {
      const daysLeft = Math.ceil((new Date(r.due_date).getTime() - Date.now()) / (1000 * 3600 * 24));
      if (daysLeft < 0) {
        overdueCount++;
      } else if (daysLeft <= 3) {
        dueSoonCount++;
      }
    });

    const userFines = fines.filter(f => f.student_id === user.id);
    const pendingFineTotal = userFines
      .filter(f => f.fine_status === 'Pending' || f.fine_status === 'Partially Paid')
      .reduce((acc, f) => acc + (f.final_amount - f.paid_amount), 0);

    return {
      currentlyBorrowed: activeLoans.length,
      dueSoon: dueSoonCount,
      overdue: overdueCount,
      totalBorrowed,
      pendingFineTotal
    };
  }, [user, borrowRecords, fines]);

  // Admin Dashboard metrics computation
  const adminStats: AdminDashboardStats = useMemo(() => {
    const totalBooks = books.length;
    const totalCopies = books.reduce((acc, b) => acc + b.total_copies, 0);
    const availableCopies = books.reduce((acc, b) => acc + b.available_copies, 0);
    
    const activeLoans = borrowRecords.filter(r => r.status !== 'returned');
    const currentlyBorrowed = activeLoans.length;
    const returned = borrowRecords.filter(r => r.status === 'returned').length;
    
    const overdueCount = activeLoans.filter(r => new Date(r.due_date).getTime() < Date.now()).length;

    const totalStudents = SAMPLE_STUDENTS.length;

    // Fines metrics
    const totalPendingFine = fines
      .filter(f => f.fine_status === 'Pending' || f.fine_status === 'Partially Paid')
      .reduce((acc, f) => acc + (f.final_amount - f.paid_amount), 0);

    const totalPaidFine = fines.reduce((acc, f) => acc + f.paid_amount, 0);
    const totalWaivedFine = fines.reduce((acc, f) => acc + f.waived_amount, 0);

    const pendingStudentsSet = new Set(
      fines.filter(f => (f.fine_status === 'Pending' || f.fine_status === 'Partially Paid') && (f.final_amount - f.paid_amount) > 0)
        .map(f => f.student_id)
    );

    return {
      totalBooks,
      totalCopies,
      availableCopies,
      currentlyBorrowed,
      returned,
      overdue: overdueCount,
      totalStudents,
      totalPendingFine,
      totalPaidFine,
      totalWaivedFine,
      studentsWithPendingFine: pendingStudentsSet.size,
      totalFineCollected: totalPaidFine
    };
  }, [books, borrowRecords, fines]);

  return (
    <LibraryContext.Provider
      value={{
        books,
        borrowRecords,
        fines,
        fineSettings,
        loading,
        toastMessage,
        showToast,
        addBook,
        updateBook,
        deleteBook,
        borrowBook,
        returnBook,
        payFine,
        waiveFine,
        updateFineSettings,
        studentStats,
        adminStats
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
