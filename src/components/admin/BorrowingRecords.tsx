import React, { useState, useMemo } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { formatDate } from '../../lib/utils';
import { exportBorrowingHistoryExcel } from '../../lib/excel';
import type { BookCopyCondition, BorrowRecord } from '../../types';
import { BookOpen, Search, RotateCcw, Download } from 'lucide-react';

export const BorrowingRecords: React.FC = () => {
  const { borrowRecords, books, bookCopies, students, returnBook } = useLibrary();
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [returningRecord, setReturningRecord] = useState<BorrowRecord | null>(null);
  const [returnCondition, setReturnCondition] = useState<BookCopyCondition>('good');
  const [returnNotes, setReturnNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredRecords = useMemo(() => {
    return borrowRecords.filter(record => {
      const book = books.find(b => b.id === record.book_id) || record.book;
      const student = students.find(s => s.id === record.student_id) || record.student;
      const copy = bookCopies.find(c => c.id === record.copy_id);

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        book?.title.toLowerCase().includes(q) ||
        book?.isbn.toLowerCase().includes(q) ||
        copy?.accession_number.toLowerCase().includes(q) ||
        student?.full_name.toLowerCase().includes(q) ||
        (student?.roll_number || '').toLowerCase().includes(q) ||
        student?.email.toLowerCase().includes(q);

      let matchesStatus = true;
      if (filterStatus === 'Active') matchesStatus = record.status === 'borrowed';
      else if (filterStatus === 'Returned') matchesStatus = record.status === 'returned';
      else if (filterStatus === 'Overdue') matchesStatus = record.status === 'overdue';

      return matchesSearch && matchesStatus;
    });
  }, [borrowRecords, books, bookCopies, students, searchQuery, filterStatus]);

  const handleConfirmReturn = async () => {
    if (!returningRecord) return;
    setSubmitting(true);
    const res = await returnBook(returningRecord.id, returnCondition, returnNotes);
    setSubmitting(false);
    if (res.success) {
      setReturningRecord(null);
      setReturnCondition('good');
      setReturnNotes('');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Borrowing & Return Records</h1>
          <p className="text-xs text-slate-400 mt-1">
            Track issued physical copies, student roll numbers, issue/due dates, and record book returns.
          </p>
        </div>

        <button
          onClick={() => exportBorrowingHistoryExcel(filteredRecords, books, students, bookCopies)}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Export Excel</span>
        </button>
      </div>

      {/* Control Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search roll no, student, book, ISBN, copy..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {['All', 'Active', 'Returned', 'Overdue'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                filterStatus === st
                  ? 'bg-library-600 text-white border-library-500 shadow'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No borrowing records found</h3>
          <p className="text-xs text-slate-400">Issued books will appear here automatically.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Student (Roll No)</th>
                <th className="py-3.5 px-4 font-semibold">Book & Copy</th>
                <th className="py-3.5 px-4 font-semibold">Issue Date</th>
                <th className="py-3.5 px-4 font-semibold">Due Date</th>
                <th className="py-3.5 px-4 font-semibold">Return Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredRecords.map(record => {
                const book = books.find(b => b.id === record.book_id) || record.book;
                const student = students.find(s => s.id === record.student_id) || record.student;
                const copy = bookCopies.find(c => c.id === record.copy_id);

                return (
                  <tr key={record.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-white block">{student?.full_name || 'Student'}</span>
                        <span className="text-[11px] font-mono text-library-300 block">
                          {student?.roll_number || 'N/A'}
                        </span>
                        <span className="text-[10px] text-slate-500">{student?.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{book?.title || 'Book'}</div>
                      <div className="text-[10px] font-mono text-slate-400">
                        ISBN: {book?.isbn} {copy ? `• Copy: ${copy.accession_number}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{formatDate(record.borrow_date)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-200 whitespace-nowrap">
                      {formatDate(record.due_date)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {record.return_date ? formatDate(record.return_date) : 'Active'}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={record.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {record.status !== 'returned' && (
                        <button
                          onClick={() => {
                            setReturningRecord(record);
                            setReturnCondition('good');
                            setReturnNotes('');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Record Return</span>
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

      {returningRecord && (
        <Modal
          isOpen={Boolean(returningRecord)}
          onClose={() => setReturningRecord(null)}
          title="Record Book Return"
          subtitle="Available copies update automatically and overdue fines are calculated at ₹5/day."
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Copy Condition on Return</label>
              <select
                value={returnCondition}
                onChange={e => setReturnCondition(e.target.value as BookCopyCondition)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              >
                <option value="new">New</option>
                <option value="good">Good (return to shelf)</option>
                <option value="fair">Fair (return to shelf)</option>
                <option value="damaged">Damaged (move to maintenance)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Return Remarks (Optional)</label>
              <input
                type="text"
                value={returnNotes}
                onChange={e => setReturnNotes(e.target.value)}
                placeholder="Any condition or return note..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setReturningRecord(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReturn}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold"
              >
                {submitting ? 'Recording...' : 'Confirm Return'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
