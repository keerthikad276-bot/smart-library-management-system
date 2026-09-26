import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatDate } from '../../lib/utils';
import { History, Search } from 'lucide-react';

export const BorrowingHistory: React.FC = () => {
  const { user } = useAuth();
  const { borrowRecords, books } = useLibrary();
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const studentHistory = useMemo(() => {
    return borrowRecords.filter(r => r.student_id === user?.id);
  }, [borrowRecords, user]);

  const filteredLogs = useMemo(() => {
    return studentHistory.filter(record => {
      const book = books.find(b => b.id === record.book_id) || record.book;
      const title = book?.title.toLowerCase() || '';
      const matchesSearch = !searchQuery || title.includes(searchQuery.toLowerCase());
      
      let matchesStatus = true;
      if (filterStatus === 'Active') matchesStatus = record.status === 'borrowed';
      else if (filterStatus === 'Returned') matchesStatus = record.status === 'returned';
      else if (filterStatus === 'Overdue') matchesStatus = record.status === 'overdue';

      return matchesSearch && matchesStatus;
    });
  }, [studentHistory, books, searchQuery, filterStatus]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Complete Borrowing History</h1>
        <p className="text-xs text-slate-400 mt-1">
          Review your past and current library loans, issue dates, and return timestamps.
        </p>
      </div>

      {/* Control Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search history by book title..."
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

      {/* Table Log */}
      {filteredLogs.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <History className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No history records found</h3>
          <p className="text-xs text-slate-400">Try changing your search query or status filter.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Book Title</th>
                <th className="py-3.5 px-4 font-semibold">Borrowed Date</th>
                <th className="py-3.5 px-4 font-semibold">Due Date</th>
                <th className="py-3.5 px-4 font-semibold">Return Date</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredLogs.map(record => {
                const book = books.find(b => b.id === record.book_id) || record.book;

                return (
                  <tr key={record.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">
                      <div>
                        <span>{book?.title || 'Book Title'}</span>
                        <span className="block text-[11px] font-normal text-slate-400">ISBN: {book?.isbn}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{formatDate(record.borrow_date)}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-200">{formatDate(record.due_date)}</td>
                    <td className="py-3.5 px-4">{record.return_date ? formatDate(record.return_date) : 'Not Returned'}</td>
                    <td className="py-3.5 px-4">
                      <Badge status={record.status} size="sm" />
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
