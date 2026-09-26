import React, { useState } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { formatDate, calculateOverdueDays, formatCurrency } from '../../lib/utils';
import { AlertTriangle, Mail, RotateCcw, ShieldAlert } from 'lucide-react';
import { SAMPLE_STUDENTS } from '../../lib/mockData';

export const OverdueManagement: React.FC = () => {
  const { borrowRecords, books, fineSettings, returnBook, showToast } = useLibrary();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  // Active overdue loans
  const overdueRecords = borrowRecords.filter(r => {
    if (r.status === 'returned') return false;
    return new Date(r.due_date).getTime() < Date.now();
  });

  const handleMarkReturned = async (id: string) => {
    setLoadingId(id);
    await returnBook(id);
    setLoadingId(null);
  };

  const handleSendReminder = (studentEmail: string, bookTitle: string) => {
    showToast(
      'Reminder Notification Triggered',
      `Overdue email notice queued to ${studentEmail} regarding "${bookTitle}".`,
      'info'
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Overdue Book Loans Tracker</h1>
        <p className="text-xs text-slate-400 mt-1">
          Track books past their return deadline, audit accrued fines, and contact students.
        </p>
      </div>

      {overdueRecords.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <ShieldAlert className="w-12 h-12 text-emerald-400 mx-auto" />
          <h3 className="text-base font-bold text-white">Zero Active Overdue Loans!</h3>
          <p className="text-xs text-slate-400">All issued books are currently within their 14-day loan timeframe.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-between text-xs text-rose-200">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <span>Attention Needed: {overdueRecords.length} overdue books accruing daily fines</span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Student Contact</th>
                  <th className="py-3.5 px-4 font-semibold">Book Title</th>
                  <th className="py-3.5 px-4 font-semibold">Due Date</th>
                  <th className="py-3.5 px-4 font-semibold">Days Overdue</th>
                  <th className="py-3.5 px-4 font-semibold">Accrued Fine (₹)</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {overdueRecords.map(record => {
                  const book = books.find(b => b.id === record.book_id) || record.book;
                  const student = SAMPLE_STUDENTS.find(s => s.id === record.student_id) || record.student;

                  const daysLate = calculateOverdueDays(record.due_date, null, fineSettings.grace_period_days);
                  const accruedFine = Math.min(daysLate * fineSettings.fine_per_day, fineSettings.max_fine_amount);

                  return (
                    <tr key={record.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-bold text-white block">{student?.full_name || 'Student'}</span>
                          <span className="text-[11px] text-slate-400">{student?.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-200">
                        {book?.title || 'Overdue Book'}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-rose-400">{formatDate(record.due_date)}</td>
                      <td className="py-3.5 px-4 font-bold text-amber-400">{daysLate} Days Late</td>
                      <td className="py-3.5 px-4 font-mono font-bold text-rose-300">
                        {formatCurrency(accruedFine)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleSendReminder(student?.email || 'student@college.edu', book?.title || 'Book')}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-[11px] transition-colors inline-flex items-center gap-1"
                            title="Send Email Reminder"
                          >
                            <Mail className="w-3.5 h-3.5 text-sky-400" />
                            <span>Notify</span>
                          </button>

                          <button
                            onClick={() => handleMarkReturned(record.id)}
                            disabled={loadingId === record.id}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-[11px] transition-colors inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{loadingId === record.id ? 'Returning...' : 'Mark Returned'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
