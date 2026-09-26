import React, { useState, useEffect } from 'react';
import type { Book } from '../../types';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';
import { getBookCoverUrl } from '../../lib/utils';
import { Plus, Edit2 } from 'lucide-react';

interface BookFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBook?: Book | null;
}

export const BookFormModal: React.FC<BookFormModalProps> = ({ isOpen, onClose, initialBook }) => {
  const { addBook, updateBook } = useLibrary();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [description, setDescription] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publicationYear, setPublicationYear] = useState<number>(new Date().getFullYear());
  const [totalCopies, setTotalCopies] = useState<number>(5);
  const [availableCopies, setAvailableCopies] = useState<number>(5);
  const [coverUrl, setCoverUrl] = useState('');
  const [location, setLocation] = useState('Shelf A-101 (CS & IT Dept)');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialBook) {
      setTitle(initialBook.title);
      setAuthor(initialBook.author);
      setIsbn(initialBook.isbn);
      setCategory(initialBook.category);
      setDescription(initialBook.description || '');
      setPublisher(initialBook.publisher || '');
      setPublicationYear(initialBook.publication_year || new Date().getFullYear());
      setTotalCopies(initialBook.total_copies);
      setAvailableCopies(initialBook.available_copies);
      setCoverUrl(initialBook.cover_url || '');
      setLocation(initialBook.location || 'General Shelf');
    } else {
      setTitle('');
      setAuthor('');
      setIsbn('');
      setCategory('Computer Science');
      setDescription('');
      setPublisher('');
      setPublicationYear(new Date().getFullYear());
      setTotalCopies(5);
      setAvailableCopies(5);
      setCoverUrl('');
      setLocation('Shelf A-101 (CS & IT Dept)');
    }
  }, [initialBook, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim() || !isbn.trim()) {
      setErrorMsg('Title, Author, and ISBN are required fields.');
      return;
    }

    if (totalCopies < 0 || availableCopies < 0 || availableCopies > totalCopies) {
      setErrorMsg('Available copies cannot exceed total copies.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const computedCover = getBookCoverUrl(title, category, coverUrl);

    if (initialBook) {
      await updateBook(initialBook.id, {
        title,
        author,
        isbn,
        category,
        description,
        publisher,
        publication_year: publicationYear,
        total_copies: totalCopies,
        available_copies: availableCopies,
        cover_url: computedCover,
        location
      });
    } else {
      await addBook({
        title,
        author,
        isbn,
        category,
        description,
        publisher,
        publication_year: publicationYear,
        total_copies: totalCopies,
        available_copies: availableCopies,
        cover_url: computedCover,
        location
      });
    }

    setLoading(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialBook ? 'Edit Book Information' : 'Add New Book to Inventory'}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">Book Title *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Clean Code"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Author Name(s) *</label>
            <input
              type="text"
              value={author}
              onChange={e => setAuthor(e.target.value)}
              placeholder="e.g. Robert C. Martin"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">ISBN Number *</label>
            <input
              type="text"
              value={isbn}
              onChange={e => setIsbn(e.target.value)}
              placeholder="978-0132350884"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500 font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Category / Department</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500"
            >
              <option value="Computer Science">Computer Science</option>
              <option value="Physics">Physics</option>
              <option value="Artificial Intelligence">Artificial Intelligence</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Literature">Literature</option>
              <option value="Electronics">Electronics</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Shelf Location Tag</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Shelf A-101 (CS Wing)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Publisher</label>
            <input
              type="text"
              value={publisher}
              onChange={e => setPublisher(e.target.value)}
              placeholder="e.g. Pearson / MIT Press"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Publication Year</label>
            <input
              type="number"
              value={publicationYear}
              onChange={e => setPublicationYear(parseInt(e.target.value) || 2024)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Total Inventory Copies *</label>
            <input
              type="number"
              min={1}
              value={totalCopies}
              onChange={e => {
                const val = parseInt(e.target.value) || 1;
                setTotalCopies(val);
                if (availableCopies > val) setAvailableCopies(val);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500 font-bold text-emerald-400"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Available Shelf Copies *</label>
            <input
              type="number"
              min={0}
              max={totalCopies}
              value={availableCopies}
              onChange={e => setAvailableCopies(parseInt(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500 font-bold text-sky-400"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">Cover Image URL (Optional)</label>
            <input
              type="url"
              value={coverUrl}
              onChange={e => setCoverUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">Description / Summary</label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Provide a detailed book description..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-bold text-xs transition-colors shadow-lg flex items-center gap-1.5"
          >
            {initialBook ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{loading ? 'Saving Changes...' : initialBook ? 'Update Book' : 'Add to Inventory'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
