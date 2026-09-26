import React, { useState } from 'react';
import type { Book } from '../../types';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { useLibrary } from '../../context/LibraryContext';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, MapPin, Bookmark } from 'lucide-react';

interface BookDetailModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenAuth: (view: 'login' | 'register') => void;
}

export const BookDetailModal: React.FC<BookDetailModalProps> = ({ book, isOpen, onClose, onOpenAuth }) => {
  const { user } = useAuth();
  const { borrowBook, borrowRecords } = useLibrary();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!book) return null;

  // Check if current student already borrowed this book
  const existingActiveLoan = user
    ? borrowRecords.find(r => r.student_id === user.id && r.book_id === book.id && r.status !== 'returned')
    : null;

  const handleBorrow = async () => {
    if (!user) {
      onClose();
      onOpenAuth('login');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const res = await borrowBook(book.id);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.message || 'Could not borrow book');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Book Information & Location" maxWidth="lg">
      <div className="space-y-6">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-6">
          {/* Cover Preview */}
          <div className="w-full sm:w-48 h-64 rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shrink-0">
            <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" />
          </div>

          {/* Book Information */}
          <div className="space-y-4 flex-1">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge status={book.category} size="sm" />
                <Badge status={book.available_copies > 0 ? 'Available' : 'borrowed'} size="sm" />
              </div>
              <h2 className="text-xl font-bold text-white leading-snug">{book.title}</h2>
              <p className="text-sm text-slate-300 mt-1">by <span className="font-semibold text-white">{book.author}</span></p>
            </div>

            {/* Shelf Location Tag */}
            <div className="p-3 rounded-xl bg-library-500/10 border border-library-500/30 flex items-center justify-between text-xs text-library-300">
              <span className="flex items-center gap-2 font-medium">
                <MapPin className="w-4 h-4 text-library-400" />
                <span>Physical Location in Library:</span>
              </span>
              <span className="font-bold text-white bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
                {book.location}
              </span>
            </div>

            {/* Quick Specs Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">ISBN Number</span>
                <span className="font-mono text-slate-200 font-semibold">{book.isbn}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Publisher</span>
                <span className="text-slate-200 font-semibold">{book.publisher || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Publication Year</span>
                <span className="text-slate-200 font-semibold">{book.publication_year || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Total / Available</span>
                <span className="text-emerald-400 font-bold">{book.available_copies} of {book.total_copies} available</span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">Book Summary</h4>
              <p className="text-xs text-slate-300 leading-relaxed max-h-32 overflow-y-auto pr-1">
                {book.description || 'No description available for this volume.'}
              </p>
            </div>
          </div>
        </div>

        {/* Loan Conditions & Borrow CTA */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-library-400" />
            <span>Standard borrowing period is <strong>14 Days</strong>. Overdue fines accrue at <strong>₹5.00/day</strong>.</span>
          </div>

          {existingActiveLoan ? (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs font-medium flex items-center justify-between">
              <span>You currently have an active loan for this book.</span>
              <Badge status={existingActiveLoan.status} size="sm" />
            </div>
          ) : (
            <button
              onClick={handleBorrow}
              disabled={loading || book.available_copies <= 0}
              className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                book.available_copies > 0
                  ? 'bg-library-600 hover:bg-library-500 text-white shadow-lg shadow-library-600/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>
                {loading
                  ? 'Processing Borrow Request...'
                  : book.available_copies > 0
                  ? 'Borrow Book Now (14 Days)'
                  : 'Out of Stock (0 Copies Available)'}
              </span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
