import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { BookOpen, Calendar, Clock, MapPin, XCircle, Inbox } from 'lucide-react';
import {
  formatDate,
  formatDateTime,
  getRemainingDays,
  calculateOverdueDays,
  calculateFineAmount,
  formatCurrency,
} from '../../lib/utils';

export const MyBorrowedBooks: React.FC = () => {
  const { user } = useAuth();
  const { borrowRecords, borrowRequests, books, bookCopies, fineSettings, cancelBookRequest } =
    useLibrary();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const myActiveLoans = borrowRecords.filter(
    r => r.student_id === user?.id && r.status !== 'returned'
  );

  const myRequests = borrowRequests.filter(r => r.student_id === user?.id);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    await cancelBookRequest(id);
    setCancellingId(null);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Active Loans */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">My Borrowed Books & Requests</h1>
          <p className="text-xs text-slate-400 mt-1">
            Track issued copies, due dates, accrued overdue fines, and online book requests. Return books at the library counter.
          </p>
        </div>

        {myActiveLoans.length === 0 ? (
          <div className="p-10 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
            <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
            <h3 className="text-sm font-bold text-white">No Active Borrowed Books</h3>
            <p className="text-xs text-slate-400">Browse the catalog and submit a request to borrow books.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {myActiveLoans.map(record => {
              const book = books.find(b => b.id === record.book_id);
              const copy = bookCopies.find(c => c.id === record.copy_id);
              const remainingDays = getRemainingDays(record.due_date);
              const overdueDays = calculateOverdueDays(record.due_date, null, fineSettings.grace_period_days);
              const isOverdue = remainingDays < 0;
              const estimatedFine = calculateFineAmount(
                overdueDays,
                fineSettings.fine_per_day,
                fineSettings.max_fine_amount
              );

              return (
                <div
                  key={record.id}
                  className="flex flex-col justify-between rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4 shadow-lg"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-white line-clamp-2">{book?.title || 'Book'}</h3>
                      <Badge status={isOverdue ? 'overdue' : 'borrowed'} size="sm" />
                    </div>
                    <p className="text-xs text-slate-400">
                      {book?.author} • {book?.edition || '1st Ed'}
                    </p>

                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-library-400" />
                          Issued:
                        </span>
                        <span className="text-slate-200 font-medium">{formatDate(record.borrow_date)}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-400" />
                          Due Date:
                        </span>
                        <span className="text-slate-200 font-semibold">{formatDate(record.due_date)}</span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                          Rack / Copy:
                        </span>
                        <span className="text-slate-200 font-mono text-[11px]">
                          {book?.rack_number || 'Main'} {copy ? `(${copy.accession_number})` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                      isOverdue
                        ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                        : remainingDays <= 3
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    <span>{isOverdue ? 'Overdue:' : 'Time Left:'}</span>
                    <span>
                      {isOverdue
                        ? `${overdueDays}d late (${formatCurrency(estimatedFine)})`
                        : `${remainingDays} day(s) left`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Book Requests */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Inbox className="w-5 h-5 text-library-400" />
          <h2 className="text-lg font-bold text-white">My Online Book Requests ({myRequests.length})</h2>
        </div>

        {myRequests.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-400">
            You haven&apos;t submitted any book requests yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Requested</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Remarks</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {myRequests.map(req => {
                  const book = books.find(b => b.id === req.book_id);
                  return (
                    <tr key={req.id} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-bold text-white">
                        {book?.title || 'Book'}
                        <span className="block text-[10px] font-normal text-slate-400">
                          {book?.edition || '1st Ed'} • Rack: {book?.rack_number || book?.location}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{formatDateTime(req.requested_at)}</td>
                      <td className="py-3 px-4">
                        <Badge status={req.status} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-[11px] text-slate-400">
                        {req.rejection_reason || req.notes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {req.status === 'pending' && (
                          <button
                            onClick={() => handleCancel(req.id)}
                            disabled={cancellingId === req.id}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-rose-600/30 text-slate-200 hover:text-rose-200 text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{cancellingId === req.id ? 'Cancelling...' : 'Cancel'}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
