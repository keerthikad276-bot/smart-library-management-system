import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import type {
  Book,
  BookCopy,
  BookCopyCondition,
  BookCopyStatus,
  BorrowRecord,
  BorrowRequest,
  Fine,
  FineSettings,
  PaymentMethod,
  StudentDashboardStats,
  AdminDashboardStats,
  StudentRosterEntry,
  UserProfile,
} from '../types';
import { BOOK_COVERS_BUCKET, isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { getRemainingDays, validateCoverImageFile } from '../lib/utils';
import type { BookImportPayload, StudentImportPayload } from '../lib/excel';

interface OpResult {
  success: boolean;
  message?: string;
}

interface ToastState {
  title: string;
  desc?: string;
  type: 'success' | 'error' | 'info';
}

interface LibraryContextType {
  books: Book[];
  bookCopies: BookCopy[];
  borrowRequests: BorrowRequest[];
  borrowRecords: BorrowRecord[];
  fines: Fine[];
  fineSettings: FineSettings;
  students: UserProfile[];
  studentRoster: StudentRosterEntry[];
  loading: boolean;
  error: string | null;
  toastMessage: ToastState | null;
  showToast: (title: string, desc?: string, type?: ToastState['type']) => void;
  refreshAll: () => Promise<void>;
  // Book Cover Upload
  uploadBookCover: (file: File) => Promise<{ success: boolean; url?: string; message?: string }>;
  // Book & Copy Management (Admin)
  addBook: (book: Omit<Book, 'id' | 'created_at' | 'updated_at'>) => Promise<OpResult>;
  updateBook: (id: string, updates: Partial<Book>) => Promise<OpResult>;
  deleteBook: (id: string) => Promise<OpResult>;
  syncBookCopiesCount: (bookId: string, desiredTotal: number) => Promise<OpResult>;
  addBookCopy: (copy: {
    book_id: string;
    accession_number: string;
    barcode?: string;
    rack_number?: string;
    condition: BookCopyCondition;
    notes?: string;
  }) => Promise<OpResult>;
  updateBookCopy: (copyId: string, updates: { status?: BookCopyStatus; condition?: BookCopyCondition; rack_number?: string; notes?: string }) => Promise<OpResult>;
  deleteBookCopy: (copyId: string) => Promise<OpResult>;
  // Student Roster Management (Admin)
  addRosterStudent: (student: Omit<StudentRosterEntry, 'id' | 'created_at' | 'updated_at' | 'linked_profile_id'>) => Promise<OpResult>;
  updateRosterStudent: (id: string, updates: Partial<StudentRosterEntry>) => Promise<OpResult>;
  deleteRosterStudent: (id: string) => Promise<OpResult>;
  bulkImportStudents: (rows: StudentImportPayload[]) => Promise<{ success: boolean; imported: number; message?: string }>;
  bulkImportBooks: (rows: BookImportPayload[]) => Promise<{ success: boolean; imported: number; message?: string }>;
  // Borrow Request / Issue / Return Workflow
  requestBook: (bookId: string, notes?: string) => Promise<OpResult>;
  cancelBookRequest: (requestId: string) => Promise<OpResult>;
  approveAndIssueRequest: (requestId: string, copyId?: string, dueDays?: number) => Promise<OpResult>;
  rejectBookRequest: (requestId: string, reason: string) => Promise<OpResult>;
  directIssueBook: (studentId: string, bookId: string, copyId?: string, dueDays?: number, notes?: string) => Promise<OpResult>;
  returnBook: (borrowRecordId: string, condition?: BookCopyCondition, notes?: string) => Promise<OpResult>;
  // Fine Management
  syncOverdueFines: () => Promise<void>;
  payFine: (fineId: string, amountPaid: number, method: PaymentMethod, remarks?: string) => Promise<OpResult>;
  waiveFine: (fineId: string, amountWaived: number, remarks: string) => Promise<OpResult>;
  updateFineSettings: (newSettings: Partial<FineSettings>) => Promise<OpResult>;
  // Metrics
  studentStats: StudentDashboardStats;
  adminStats: AdminDashboardStats;
}

const DEFAULT_FINE_SETTINGS: FineSettings = {
  id: 'default',
  fine_per_day: 5,
  max_fine_amount: 500,
  grace_period_days: 0,
  currency_symbol: '₹',
};

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();

  const [books, setBooks] = useState<Book[]>([]);
  const [bookCopies, setBookCopies] = useState<BookCopy[]>([]);
  const [borrowRequests, setBorrowRequests] = useState<BorrowRequest[]>([]);
  const [borrowRecords, setBorrowRecords] = useState<BorrowRecord[]>([]);
  const [fines, setFines] = useState<Fine[]>([]);
  const [fineSettings, setFineSettings] = useState<FineSettings>(DEFAULT_FINE_SETTINGS);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [studentRoster, setStudentRoster] = useState<StudentRosterEntry[]>([]);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<ToastState | null>(null);

  const showToast = useCallback((title: string, desc?: string, type: ToastState['type'] = 'info') => {
    setToastMessage({ title, desc, type });
    window.setTimeout(() => {
      setToastMessage(prev => (prev?.title === title && prev?.desc === desc ? null : prev));
    }, 4500);
  }, []);

  const hydrateFines = useCallback(
    (
      rawFines: Fine[],
      rawRecords: BorrowRecord[],
      rawBooks: Book[],
      rawStudents: UserProfile[],
      currentUser: UserProfile | null
    ): Fine[] => {
      const bookMap = new Map(rawBooks.map(b => [b.id, b]));
      const recMap = new Map(rawRecords.map(r => [r.id, r]));
      const studentMap = new Map(rawStudents.map(s => [s.id, s]));
      if (currentUser) studentMap.set(currentUser.id, currentUser);

      return rawFines.map(f => {
        const rec = recMap.get(f.borrow_record_id);
        const book = rec ? bookMap.get(rec.book_id) : undefined;
        const student = studentMap.get(f.student_id);
        return {
          ...f,
          overdue_days: Number(f.overdue_days),
          fine_per_day: Number(f.fine_per_day),
          total_fine: Number(f.total_fine),
          waived_amount: Number(f.waived_amount),
          final_amount: Number(f.final_amount),
          paid_amount: Number(f.paid_amount),
          book_title: f.book_title || book?.title || 'Book',
          student_name: f.student_name || student?.full_name || 'Student',
          student_email: f.student_email || student?.email || '',
          student_roll_number: f.student_roll_number || student?.roll_number || '',
        };
      });
    },
    []
  );

  const refreshAll = useCallback(async () => {
    if (!isSupabaseConfigured || !user) {
      setBooks([]);
      setBookCopies([]);
      setBorrowRequests([]);
      setBorrowRecords([]);
      setFines([]);
      setStudents([]);
      setStudentRoster([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Idempotently sync overdue fines at ₹5/day via server-side RPC (respects caller scope)
      await supabase.rpc('sync_overdue_fines').then(({ error: syncErr }) => {
        if (syncErr) console.warn('Fine sync warning:', syncErr.message);
      });

      const isAdmin = user.role === 'admin';

      const [booksRes, copiesRes, reqsRes, recordsRes, finesRes, settingsRes, profilesRes, rosterRes] =
        await Promise.all([
          supabase.from('books').select('*').order('created_at', { ascending: false }),
          supabase.from('book_copies').select('*').order('accession_number', { ascending: true }),
          supabase.from('borrow_requests').select('*').order('requested_at', { ascending: false }),
          supabase.from('borrow_records').select('*').order('borrow_date', { ascending: false }),
          supabase.from('fines').select('*').order('created_at', { ascending: false }),
          supabase.from('fine_settings').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
          isAdmin
            ? supabase.from('profiles').select('*').eq('role', 'student').order('created_at', { ascending: false })
            : Promise.resolve({ data: [user], error: null }),
          isAdmin
            ? supabase.from('student_roster').select('*').order('roll_number', { ascending: true })
            : Promise.resolve({ data: [], error: null }),
        ]);

      const firstErr =
        booksRes.error ||
        copiesRes.error ||
        reqsRes.error ||
        recordsRes.error ||
        finesRes.error ||
        settingsRes.error ||
        profilesRes.error ||
        rosterRes.error;

      if (firstErr) {
        setError(firstErr.message);
        console.error('Supabase fetch error:', firstErr);
      }

      const nextBooks = (booksRes.data ?? []) as Book[];
      const nextCopies = (copiesRes.data ?? []) as BookCopy[];
      const nextStudents = (profilesRes.data ?? []) as UserProfile[];
      const nextRecords = (recordsRes.data ?? []) as BorrowRecord[];
      const nextRequests = (reqsRes.data ?? []) as BorrowRequest[];
      const nextFines = hydrateFines(
        (finesRes.data ?? []) as Fine[],
        nextRecords,
        nextBooks,
        nextStudents,
        user
      );

      setBooks(nextBooks);
      setBookCopies(nextCopies);
      setStudents(nextStudents);
      setStudentRoster((rosterRes.data ?? []) as StudentRosterEntry[]);
      setBorrowRecords(nextRecords);
      setBorrowRequests(nextRequests);
      setFines(nextFines);

      if (settingsRes.data) {
        setFineSettings({
          ...settingsRes.data,
          fine_per_day: Number(settingsRes.data.fine_per_day),
          max_fine_amount: Number(settingsRes.data.max_fine_amount),
          grace_period_days: Number(settingsRes.data.grace_period_days),
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load library data.';
      setError(msg);
      console.error('LibraryContext refresh error:', err);
    } finally {
      setLoading(false);
    }
  }, [user, hydrateFines]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Supabase Realtime subscriptions for live availability, requests, borrows & fines
  useEffect(() => {
    if (!isSupabaseConfigured || !user) return;

    const channel = supabase
      .channel(`library-live-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'books' }, () => {
        refreshAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'book_copies' }, () => {
        refreshAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'borrow_requests' }, () => {
        refreshAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'borrow_records' }, () => {
        refreshAll();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fines' }, () => {
        refreshAll();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refreshAll]);

  const uploadBookCover = async (file: File) => {
    const validationErr = validateCoverImageFile(file);
    if (validationErr) return { success: false, message: validationErr };
    if (!isSupabaseConfigured) return { success: false, message: 'Supabase is not configured.' };

    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const filePath = `covers/${safeName}`;

      const { error: uploadErr } = await supabase.storage
        .from(BOOK_COVERS_BUCKET)
        .upload(filePath, file, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadErr) {
        return { success: false, message: uploadErr.message };
      }

      const { data } = supabase.storage.from(BOOK_COVERS_BUCKET).getPublicUrl(filePath);
      return { success: true, url: data.publicUrl };
    } catch (err: unknown) {
      return { success: false, message: err instanceof Error ? err.message : 'Cover upload failed.' };
    }
  };

  const addBook = async (newBookData: Omit<Book, 'id' | 'created_at' | 'updated_at'>): Promise<OpResult> => {
    if (!isSupabaseConfigured) return { success: false, message: 'Supabase is not configured.' };

    const { total_copies, ...bookFields } = newBookData;
    try {
      const { data, error: insertErr } = await supabase
        .from('books')
        .insert({
          ...bookFields,
          rack_number: bookFields.rack_number || bookFields.location,
          total_copies: 0,
          available_copies: 0,
        })
        .select()
        .single();

      if (insertErr || !data) {
        showToast('Failed to add book', insertErr?.message, 'error');
        return { success: false, message: insertErr?.message || 'Insert failed' };
      }

      // Create individual tracked copies via atomic RPC (sync trigger sets total/available counts)
      if (total_copies > 0) {
        const { error: copyErr } = await supabase.rpc('admin_sync_book_copies', {
          p_book_id: data.id,
          p_desired_total: total_copies,
        });
        if (copyErr) {
          showToast('Book created, copy sync failed', copyErr.message, 'error');
          await refreshAll();
          return { success: false, message: copyErr.message };
        }
      }

      await refreshAll();
      showToast('Book Added', `"${data.title}" added with ${total_copies} tracked copy record(s).`, 'success');
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add book.';
      showToast('Error adding book', msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateBook = async (id: string, updates: Partial<Book>): Promise<OpResult> => {
    if (!isSupabaseConfigured) return { success: false, message: 'Supabase is not configured.' };
    const { total_copies, available_copies: _ignoredAvail, id: _id, created_at: _ca, ...safeFields } = updates;
    void _ignoredAvail;
    void _id;
    void _ca;

    try {
      const { error: upErr } = await supabase
        .from('books')
        .update({ ...safeFields, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (upErr) {
        showToast('Update failed', upErr.message, 'error');
        return { success: false, message: upErr.message };
      }

      if (typeof total_copies === 'number') {
        const { error: syncErr } = await supabase.rpc('admin_sync_book_copies', {
          p_book_id: id,
          p_desired_total: total_copies,
        });
        if (syncErr) {
          showToast('Updated details, copy sync error', syncErr.message, 'error');
          await refreshAll();
          return { success: false, message: syncErr.message };
        }
      }

      await refreshAll();
      showToast('Book Updated', 'Catalog changes saved successfully.', 'success');
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed.';
      showToast('Update error', msg, 'error');
      return { success: false, message: msg };
    }
  };

  const deleteBook = async (id: string): Promise<OpResult> => {
    if (!isSupabaseConfigured) return { success: false, message: 'Supabase is not configured.' };

    const activeBorrow = borrowRecords.find(r => r.book_id === id && r.status !== 'returned');
    if (activeBorrow) {
      const msg = 'Cannot delete a book with active borrowed copies. Record returns first.';
      showToast('Delete Blocked', msg, 'error');
      return { success: false, message: msg };
    }

    const { error: delErr } = await supabase.from('books').delete().eq('id', id);
    if (delErr) {
      showToast('Delete failed', delErr.message, 'error');
      return { success: false, message: delErr.message };
    }
    await refreshAll();
    showToast('Book Removed', 'Book and its copies were removed from inventory.', 'info');
    return { success: true };
  };

  const syncBookCopiesCount = async (bookId: string, desiredTotal: number): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('admin_sync_book_copies', {
      p_book_id: bookId,
      p_desired_total: desiredTotal,
    });
    if (rpcErr) {
      showToast('Copy adjustment failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Copies Updated', 'Individual copy inventory synchronized.', 'success');
    return { success: true };
  };

  const addBookCopy = async (copy: {
    book_id: string;
    accession_number: string;
    barcode?: string;
    rack_number?: string;
    condition: BookCopyCondition;
    notes?: string;
  }): Promise<OpResult> => {
    const { error: insErr } = await supabase.from('book_copies').insert({
      book_id: copy.book_id,
      accession_number: copy.accession_number.trim().toUpperCase(),
      barcode: (copy.barcode || copy.accession_number).trim().toUpperCase(),
      rack_number: copy.rack_number?.trim() || null,
      condition: copy.condition,
      status: 'available',
      notes: copy.notes?.trim() || null,
    });
    if (insErr) {
      showToast('Failed to add copy', insErr.message, 'error');
      return { success: false, message: insErr.message };
    }
    await refreshAll();
    showToast('Copy Added', `Copy ${copy.accession_number.toUpperCase()} added to shelf.`, 'success');
    return { success: true };
  };

  const updateBookCopy = async (
    copyId: string,
    updates: { status?: BookCopyStatus; condition?: BookCopyCondition; rack_number?: string; notes?: string }
  ): Promise<OpResult> => {
    const { error: upErr } = await supabase
      .from('book_copies')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', copyId);
    if (upErr) {
      showToast('Copy update failed', upErr.message, 'error');
      return { success: false, message: upErr.message };
    }
    await refreshAll();
    showToast('Copy Updated', 'Copy details saved.', 'success');
    return { success: true };
  };

  const deleteBookCopy = async (copyId: string): Promise<OpResult> => {
    const copy = bookCopies.find(c => c.id === copyId);
    if (copy?.status === 'borrowed') {
      const msg = 'Cannot remove a copy that is currently borrowed.';
      showToast('Remove Blocked', msg, 'error');
      return { success: false, message: msg };
    }
    const { error: delErr } = await supabase.from('book_copies').delete().eq('id', copyId);
    if (delErr) {
      showToast('Delete copy failed', delErr.message, 'error');
      return { success: false, message: delErr.message };
    }
    await refreshAll();
    showToast('Copy Deleted', 'Physical copy removed.', 'info');
    return { success: true };
  };

  const addRosterStudent = async (
    student: Omit<StudentRosterEntry, 'id' | 'created_at' | 'updated_at' | 'linked_profile_id'>
  ): Promise<OpResult> => {
    const { error: insErr } = await supabase.from('student_roster').insert({
      ...student,
      roll_number: student.roll_number.trim().toUpperCase(),
      email: student.email.trim().toLowerCase(),
      full_name: student.full_name.trim(),
    });
    if (insErr) {
      showToast('Failed to add student', insErr.message, 'error');
      return { success: false, message: insErr.message };
    }
    await refreshAll();
    showToast('Student Added', `${student.full_name} (${student.roll_number.toUpperCase()}) added to roster.`, 'success');
    return { success: true };
  };

  const updateRosterStudent = async (id: string, updates: Partial<StudentRosterEntry>): Promise<OpResult> => {
    const { error: upErr } = await supabase
      .from('student_roster')
      .update({
        ...updates,
        ...(updates.roll_number ? { roll_number: updates.roll_number.trim().toUpperCase() } : {}),
        ...(updates.email ? { email: updates.email.trim().toLowerCase() } : {}),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (upErr) {
      showToast('Update failed', upErr.message, 'error');
      return { success: false, message: upErr.message };
    }
    await refreshAll();
    showToast('Student Updated', 'Roster record updated.', 'success');
    return { success: true };
  };

  const deleteRosterStudent = async (id: string): Promise<OpResult> => {
    const { error: delErr } = await supabase.from('student_roster').delete().eq('id', id);
    if (delErr) {
      showToast('Delete failed', delErr.message, 'error');
      return { success: false, message: delErr.message };
    }
    await refreshAll();
    showToast('Student Removed', 'Student removed from active roster.', 'info');
    return { success: true };
  };

  const bulkImportStudents = async (rows: StudentImportPayload[]) => {
    if (rows.length === 0) return { success: false, imported: 0, message: 'No valid rows to import.' };
    const { error: upErr } = await supabase.from('student_roster').upsert(
      rows.map(r => ({
        roll_number: r.roll_number.trim().toUpperCase(),
        email: r.email.trim().toLowerCase(),
        full_name: r.full_name.trim(),
        department: r.department.trim() || 'General',
        year_of_study: r.year_of_study.trim() || '1st Year',
        phone: r.phone.trim() || null,
        is_active: r.is_active,
        updated_at: new Date().toISOString(),
      })),
      { onConflict: 'roll_number' }
    );
    if (upErr) {
      showToast('Student import failed', upErr.message, 'error');
      return { success: false, imported: 0, message: upErr.message };
    }
    await refreshAll();
    showToast('Students Imported', `${rows.length} student record(s) synced to Supabase.`, 'success');
    return { success: true, imported: rows.length };
  };

  const bulkImportBooks = async (rows: BookImportPayload[]) => {
    if (rows.length === 0) return { success: false, imported: 0, message: 'No valid rows to import.' };
    let imported = 0;
    const errors: string[] = [];

    for (const row of rows) {
      const { data: upserted, error: upErr } = await supabase
        .from('books')
        .upsert(
          {
            title: row.title,
            author: row.author,
            isbn: row.isbn,
            category: row.category,
            edition: row.edition,
            publisher: row.publisher,
            publication_year: row.publication_year,
            rack_number: row.rack_number,
            location: row.location,
            description: row.description,
            cover_url: row.cover_url,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'isbn' }
        )
        .select('id')
        .single();

      if (upErr || !upserted) {
        errors.push(`${row.isbn}: ${upErr?.message || 'Failed'}`);
        continue;
      }

      const { error: syncErr } = await supabase.rpc('admin_sync_book_copies', {
        p_book_id: upserted.id,
        p_desired_total: row.total_copies,
      });

      if (syncErr) {
        errors.push(`${row.isbn} copies: ${syncErr.message}`);
        continue;
      }

      imported++;
    }

    await refreshAll();
    if (errors.length > 0) {
      const msg = `Imported ${imported}/${rows.length}. Errors: ${errors.slice(0, 3).join('; ')}`;
      showToast('Partial Import', msg, 'info');
      return { success: imported > 0, imported, message: msg };
    }

    showToast('Books Imported', `${imported} book title(s) and copies synced to Supabase.`, 'success');
    return { success: true, imported };
  };

  const requestBook = async (bookId: string, notes?: string): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('student_create_book_request', {
      p_book_id: bookId,
      p_notes: notes || null,
    });
    if (rpcErr) {
      showToast('Request Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Book Request Submitted', 'The librarian will review and issue your copy shortly.', 'success');
    return { success: true };
  };

  const cancelBookRequest = async (requestId: string): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('student_cancel_book_request', {
      p_request_id: requestId,
    });
    if (rpcErr) {
      showToast('Cancel Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Request Cancelled', 'Your pending book request was cancelled.', 'info');
    return { success: true };
  };

  const approveAndIssueRequest = async (requestId: string, copyId?: string, dueDays = 14): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('approve_and_issue_request', {
      p_request_id: requestId,
      p_copy_id: copyId || null,
      p_due_days: dueDays,
    });
    if (rpcErr) {
      showToast('Issue Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Book Issued!', `Request approved and copy issued for ${dueDays} days.`, 'success');
    return { success: true };
  };

  const rejectBookRequest = async (requestId: string, reason: string): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('reject_borrow_request', {
      p_request_id: requestId,
      p_reason: reason,
    });
    if (rpcErr) {
      showToast('Reject Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Request Rejected', 'Student has been notified via request status.', 'info');
    return { success: true };
  };

  const directIssueBook = async (
    studentId: string,
    bookId: string,
    copyId?: string,
    dueDays = 14,
    notes?: string
  ): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('direct_issue_book', {
      p_student_id: studentId,
      p_book_id: bookId,
      p_copy_id: copyId || null,
      p_due_days: dueDays,
      p_notes: notes || null,
    });
    if (rpcErr) {
      showToast('Direct Issue Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Book Issued!', `Physical copy issued for ${dueDays} days.`, 'success');
    return { success: true };
  };

  const returnBook = async (
    borrowRecordId: string,
    condition: BookCopyCondition = 'good',
    notes?: string
  ): Promise<OpResult> => {
    const { data, error: rpcErr } = await supabase.rpc('record_book_return', {
      p_borrow_record_id: borrowRecordId,
      p_condition: condition,
      p_notes: notes || null,
    });
    if (rpcErr) {
      showToast('Return Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    const fineAmount = Number((data as { fine_amount?: number })?.fine_amount ?? 0);
    const overdueDays = Number((data as { overdue_days?: number })?.overdue_days ?? 0);
    if (fineAmount > 0) {
      showToast(
        'Book Returned (Overdue Fine Logged)',
        `Returned ${overdueDays} day(s) late. Fine of ₹${fineAmount} recorded automatically.`,
        'info'
      );
    } else {
      showToast('Book Returned', 'Copy is now back on the shelf and available.', 'success');
    }
    return { success: true };
  };

  const syncOverdueFines = async () => {
    if (!isSupabaseConfigured || !user) return;
    await supabase.rpc('sync_overdue_fines');
    await refreshAll();
  };

  const payFine = async (
    fineId: string,
    amountPaid: number,
    method: PaymentMethod,
    remarks?: string
  ): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('admin_record_fine_payment', {
      p_fine_id: fineId,
      p_amount: amountPaid,
      p_method: method,
      p_remarks: remarks || null,
    });
    if (rpcErr) {
      showToast('Payment Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Payment Recorded', `₹${amountPaid} received via ${method}.`, 'success');
    return { success: true };
  };

  const waiveFine = async (fineId: string, amountWaived: number, remarks: string): Promise<OpResult> => {
    const { error: rpcErr } = await supabase.rpc('admin_waive_fine', {
      p_fine_id: fineId,
      p_amount: amountWaived,
      p_remarks: remarks,
    });
    if (rpcErr) {
      showToast('Waiver Failed', rpcErr.message, 'error');
      return { success: false, message: rpcErr.message };
    }
    await refreshAll();
    showToast('Fine Waived', `Waived ₹${amountWaived}.`, 'info');
    return { success: true };
  };

  const updateFineSettings = async (newSettings: Partial<FineSettings>): Promise<OpResult> => {
    if (!fineSettings.id || fineSettings.id === 'default') {
      return { success: false, message: 'Fine settings row not found in Supabase.' };
    }
    const { error: upErr } = await supabase
      .from('fine_settings')
      .update({
        fine_per_day: newSettings.fine_per_day ?? fineSettings.fine_per_day,
        max_fine_amount: newSettings.max_fine_amount ?? fineSettings.max_fine_amount,
        grace_period_days: newSettings.grace_period_days ?? fineSettings.grace_period_days,
        updated_at: new Date().toISOString(),
      })
      .eq('id', fineSettings.id);
    if (upErr) {
      showToast('Settings Update Failed', upErr.message, 'error');
      return { success: false, message: upErr.message };
    }
    await refreshAll();
    showToast('Fine Settings Saved', 'Updated overdue fine rules successfully.', 'success');
    return { success: true };
  };

  const studentStats: StudentDashboardStats = useMemo(() => {
    if (!user) {
      return { currentlyBorrowed: 0, pendingRequests: 0, dueSoon: 0, overdue: 0, totalBorrowed: 0, pendingFineTotal: 0 };
    }
    const myBorrows = borrowRecords.filter(r => r.student_id === user.id);
    const active = myBorrows.filter(r => r.status !== 'returned');
    const pendingRequests = borrowRequests.filter(
      r => r.student_id === user.id && (r.status === 'pending' || r.status === 'approved')
    ).length;

    let dueSoon = 0;
    let overdue = 0;
    active.forEach(r => {
      const daysLeft = getRemainingDays(r.due_date);
      if (daysLeft < 0) overdue++;
      else if (daysLeft <= 3) dueSoon++;
    });

    const pendingFineTotal = fines
      .filter(f => f.student_id === user.id && (f.fine_status === 'Pending' || f.fine_status === 'Partially Paid'))
      .reduce((acc, f) => acc + Math.max(0, f.final_amount - f.paid_amount), 0);

    return {
      currentlyBorrowed: active.length,
      pendingRequests,
      dueSoon,
      overdue,
      totalBorrowed: myBorrows.length,
      pendingFineTotal,
    };
  }, [user, borrowRecords, borrowRequests, fines]);

  const adminStats: AdminDashboardStats = useMemo(() => {
    const totalBooks = books.length;
    const totalCopies = books.reduce((acc, b) => acc + b.total_copies, 0);
    const availableCopies = books.reduce((acc, b) => acc + b.available_copies, 0);
    const active = borrowRecords.filter(r => r.status !== 'returned');
    const returned = borrowRecords.filter(r => r.status === 'returned').length;
    const overdue = active.filter(r => getRemainingDays(r.due_date) < 0).length;
    const pendingRequests = borrowRequests.filter(r => r.status === 'pending' || r.status === 'approved').length;

    const totalPendingFine = fines
      .filter(f => f.fine_status === 'Pending' || f.fine_status === 'Partially Paid')
      .reduce((acc, f) => acc + Math.max(0, f.final_amount - f.paid_amount), 0);
    const totalPaidFine = fines.reduce((acc, f) => acc + f.paid_amount, 0);
    const totalWaivedFine = fines.reduce((acc, f) => acc + f.waived_amount, 0);
    const pendingStudentsSet = new Set(
      fines
        .filter(
          f =>
            (f.fine_status === 'Pending' || f.fine_status === 'Partially Paid') &&
            f.final_amount - f.paid_amount > 0
        )
        .map(f => f.student_id)
    );

    return {
      totalBooks,
      totalCopies,
      availableCopies,
      currentlyBorrowed: active.length,
      pendingRequests,
      returned,
      overdue,
      totalStudents: Math.max(studentRoster.length, students.length),
      totalPendingFine,
      totalPaidFine,
      totalWaivedFine,
      studentsWithPendingFine: pendingStudentsSet.size,
      totalFineCollected: totalPaidFine,
    };
  }, [books, borrowRecords, borrowRequests, fines, studentRoster.length, students.length]);

  return (
    <LibraryContext.Provider
      value={{
        books,
        bookCopies,
        borrowRequests,
        borrowRecords,
        fines,
        fineSettings,
        students,
        studentRoster,
        loading,
        error,
        toastMessage,
        showToast,
        refreshAll,
        uploadBookCover,
        addBook,
        updateBook,
        deleteBook,
        syncBookCopiesCount,
        addBookCopy,
        updateBookCopy,
        deleteBookCopy,
        addRosterStudent,
        updateRosterStudent,
        deleteRosterStudent,
        bulkImportStudents,
        bulkImportBooks,
        requestBook,
        cancelBookRequest,
        approveAndIssueRequest,
        rejectBookRequest,
        directIssueBook,
        returnBook,
        syncOverdueFines,
        payFine,
        waiveFine,
        updateFineSettings,
        studentStats,
        adminStats,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error('useLibrary must be used within a LibraryProvider');
  return ctx;
};
