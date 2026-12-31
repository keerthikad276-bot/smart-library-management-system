import React, { useState, useMemo } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import type { StudentRosterEntry, UserProfile } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Search, Plus, Trash2, Users, CheckCircle2 } from 'lucide-react';

export const StudentRecords: React.FC = () => {
  const {
    students,
    studentRoster,
    borrowRecords,
    fines,
    books,
    addRosterStudent,
    updateRosterStudent,
    deleteRosterStudent,
  } = useLibrary();

  const [tab, setTab] = useState<'roster' | 'verified'>('roster');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectStudent, setInspectStudent] = useState<UserProfile | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);

  const [rollNumber, setRollNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [yearOfStudy, setYearOfStudy] = useState('1st Year');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return studentRoster.filter(
      s =>
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        s.roll_number.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [studentRoster, searchQuery]);

  const filteredVerified = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      s =>
        !q ||
        s.full_name.toLowerCase().includes(q) ||
        (s.roll_number || '').toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await addRosterStudent({
      roll_number: rollNumber,
      email,
      full_name: fullName,
      department,
      year_of_study: yearOfStudy,
      phone: phone || null,
      is_active: true,
    });
    setSaving(false);
    if (res.success) {
      setRollNumber('');
      setFullName('');
      setEmail('');
      setPhone('');
      setAddModalOpen(false);
    }
  };

  const toggleActive = async (entry: StudentRosterEntry) => {
    await updateRosterStudent(entry.id, { is_active: !entry.is_active });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Student Records & Roster</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage registered college students approved for OTP sign-in and inspect borrowing history & dues.
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Sub-tabs & Search */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 w-full sm:w-auto">
          <button
            onClick={() => setTab('roster')}
            className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'roster' ? 'bg-library-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            College Roster ({studentRoster.length})
          </button>
          <button
            onClick={() => setTab('verified')}
            className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'verified' ? 'bg-library-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Borrowing Profiles ({students.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search roll no, name, email, department..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>
      </div>

      {tab === 'roster' ? (
        filteredRoster.length === 0 ? (
          <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
            <Users className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="text-base font-bold text-white">No student roster records</h3>
            <p className="text-xs text-slate-400">Add students manually or import an Excel sheet from the Excel Import/Export tab.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Roll Number</th>
                  <th className="py-3.5 px-4">Student Name & Email</th>
                  <th className="py-3.5 px-4">Department / Year</th>
                  <th className="py-3.5 px-4">OTP Portal Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredRoster.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-800/40">
                    <td className="py-3.5 px-4 font-mono font-bold text-library-300">{entry.roll_number}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">{entry.full_name}</span>
                      <span className="text-[11px] text-slate-400">{entry.email}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="block text-slate-200">{entry.department}</span>
                      <span className="text-[10px] text-slate-500">{entry.year_of_study || '—'}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <Badge status={entry.is_active ? 'active' : 'inactive'} size="sm" />
                        {entry.linked_profile_id && (
                          <span className="text-[10px] text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => toggleActive(entry)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold"
                        >
                          {entry.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => deleteRosterStudent(entry.id)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white"
                          title="Remove from roster"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredVerified.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-2">
          <Users className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No verified student logins yet</h3>
          <p className="text-xs text-slate-400">
            Student borrowing profiles appear here automatically after their first OTP verification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVerified.map(student => {
            const studentBorrows = borrowRecords.filter(r => r.student_id === student.id);
            const activeLoans = studentBorrows.filter(r => r.status !== 'returned');
            const pendingFinesTotal = fines
              .filter(
                f =>
                  f.student_id === student.id &&
                  (f.fine_status === 'Pending' || f.fine_status === 'Partially Paid')
              )
              .reduce((acc, f) => acc + Math.max(0, f.final_amount - f.paid_amount), 0);

            return (
              <div
                key={student.id}
                onClick={() => setInspectStudent(student)}
                className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-library-500/40 transition-all cursor-pointer space-y-4 shadow-lg group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-library-600 to-indigo-500 text-white flex items-center justify-center font-bold text-lg shadow shrink-0">
                    {student.full_name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-library-300 truncate">
                      {student.full_name}
                    </h3>
                    <p className="text-[11px] font-mono text-library-300">{student.roll_number || 'N/A'}</p>
                    <p className="text-xs text-slate-400 truncate">{student.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-center text-xs">
                  <div className="p-2 rounded-lg bg-slate-950">
                    <span className="font-bold text-white block">{studentBorrows.length}</span>
                    <span className="text-[10px] text-slate-400">Borrowed</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950">
                    <span className="font-bold text-sky-400 block">{activeLoans.length}</span>
                    <span className="text-[10px] text-slate-400">Active</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950">
                    <span className="font-bold text-amber-400 block">{formatCurrency(pendingFinesTotal)}</span>
                    <span className="text-[10px] text-slate-400">Pending</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inspect Student History Modal */}
      {inspectStudent && (
        <Modal
          isOpen={Boolean(inspectStudent)}
          onClose={() => setInspectStudent(null)}
          title={`Borrowing Details: ${inspectStudent.full_name}`}
          subtitle={`${inspectStudent.roll_number || 'No Roll No'} • ${inspectStudent.email}`}
          maxWidth="lg"
        >
          {(() => {
            const history = borrowRecords.filter(r => r.student_id === inspectStudent.id);
            return (
              <div className="space-y-4 text-xs">
                {history.length === 0 ? (
                  <p className="text-slate-500 py-6 text-center">No borrowing history for this student.</p>
                ) : (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {history.map(rec => {
                      const book = books.find(b => b.id === rec.book_id);
                      return (
                        <div
                          key={rec.id}
                          className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                        >
                          <div>
                            <span className="font-bold text-white block">{book?.title || 'Book'}</span>
                            <span className="text-[11px] text-slate-400">
                              Issued: {formatDate(rec.borrow_date)} • Due: {formatDate(rec.due_date)}
                            </span>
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

      {/* Add Student Modal */}
      {addModalOpen && (
        <Modal
          isOpen={addModalOpen}
          onClose={() => setAddModalOpen(false)}
          title="Register Student to College Roster"
          subtitle="Students added here can sign in via Roll Number + Email OTP verification."
        >
          <form onSubmit={handleAddStudent} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Roll Number *</label>
                <input
                  type="text"
                  value={rollNumber}
                  onChange={e => setRollNumber(e.target.value.toUpperCase())}
                  placeholder="24CSE045"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Year of Study</label>
                <input
                  type="text"
                  value={yearOfStudy}
                  onChange={e => setYearOfStudy(e.target.value)}
                  placeholder="2nd Year"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Student Full Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-slate-300 font-medium mb-1">College Email ID *</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Department</label>
                <input
                  type="text"
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-medium mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98400 00000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-50 text-white font-bold"
              >
                {saving ? 'Adding...' : 'Add to Roster'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
