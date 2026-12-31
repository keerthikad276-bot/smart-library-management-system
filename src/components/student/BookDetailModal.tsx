import React, { useState } from 'react';
import type { Book } from '../../types';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { useLibrary } from '../../context/LibraryContext';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, MapPin, Bookmark, Send } from 'lucide-react';

interface BookDetailModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({ book, isOpen, onClose }) => {
  const { user } = useAuth();
  const { requestBook, borrowRecords, borrowRequests, fineSettings } = useLibrary();
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!book) return null;

  const existingActiveLoan = user
    ? borrowRecords.find(r => r.student_id === user.id && r.book_id === book.id && r.status !== 'returned')
    : null;

  const existingPendingReq = user
    ? borrowRequests.find(
        r =>
          r.student_id === user.id &&
          r.book_id === book.id &&
          (r.status === 'pending' || r.status === 'approved')
      )
    : null;

  const isAvailable = book.available_copies > 0;

  const handleRequest = async () => {
    setLoading(true);
    setErrorMsg('');
    const res = await requestBook(book.id, notes);
    setLoading(false);

    if (res.success) {
      setNotes('');
      onClose();
    } else {
      setErrorMsg(res.message || 'Could not submit request.');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Book Details & Availability" maxWidth="lg">
      <div className="space-y-5">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-full sm:w-44 h-60 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0">
            <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
          </div>

          <div className="space-y-4 flex-1">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge status={book.category} size="sm" />
                <Badge status={isAvailable ? 'Available' : 'Unavailable'} size="sm" />
              </div>
              <h2 className="text-xl font-bold text-white leading-snug">{book.title}</h2>
              <p className="text-sm text-slate-300 mt-1">
                by <span className="font-semibold text-white">{book.author}</span>
              </p>
              <p className="text-xs text-library-300 font-medium mt-0.5">
                {book.edition || '1st Edition'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-library-500/10 border border-library-500/30 flex items-center justify-between text-xs text-library-300 gap-2">
              <span className="flex items-center gap-2 font-medium">
                <MapPin className="w-4 h-4 text-library-400 shrink-0" />
                <span>Rack / Shelf Location</span>
              </span>
              <span className="font-bold font-mono text-white bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
                {book.rack_number || book.location}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">ISBN Number</span>
                <span className="font-mono text-slate-200 font-semibold">{book.isbn}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Edition</span>
                <span className="text-slate-200 font-semibold">{book.edition || '1st Edition'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Publisher & Year</span>
                <span className="text-slate-200 font-semibold">
                  {book.publisher || 'N/A'} ({book.publication_year || 'N/A'})
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Available Copies</span>
                <span className={`font-bold ${isAvailable ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {book.available_copies} of {book.total_copies}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Summary</h4>
              <p className="text-xs text-slate-300 leading-relaxed max-h-28 overflow-y-auto pr-1">
                {book.description || 'No description provided for this title.'}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-library-400 shrink-0" />
            <span>
              Standard loan: <strong>14 Days</strong>. Overdue fine:{' '}
              <strong>₹{fineSettings.fine_per_day}/day</strong>. Requests are reviewed and issued at the library counter.
            </span>
          </div>

          {existingActiveLoan ? (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs font-medium flex items-center justify-between">
              <span>You currently have this book issued.</span>
              <Badge status={existingActiveLoan.status} size="sm" />
            </div>
          ) : existingPendingReq ? (
            <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-200 text-xs font-medium flex items-center justify-between">
              <span>You already have an active request for this book.</span>
              <Badge status={existingPendingReq.status} size="sm" />
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional note for librarian (e.g. pickup time)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
              />
              <button
                onClick={handleRequest}
                disabled={loading || !isAvailable}
                className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  isAvailable
                    ? 'bg-library-600 hover:bg-library-500 text-white shadow-lg shadow-library-600/25'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                }`}
              >
                {isAvailable ? <Send className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                <span>
                  {loading
                    ? 'Submitting Request...'
                    : isAvailable
                    ? 'Request Book Online'
                    : 'Currently Unavailable (0 Copies)'}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
