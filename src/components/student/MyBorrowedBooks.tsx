import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { BookOpen, Calendar, Clock, MapPin, RotateCcw, AlertTriangle } from 'lucide-react';
import { formatDate, getRemainingDays, formatCurrency } from '../../lib/utils';
import type { BorrowRecord } from '../../types';

export const MyBorrowedBooks: React.FC = () => {
  const { user } = useAuth();
  const { borrowRecords, books, returnBook, fineSettings } = useLibrary();

  const [selectedRecord, setSelectedRecord] = useState<BorrowRecord | null>(null);
  const [loading, setLoading] = useState(false);

  // Active records for current student
  const myActiveLoans = borrowRecords.filter(
    r => r.student_id === user?.id && r.status !== 'returned'
  );

  const handleReturnConfirm = async () => {
    if (!selectedRecord) return;
    setLoading(true);
    await returnBook(selectedRecord.id);
    setLoading(false);
    setSelectedRecord(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">My Active Borrowed Books</h1>
        <p className="text-xs text-slate-400 mt-1">
          Monitor your active book loans, check due dates, and initiate book returns.
        </p>
      </div>

      {myActiveLoans.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Active Borrowed Books</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            You currently have zero active book loans. Visit the catalog to search and borrow textbooks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {myActiveLoans.map(record => {
            const book = books.find(b => b.id === record.book_id) || record.book;
            const remainingDays = getRemainingDays(record.due_date);
            const isOverdue = remainingDays < 0;
            const overdueDays = isOverdue ? Math.abs(remainingDays) : 0;
            const estimatedFine = overdueDays * fineSettings.fine_per_day;

            return (
              <div
                key={record.id}
                className="flex flex-col justify-between rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4 hover:border-slate-700 transition-all shadow-lg"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-white line-clamp-2">{book?.title || 'Book Title'}</h3>
                    <Badge status={isOverdue ? 'overdue' : 'borrowed'} size="sm" />
                  </div>

                  <p className="text-xs text-slate-400">by {book?.author || 'Unknown'}</p>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-library-400" />
                        <span>Borrowed Date:</span>
                      </span>
                      <span className="text-slate-200 font-medium">{formatDate(record.borrow_date)}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <span>Due Date:</span>
                      </span>
                      <span className="text-slate-200 font-semibold">{formatDate(record.due_date)}</span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Return Shelf:</span>
                      </span>
                      <span className="text-slate-200 truncate max-w-[130px]">{book?.location}</span>
                    </div>
                  </div>
                </div>

                {/* Countdown & Fine Notice */}
                <div className="space-y-3 pt-2 border-t border-slate-800/80">
                  <div
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                      isOverdue
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        : remainingDays <= 3
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    <span>{isOverdue ? 'Overdue Status:' : 'Time Left:'}</span>
                    <span>
                      {isOverdue
                        ? `${overdueDays} days late (Fine: ${formatCurrency(estimatedFine)})`
                        : `${remainingDays} days remaining`}
                    </span>
                  </div>

                  <button
                    onClick={() => setSelectedRecord(record)}
                    className="w-full py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-md"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Return Book to Library</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Return Confirmation Modal */}
      {selectedRecord && (
        <Modal
          isOpen={Boolean(selectedRecord)}
          onClose={() => setSelectedRecord(null)}
          title="Confirm Book Return"
        >
          {(() => {
            const b = books.find(item => item.id === selectedRecord.book_id) || selectedRecord.book;
            const remaining = getRemainingDays(selectedRecord.due_date);
            const isLate = remaining < 0;
            const lateDays = isLate ? Math.abs(remaining) : 0;
            const fineVal = lateDays * fineSettings.fine_per_day;

            return (
              <div className="space-y-4">
                <p className="text-xs text-slate-300">
                  Are you sure you want to return <strong className="text-white">"{b?.title}"</strong> to the college library counter?
                </p>

                {isLate && (
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                    <div className="flex items-center gap-2 font-bold text-amber-200">
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <span>Overdue Notice</span>
                    </div>
                    <p>
                      This return is {lateDays} days past due date. An overdue fine of{' '}
                      <strong className="text-white font-mono">{formatCurrency(fineVal)}</strong> will be added to your student fine account.
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-3 pt-3">
                  <button
                    onClick={() => setSelectedRecord(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReturnConfirm}
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-bold text-xs transition-colors shadow-lg"
                  >
                    {loading ? 'Processing Return...' : 'Confirm Return'}
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
};
