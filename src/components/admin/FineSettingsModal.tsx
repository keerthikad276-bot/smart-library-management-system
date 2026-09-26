import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';
import { Save } from 'lucide-react';

interface FineSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FineSettingsModal: React.FC<FineSettingsModalProps> = ({ isOpen, onClose }) => {
  const { fineSettings, updateFineSettings } = useLibrary();

  const [finePerDay, setFinePerDay] = useState<number>(fineSettings.fine_per_day);
  const [maxFineAmount, setMaxFineAmount] = useState<number>(fineSettings.max_fine_amount);
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(fineSettings.grace_period_days);
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    setFinePerDay(fineSettings.fine_per_day);
    setMaxFineAmount(fineSettings.max_fine_amount);
    setGracePeriodDays(fineSettings.grace_period_days);
  }, [fineSettings, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    await updateFineSettings({
      fine_per_day: finePerDay,
      max_fine_amount: maxFineAmount,
      grace_period_days: gracePeriodDays
    });

    setLoading(false);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Configure Global Fine Rules & Rates"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-slate-300 font-medium mb-1">Fine Amount Per Overdue Day (₹) *</label>
          <input
            type="number"
            step="1"
            min={0}
            value={finePerDay}
            onChange={e => setFinePerDay(parseFloat(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-library-500"
            required
          />
          <span className="text-[11px] text-slate-400 mt-1 block">Default rate is ₹5.00 per overdue day</span>
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Maximum Fine Cap Amount (₹) *</label>
          <input
            type="number"
            step="10"
            min={0}
            value={maxFineAmount}
            onChange={e => setMaxFineAmount(parseFloat(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-library-500"
            required
          />
          <span className="text-[11px] text-slate-400 mt-1 block">Maximum total fine charged per book loan</span>
        </div>

        <div>
          <label className="block text-slate-300 font-medium mb-1">Grace Period (Days)</label>
          <input
            type="number"
            min={0}
            value={gracePeriodDays}
            onChange={e => setGracePeriodDays(parseInt(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-library-500"
          />
          <span className="text-[11px] text-slate-400 mt-1 block">Days after due date before fine starts accruing</span>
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
            <Save className="w-4 h-4" />
            <span>{loading ? 'Updating...' : 'Save Fine Settings'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
