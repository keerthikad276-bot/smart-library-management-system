import React, { useState, useMemo } from 'react';
import type { Book } from '../../types';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { BookFormModal } from './BookFormModal';
import { ManageCopiesModal } from './ManageCopiesModal';
import { Modal } from '../ui/Modal';
import { exportInventoryExcel } from '../../lib/excel';
import { Plus, Search, Edit2, Trash2, MapPin, Library, Layers, Download } from 'lucide-react';

export const BookManagement: React.FC = () => {
  const { books, bookCopies, deleteBook, syncBookCopiesCount } = useLibrary();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [copiesBook, setCopiesBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(books.map(b => b.category)))];
  }, [books]);

  const filteredBooks = useMemo(() => {
    return books.filter(b => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        (b.rack_number || '').toLowerCase().includes(q);
      const matchesCat = selectedCategory === 'All' || b.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [books, searchQuery, selectedCategory]);

  const handleDeleteConfirm = async () => {
    if (!deletingBook) return;
    await deleteBook(deletingBook.id);
    setDeletingBook(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Book Inventory Management</h1>
          <p className="text-xs text-slate-400 mt-1">
            Add volumes, upload cover photos, manage editions, rack numbers, and track individual physical copies.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => exportInventoryExcel(books, bookCopies)}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={() => {
              setEditingBook(null);
              setIsFormOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs shadow-lg flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Book</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search title, author, ISBN, rack..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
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

      {/* Table */}
      {filteredBooks.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <Library className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No books found</h3>
          <p className="text-xs text-slate-400">
            Click &ldquo;Add New Book&rdquo; or use the Excel Import tab to populate your college catalog.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Book & Edition</th>
                <th className="py-3.5 px-4 font-semibold">ISBN & Category</th>
                <th className="py-3.5 px-4 font-semibold">Rack Location</th>
                <th className="py-3.5 px-4 font-semibold">Availability</th>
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
                      <div className="min-w-0">
                        <h4 className="font-bold text-white max-w-xs truncate">{book.title}</h4>
                        <p className="text-[11px] text-slate-400 truncate max-w-xs">
                          by {book.author}
                        </p>
                        <p className="text-[10px] text-library-300 font-medium">
                          {book.edition || '1st Edition'}
                        </p>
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
                    <div className="space-y-0.5">
                      <span className="flex items-center gap-1 text-white font-mono font-semibold">
                        <MapPin className="w-3.5 h-3.5 text-library-400 shrink-0" />
                        {book.rack_number || book.location}
                      </span>
                      <span className="text-[10px] text-slate-500 block">{book.location}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          status={book.available_copies > 0 ? 'Available' : 'Unavailable'}
                          size="sm"
                        />
                        <span className="font-bold text-slate-200">
                          {book.available_copies}/{book.total_copies}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => syncBookCopiesCount(book.id, Math.max(0, book.total_copies - 1))}
                          title="Remove 1 available copy"
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center"
                        >
                          -
                        </button>
                        <button
                          onClick={() => syncBookCopiesCount(book.id, book.total_copies + 1)}
                          title="Add 1 copy"
                          className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold flex items-center justify-center"
                        >
                          +
                        </button>
                        <button
                          onClick={() => setCopiesBook(book)}
                          className="ml-1 px-2 py-0.5 rounded bg-library-500/15 hover:bg-library-500/25 text-library-300 border border-library-500/30 text-[10px] font-semibold inline-flex items-center gap-1"
                        >
                          <Layers className="w-3 h-3" />
                          Copies
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => {
                          setEditingBook(book);
                          setIsFormOpen(true);
                        }}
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

      {isFormOpen && (
        <BookFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingBook(null);
          }}
          initialBook={editingBook}
        />
      )}

      {copiesBook && (
        <ManageCopiesModal
          book={books.find(b => b.id === copiesBook.id) || copiesBook}
          isOpen={Boolean(copiesBook)}
          onClose={() => setCopiesBook(null)}
        />
      )}

      {deletingBook && (
        <Modal
          isOpen={Boolean(deletingBook)}
          onClose={() => setDeletingBook(null)}
          title="Confirm Book Removal"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-300">
              Remove <strong className="text-white">&ldquo;{deletingBook.title}&rdquo;</strong> and all its copy records from the catalog? Active borrowed books cannot be deleted.
            </p>
            <div className="flex items-center gap-3 pt-3">
              <button
                onClick={() => setDeletingBook(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold shadow-lg"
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
