import React, { useMemo, useState } from 'react';
import { BookPlus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';

interface DirectIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DirectIssueModal: React.FC<DirectIssueModalProps> = ({ isOpen, onClose }) => {
  const { students, books, bookCopies, directIssueBook } = useLibrary();

  const [studentId, setStudentId] = useState('');
  const [bookId, setBookId] = useState('');
  const [copyId, setCopyId] = useState('');
  const [dueDays, setDueDays] = useState(14);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const availableCopies = useMemo(() => {
    if (!bookId) return [];
    return bookCopies.filter(c => c.book_id === bookId && c.status === 'available');
  }, [bookId, bookCopies]);

  React.useEffect(() => {
    if (availableCopies.length > 0 && !availableCopies.some(c => c.id === copyId)) {
      setCopyId(availableCopies[0].id);
    } else if (availableCopies.length === 0) {
      setCopyId('');
    }
  }, [availableCopies, copyId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !bookId) return;
    setLoading(true);
    const res = await directIssueBook(studentId, bookId, copyId || undefined, dueDays, notes);
    setLoading(false);
    if (res.success) {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Issue Book Directly at Counter">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-slate-300 font-medium mb-1">Registered Student *</label>
          <select
            value={studentId}
            onChange={e => setStudentId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            required
          >
            <option value="">Select verified student...</option>
            {students.map(s => (
              <option key={s.id} value={s.id}>
                {s.roll_number || 'NO-ROLL'} — {s.full_name} ({s.email})
              </option>
            ))}
          </select>
          {students.length === 0 && (
            <p className="text-[11px] text-amber-400 mt-1">
              Students appear here after completing OTP sign-in at least once.
            </p>
          )}
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Book *</label>
          <select
            value={bookId}
            onChange={e => setBookId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
            required
          >
            <option value="">Select book...</option>
            {books
              .filter(b => b.available_copies > 0)
              .map(b => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.available_copies} avail.) — {b.isbn}
                </option>
              ))}
          </select>
        </div>

        {bookId && (
          <div>
            <label className="block text-slate-300 font-medium mb-1">Physical Copy</label>
            <select
              value={copyId}
              onChange={e => setCopyId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
            >
              {availableCopies.map(c => (
                <option key={c.id} value={c.id}>
                  {c.accession_number} — {c.condition.toUpperCase()}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-slate-300 font-medium mb-1">Loan Period (Days)</label>
          <input
            type="number"
            min={1}
            max={90}
            value={dueDays}
            onChange={e => setDueDays(Math.max(1, Math.min(90, parseInt(e.target.value, 10) || 14)))}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono"
          />
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Counter issue remark..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white"
          />
        </div>

        <div className="flex gap-3 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !studentId || !bookId}
            className="flex-1 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1.5"
          >
            <BookPlus className="w-4 h-4" />
            <span>{loading ? 'Issuing...' : 'Issue Copy'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
