import React, { useState } from 'react';
import type { Fine } from '../../types';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';
import { formatCurrency } from '../../lib/utils';
import { ShieldAlert } from 'lucide-react';

interface FineWaiveModalProps {
  fine: Fine | null;
  isOpen: boolean;
  onClose: () => void;
}

export const FineWaiveModal: React.FC<FineWaiveModalProps> = ({ fine, isOpen, onClose }) => {
  const { waiveFine } = useLibrary();

  const [waiveAmount, setWaiveAmount] = useState<number>(0);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (fine) {
      const remainingToWaive = Math.max(0, fine.final_amount - fine.paid_amount);
      setWaiveAmount(remainingToWaive);
      setRemarks('');
      setErrorMsg('');
    }
  }, [fine, isOpen]);

  if (!fine) return null;

  const maxWaivePossible = Math.max(0, fine.final_amount - fine.paid_amount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waiveAmount <= 0) {
      setErrorMsg('Waiver amount must be greater than ₹0.');
      return;
    }

    if (!remarks.trim()) {
      setErrorMsg('Justification remarks are compulsory for waiving fines.');
      return;
    }

    if (waiveAmount > maxWaivePossible) {
      setErrorMsg(`Waiver cannot exceed maximum removable amount of ${formatCurrency(maxWaivePossible)}.`);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const res = await waiveFine(fine.id, waiveAmount, remarks);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.message || 'Waiver failed');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Waive Student Overdue Fine"
      subtitle={`Student: ${fine.student_name} (${fine.student_email})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2 text-purple-200">
          <div className="flex justify-between">
            <span>Book Title:</span>
            <span className="font-bold text-white">{fine.book_title}</span>
          </div>
          <div className="flex justify-between">
            <span>Current Net Outstanding:</span>
            <span className="font-mono font-bold text-white">{formatCurrency(maxWaivePossible)}</span>
          </div>
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Waiver Amount (₹) *</label>
          <input
            type="number"
            step="0.5"
            min={1}
            max={maxWaivePossible}
            value={waiveAmount}
            onChange={e => setWaiveAmount(parseFloat(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-purple-500"
            required
          />
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Reason / Justification Remarks (Compulsory) *</label>
          <textarea
            rows={3}
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            placeholder="e.g. Approved medical leave certificate / Special librarian waiver permission"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none"
            required
          />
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
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors shadow-lg flex items-center gap-1.5"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{loading ? 'Processing...' : `Waive ${formatCurrency(waiveAmount)} Fine`}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
