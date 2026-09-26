import React, { useState, useMemo } from 'react';
import type { Book } from '../../types';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { BookFormModal } from './BookFormModal';
import { Modal } from '../ui/Modal';
import { Plus, Search, Edit2, Trash2, MapPin, Library } from 'lucide-react';

export const BookManagement: React.FC = () => {
  const { books, deleteBook, updateBook } = useLibrary();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  // Extract categories
  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(books.map(b => b.category)))];
  }, [books]);

  // Filter books
  const filteredBooks = useMemo(() => {
    return books.filter(b => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q);

      const matchesCat = selectedCategory === 'All' || b.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [books, searchQuery, selectedCategory]);

  const handleDeleteConfirm = async () => {
    if (!deletingBook) return;
    await deleteBook(deletingBook.id);
    setDeletingBook(null);
  };

  const handleAdjustCopies = async (book: Book, delta: number) => {
    const newTotal = Math.max(1, book.total_copies + delta);
    const newAvailable = Math.max(0, Math.min(newTotal, book.available_copies + delta));
    await updateBook(book.id, {
      total_copies: newTotal,
      available_copies: newAvailable
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Book Inventory Management</h1>
          <p className="text-xs text-slate-400 mt-1">
            Add new volumes, edit details, update copy quantities, and maintain shelf locations.
          </p>
        </div>

        <button
          onClick={() => { setEditingBook(null); setIsFormOpen(true); }}
          className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs transition-all shadow-lg flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Book</span>
        </button>
      </div>

      {/* Filter and Control Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search inventory by title, author, ISBN..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                selectedCategory === cat
                  ? 'bg-library-600 text-white border-library-500 shadow'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory CRUD Table */}
      {filteredBooks.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <Library className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No books match your criteria</h3>
          <p className="text-xs text-slate-400">Click "Add New Book" to insert a volume into the inventory.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Book Info</th>
                <th className="py-3.5 px-4 font-semibold">ISBN & Category</th>
                <th className="py-3.5 px-4 font-semibold">Shelf Location</th>
                <th className="py-3.5 px-4 font-semibold">Copies (Avail / Total)</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredBooks.map(book => (
                <tr key={book.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={book.cover_url}
                        alt={book.title}
                        className="w-10 h-14 object-cover rounded bg-slate-950 shrink-0"
                      />
                      <div>
                        <h4 className="font-bold text-white max-w-xs truncate">{book.title}</h4>
                        <p className="text-[11px] text-slate-400">by {book.author}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      <span className="font-mono text-slate-200 block">{book.isbn}</span>
                      <Badge status={book.category} size="sm" />
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-library-400 shrink-0" />
                      <span>{book.location}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-400">{book.available_copies}</span>
                      <span className="text-slate-500">/</span>
                      <span className="font-bold text-slate-200">{book.total_copies}</span>
                      
                      {/* Copy Adjuster Buttons */}
                      <div className="flex items-center gap-1 ml-2">
                        <button
                          onClick={() => handleAdjustCopies(book, -1)}
                          title="Reduce 1 copy"
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs"
                        >
                          -
                        </button>
                        <button
                          onClick={() => handleAdjustCopies(book, 1)}
                          title="Add 1 copy"
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => { setEditingBook(book); setIsFormOpen(true); }}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-library-600 text-slate-300 hover:text-white transition-colors"
                        title="Edit Book"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingBook(book)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-colors"
                        title="Delete Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Form Modal */}
      {isFormOpen && (
        <BookFormModal
          isOpen={isFormOpen}
          onClose={() => { setIsFormOpen(false); setEditingBook(null); }}
          initialBook={editingBook}
        />
      )}

      {/* Delete Confirm Modal */}
      {deletingBook && (
        <Modal
          isOpen={Boolean(deletingBook)}
          onClose={() => setDeletingBook(null)}
          title="Confirm Book Removal"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-300">
              Are you sure you want to remove <strong className="text-white">"{deletingBook.title}"</strong> from the library catalog? This action will remove all inventory records.
            </p>
            <div className="flex items-center gap-3 pt-3">
              <button
                onClick={() => setDeletingBook(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors shadow-lg"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
