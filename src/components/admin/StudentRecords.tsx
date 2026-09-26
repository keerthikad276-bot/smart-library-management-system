import React, { useState, useMemo } from 'react';
import { SAMPLE_STUDENTS } from '../../lib/mockData';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import type { UserProfile } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Search } from 'lucide-react';

export const StudentRecords: React.FC = () => {
  const { borrowRecords, fines, books } = useLibrary();
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectStudent, setInspectStudent] = useState<UserProfile | null>(null);

  const filteredStudents = useMemo(() => {
    return SAMPLE_STUDENTS.filter(s => {
      const q = searchQuery.toLowerCase().trim();
      return !q || s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q);
    });
  }, [searchQuery]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Registered Student Records</h1>
        <p className="text-xs text-slate-400 mt-1">
          Search student accounts, view active book loans, and audit historical borrowing records.
        </p>
      </div>

      {/* Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search student by name or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>
      </div>

      {/* Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudents.map(student => {
          const studentBorrows = borrowRecords.filter(r => r.student_id === student.id);
          const activeLoans = studentBorrows.filter(r => r.status !== 'returned');
          const studentFines = fines.filter(f => f.student_id === student.id);
          const pendingFinesTotal = studentFines
            .filter(f => f.fine_status === 'Pending' || f.fine_status === 'Partially Paid')
            .reduce((acc, f) => acc + (f.final_amount - f.paid_amount), 0);

          return (
            <div
              key={student.id}
              onClick={() => setInspectStudent(student)}
              className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-library-500/40 transition-all cursor-pointer space-y-4 shadow-lg group"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-library-600 to-indigo-500 text-white flex items-center justify-center font-bold text-lg shadow">
                  {student.full_name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-library-300 transition-colors">
                    {student.full_name}
                  </h3>
                  <p className="text-xs text-slate-400">{student.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center text-xs">
                <div className="p-2 rounded-lg bg-slate-950">
                  <span className="font-bold text-white block">{studentBorrows.length}</span>
                  <span className="text-[10px] text-slate-400">Total Borrowed</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950">
                  <span className="font-bold text-sky-400 block">{activeLoans.length}</span>
                  <span className="text-[10px] text-slate-400">Active Loans</span>
                </div>
                <div className="p-2 rounded-lg bg-slate-950">
                  <span className="font-bold text-amber-400 block">{formatCurrency(pendingFinesTotal)}</span>
                  <span className="text-[10px] text-slate-400">Pending Fine</span>
                </div>
              </div>

              <button className="w-full py-2 rounded-xl bg-slate-800 group-hover:bg-library-600 text-slate-200 group-hover:text-white font-semibold text-xs transition-colors">
                View Full Student History
              </button>
            </div>
          );
        })}
      </div>

      {/* Inspect Student History Modal */}
      {inspectStudent && (
        <Modal
          isOpen={Boolean(inspectStudent)}
          onClose={() => setInspectStudent(null)}
          title={`Borrowing Records: ${inspectStudent.full_name}`}
          maxWidth="lg"
        >
          {(() => {
            const history = borrowRecords.filter(r => r.student_id === inspectStudent.id);
            return (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <span>Student Email: <strong className="text-white">{inspectStudent.email}</strong></span>
                  <Badge status="student" size="sm" />
                </div>

                <h4 className="font-bold text-slate-200 uppercase tracking-wider">Loan History ({history.length} Entries)</h4>
                {history.length === 0 ? (
                  <p className="text-slate-500 py-4 text-center">No loans logged for this student.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {history.map(rec => {
                      const book = books.find(b => b.id === rec.book_id) || rec.book;
                      return (
                        <div key={rec.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                          <div>
                            <span className="font-bold text-white block">{book?.title || 'Book Title'}</span>
                            <span className="text-[11px] text-slate-400">Due: {formatDate(rec.due_date)}</span>
                          </div>
                          <Badge status={rec.status} size="sm" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
};
