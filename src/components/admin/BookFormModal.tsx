import React, { useState, useEffect, useRef } from 'react';
import type { Book } from '../../types';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';
import { getBookCoverUrl, validateCoverImageFile } from '../../lib/utils';
import { Plus, Edit2, Upload, Image as ImageIcon, X } from 'lucide-react';

interface BookFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBook?: Book | null;
}

const CATEGORIES = [
  'Computer Science',
  'Artificial Intelligence',
  'Data Science',
  'Electronics',
  'Electrical',
  'Mechanical',
  'Civil',
  'Physics',
  'Chemistry',
  'Mathematics',
  'Literature',
  'Management',
  'General',
];

export const BookFormModal: React.FC<BookFormModalProps> = ({ isOpen, onClose, initialBook }) => {
  const { addBook, updateBook, uploadBookCover } = useLibrary();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [edition, setEdition] = useState('1st Edition');
  const [description, setDescription] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publicationYear, setPublicationYear] = useState<number>(new Date().getFullYear());
  const [totalCopies, setTotalCopies] = useState<number>(3);
  const [coverUrl, setCoverUrl] = useState('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string>('');
  const [rackNumber, setRackNumber] = useState('RACK-A101');
  const [location, setLocation] = useState('Shelf A-101 (CS & IT Dept)');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setErrorMsg('');
    setCoverFile(null);
    if (initialBook) {
      setTitle(initialBook.title);
      setAuthor(initialBook.author);
      setIsbn(initialBook.isbn);
      setCategory(initialBook.category);
      setEdition(initialBook.edition || '1st Edition');
      setDescription(initialBook.description || '');
      setPublisher(initialBook.publisher || '');
      setPublicationYear(initialBook.publication_year || new Date().getFullYear());
      setTotalCopies(initialBook.total_copies);
      setCoverUrl(initialBook.cover_url || '');
      setCoverPreview(initialBook.cover_url || '');
      setRackNumber(initialBook.rack_number || initialBook.location || 'RACK-A101');
      setLocation(initialBook.location || initialBook.rack_number || 'General Shelf');
    } else {
      setTitle('');
      setAuthor('');
      setIsbn('');
      setCategory('Computer Science');
      setEdition('1st Edition');
      setDescription('');
      setPublisher('');
      setPublicationYear(new Date().getFullYear());
      setTotalCopies(3);
      setCoverUrl('');
      setCoverPreview('');
      setRackNumber('RACK-A101');
      setLocation('Shelf A-101 (CS & IT Dept)');
    }
  }, [initialBook, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateCoverImageFile(file);
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg('');
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !author.trim() || !isbn.trim()) {
      setErrorMsg('Title, Author, and ISBN are required fields.');
      return;
    }
    if (totalCopies < 1 || totalCopies > 500) {
      setErrorMsg('Total copies must be between 1 and 500.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    let finalCoverUrl = coverUrl.trim();
    if (coverFile) {
      const uploadRes = await uploadBookCover(coverFile);
      if (!uploadRes.success || !uploadRes.url) {
        setLoading(false);
        setErrorMsg(uploadRes.message || 'Cover image upload failed.');
        return;
      }
      finalCoverUrl = uploadRes.url;
    }

    const computedCover = getBookCoverUrl(title, category, finalCoverUrl);

    const payload = {
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      category,
      edition: edition.trim() || '1st Edition',
      description: description.trim(),
      publisher: publisher.trim(),
      publication_year: publicationYear,
      total_copies: totalCopies,
      available_copies: initialBook ? initialBook.available_copies : totalCopies,
      cover_url: computedCover,
      rack_number: rackNumber.trim() || 'RACK-A101',
      location: location.trim() || rackNumber.trim() || 'General Shelf',
    };

    const res = initialBook
      ? await updateBook(initialBook.id, payload)
      : await addBook(payload);

    setLoading(false);
    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.message || 'Could not save book.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialBook ? 'Edit Book Details' : 'Add New Book to Inventory'}
      subtitle="Upload a real cover photo to Supabase Storage and manage edition, rack, and copy records."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Cover Upload Section */}
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-24 h-32 rounded-xl overflow-hidden bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0 relative">
            {coverPreview ? (
              <>
                <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setCoverFile(null);
                    setCoverPreview('');
                    setCoverUrl('');
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="absolute top-1 right-1 p-1 rounded-full bg-slate-950/80 text-slate-300 hover:text-white"
                  title="Remove cover"
                >
                  <X className="w-3 h-3" />
                </button>
              </>
            ) : (
              <ImageIcon className="w-7 h-7 text-slate-600" />
            )}
          </div>
          <div className="flex-1 space-y-2 w-full">
            <label className="block text-slate-200 font-semibold">Book Cover Photo</label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-library-600/20 hover:bg-library-600/30 border border-library-500/40 text-library-300 font-semibold inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{coverFile ? coverFile.name : 'Upload Image (JPG/PNG/WebP)'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <input
              type="url"
              value={coverUrl}
              onChange={e => {
                setCoverUrl(e.target.value);
                if (!coverFile) setCoverPreview(e.target.value);
              }}
              placeholder="Or paste an image URL (optional, max 5 MB upload)"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>
        </div>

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
            <label className="block text-slate-300 font-medium mb-1">Author(s) *</label>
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
            <label className="block text-slate-300 font-medium mb-1">ISBN *</label>
            <input
              type="text"
              value={isbn}
              onChange={e => setIsbn(e.target.value)}
              placeholder="978-0132350884"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 font-mono focus:outline-none focus:border-library-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Edition</label>
            <input
              type="text"
              value={edition}
              onChange={e => setEdition(e.target.value)}
              placeholder="e.g. 4th Edition"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Category / Department</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500"
            >
              {CATEGORIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Rack Number *</label>
            <input
              type="text"
              value={rackNumber}
              onChange={e => setRackNumber(e.target.value.toUpperCase())}
              placeholder="e.g. RACK-A101"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
              required
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Shelf Location Description</label>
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
              placeholder="e.g. MIT Press / Pearson"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Publication Year</label>
            <input
              type="number"
              min={1500}
              max={new Date().getFullYear() + 1}
              value={publicationYear}
              onChange={e => setPublicationYear(parseInt(e.target.value, 10) || new Date().getFullYear())}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">
              Total Tracked Physical Copies *
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={totalCopies}
              onChange={e => setTotalCopies(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-emerald-400 font-bold focus:outline-none focus:border-library-500"
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Individual accession/barcode records are automatically created and synced. Use &ldquo;Manage Copies&rdquo; to inspect or edit each copy.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-slate-300 font-medium mb-1">Description / Summary</label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Provide a brief description of the book..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-60 text-white font-bold flex items-center gap-1.5 shadow-lg"
          >
            {initialBook ? <Edit2 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{loading ? 'Saving...' : initialBook ? 'Update Book' : 'Add to Inventory'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
