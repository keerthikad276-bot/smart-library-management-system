import React, { useState, useMemo } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatDate } from '../../lib/utils';
import { BookOpen, Search, RotateCcw } from 'lucide-react';
import { SAMPLE_STUDENTS } from '../../lib/mockData';

export const BorrowingRecords: React.FC = () => {
  const { borrowRecords, books, returnBook } = useLibrary();
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [returningId, setReturningId] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    return borrowRecords.filter(record => {
      const book = books.find(b => b.id === record.book_id) || record.book;
      const student = SAMPLE_STUDENTS.find(s => s.id === record.student_id) || record.student;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        book?.title.toLowerCase().includes(q) ||
        student?.full_name.toLowerCase().includes(q) ||
        student?.email.toLowerCase().includes(q);

      let matchesStatus = true;
      if (filterStatus === 'Active') matchesStatus = record.status === 'borrowed';
      else if (filterStatus === 'Returned') matchesStatus = record.status === 'returned';
      else if (filterStatus === 'Overdue') matchesStatus = record.status === 'overdue';

      return matchesSearch && matchesStatus;
    });
  }, [borrowRecords, books, searchQuery, filterStatus]);

  const handleManualReturn = async (id: string) => {
    setReturningId(id);
    await returnBook(id);
    setReturningId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">System Borrowing Transactions Log</h1>
        <p className="text-xs text-slate-400 mt-1">
          Monitor all student loans, active issues, return dates, and execute manual return overrides.
        </p>
      </div>

      {/* Control Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by student name, email, or book title..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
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

      {/* Records Table */}
      {filteredRecords.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No borrowing records found</h3>
          <p className="text-xs text-slate-400">Try changing your search parameters.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Student Name & Email</th>
                <th className="py-3.5 px-4 font-semibold">Book Title</th>
                <th className="py-3.5 px-4 font-semibold">Borrow Date</th>
                <th className="py-3.5 px-4 font-semibold">Due Date</th>
                <th className="py-3.5 px-4 font-semibold">Return Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold text-right">Librarian Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredRecords.map(record => {
                const book = books.find(b => b.id === record.book_id) || record.book;
                const student = SAMPLE_STUDENTS.find(s => s.id === record.student_id) || record.student;

                return (
                  <tr key={record.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div>
                        <span className="font-bold text-white block">{student?.full_name || 'Student'}</span>
                        <span className="text-[11px] text-slate-400">{student?.email}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-200">
                      {book?.title || 'Book Title'}
                    </td>
                    <td className="py-3.5 px-4">{formatDate(record.borrow_date)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-200">{formatDate(record.due_date)}</td>
                    <td className="py-3.5 px-4">{record.return_date ? formatDate(record.return_date) : 'Active Loan'}</td>
                    <td className="py-3.5 px-4">
                      <Badge status={record.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {record.status !== 'returned' && (
                        <button
                          onClick={() => handleManualReturn(record.id)}
                          disabled={returningId === record.id}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-xs transition-colors inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{returningId === record.id ? 'Updating...' : 'Mark Returned'}</span>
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
  );
};
