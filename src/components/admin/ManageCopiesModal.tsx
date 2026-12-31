import React, { useState } from 'react';
import { Plus, Trash2, Barcode } from 'lucide-react';
import type { Book, BookCopyCondition, BookCopyStatus } from '../../types';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';
import { useLibrary } from '../../context/LibraryContext';

interface ManageCopiesModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ManageCopiesModal: React.FC<ManageCopiesModalProps> = ({ book, isOpen, onClose }) => {
  const { bookCopies, addBookCopy, updateBookCopy, deleteBookCopy } = useLibrary();

  const [accession, setAccession] = useState('');
  const [rack, setRack] = useState('');
  const [condition, setCondition] = useState<BookCopyCondition>('good');
  const [adding, setAdding] = useState(false);

  if (!book) return null;

  const copies = bookCopies.filter(c => c.book_id === book.id);

  const handleAddCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accession.trim()) return;
    setAdding(true);
    const res = await addBookCopy({
      book_id: book.id,
      accession_number: accession,
      rack_number: rack || book.rack_number || book.location,
      condition,
    });
    setAdding(false);
    if (res.success) {
      setAccession('');
      setRack('');
      setCondition('good');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Individual Copies — ${book.title}`}
      subtitle={`ISBN: ${book.isbn} • ${book.available_copies} available / ${book.total_copies} active total`}
      maxWidth="xl"
    >
      <div className="space-y-5 text-xs">
        {/* Add Specific Copy */}
        <form
          onSubmit={handleAddCopy}
          className="p-4 rounded-2xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="block text-slate-400 mb-1">Accession / Barcode *</label>
            <input
              type="text"
              value={accession}
              onChange={e => setAccession(e.target.value.toUpperCase())}
              placeholder={`e.g. ACC-${book.isbn.slice(-4)}-${copies.length + 1}`}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
              required
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Rack Number</label>
            <input
              type="text"
              value={rack}
              onChange={e => setRack(e.target.value.toUpperCase())}
              placeholder={book.rack_number || 'RACK-A101'}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
            />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Condition</label>
            <select
              value={condition}
              onChange={e => setCondition(e.target.value as BookCopyCondition)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-library-500"
            >
              <option value="new">New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="damaged">Damaged</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={adding}
            className="px-4 py-2 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{adding ? 'Adding...' : 'Add Copy'}</span>
          </button>
        </form>

        {/* Copy List */}
        {copies.length === 0 ? (
          <div className="p-8 text-center text-slate-400 border border-dashed border-slate-800 rounded-2xl">
            No physical copies tracked yet. Add a copy above.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Accession No</th>
                  <th className="py-3 px-4">Rack</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {copies.map(copy => (
                  <tr key={copy.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono text-white flex items-center gap-1.5">
                      <Barcode className="w-3.5 h-3.5 text-library-400" />
                      {copy.accession_number}
                    </td>
                    <td className="py-3 px-4 font-mono">{copy.rack_number || book.rack_number || 'N/A'}</td>
                    <td className="py-3 px-4">
                      {copy.status === 'borrowed' ? (
                        <Badge status="borrowed" size="sm" />
                      ) : (
                        <select
                          value={copy.status}
                          onChange={e =>
                            updateBookCopy(copy.id, { status: e.target.value as BookCopyStatus })
                          }
                          className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[11px]"
                        >
                          <option value="available">available</option>
                          <option value="reserved">reserved</option>
                          <option value="maintenance">maintenance</option>
                          <option value="lost">lost</option>
                        </select>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={copy.condition}
                        onChange={e =>
                          updateBookCopy(copy.id, { condition: e.target.value as BookCopyCondition })
                        }
                        className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 text-[11px]"
                      >
                        <option value="new">new</option>
                        <option value="good">good</option>
                        <option value="fair">fair</option>
                        <option value="damaged">damaged</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => deleteBookCopy(copy.id)}
                        disabled={copy.status === 'borrowed'}
                        title={copy.status === 'borrowed' ? 'Cannot delete borrowed copy' : 'Delete copy'}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 disabled:opacity-40 text-slate-300 hover:text-white transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
};
