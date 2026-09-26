import React, { useState } from 'react';
import type { Fine, PaymentMethod } from '../../types';
import { Modal } from '../ui/Modal';
import { useLibrary } from '../../context/LibraryContext';
import { formatCurrency } from '../../lib/utils';
import { DollarSign } from 'lucide-react';

interface FinePaymentModalProps {
  fine: Fine | null;
  isOpen: boolean;
  onClose: () => void;
}

export const FinePaymentModal: React.FC<FinePaymentModalProps> = ({ fine, isOpen, onClose }) => {
  const { payFine } = useLibrary();

  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [method, setMethod] = useState<PaymentMethod>('UPI/Online');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (fine) {
      const netDue = Math.max(0, fine.final_amount - fine.paid_amount);
      setPaymentAmount(netDue);
      setRemarks('');
      setErrorMsg('');
    }
  }, [fine, isOpen]);

  if (!fine) return null;

  const netDue = Math.max(0, fine.final_amount - fine.paid_amount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentAmount <= 0) {
      setErrorMsg('Payment amount must be greater than ₹0.');
      return;
    }

    if (paymentAmount > netDue) {
      setErrorMsg(`Payment amount cannot exceed the pending balance of ${formatCurrency(netDue)}.`);
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const res = await payFine(fine.id, paymentAmount, method, remarks);
    setLoading(false);

    if (res.success) {
      onClose();
    } else {
      setErrorMsg(res.message || 'Payment processing failed');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Fine Payment"
      subtitle={`Student: ${fine.student_name} (${fine.student_email})`}
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Fine Summary Box */}
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex justify-between text-slate-400">
            <span>Book Title:</span>
            <span className="font-bold text-white">{fine.book_title}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Total Overdue Fine:</span>
            <span className="font-mono text-slate-200">{formatCurrency(fine.total_fine)}</span>
          </div>
          {fine.waived_amount > 0 && (
            <div className="flex justify-between text-slate-400">
              <span>Waived Amount:</span>
              <span className="font-mono text-purple-300">-{formatCurrency(fine.waived_amount)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-400">
            <span>Previously Paid:</span>
            <span className="font-mono text-emerald-400">{formatCurrency(fine.paid_amount)}</span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex justify-between font-bold text-sm">
            <span className="text-white">Current Net Due:</span>
            <span className="text-amber-400 font-mono">{formatCurrency(netDue)}</span>
          </div>
        </div>

        {/* Payment Amount Input */}
        <div>
          <label className="block text-slate-300 font-medium mb-1">Amount Collecting (₹) *</label>
          <input
            type="number"
            step="0.5"
            min={1}
            max={netDue}
            value={paymentAmount}
            onChange={e => setPaymentAmount(parseFloat(e.target.value) || 0)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-library-500"
            required
          />
          <span className="text-[11px] text-slate-400 mt-1 block">
            {paymentAmount >= netDue ? 'Full Payment' : 'Partial Payment'}
          </span>
        </div>

        {/* Payment Method Selector */}
        <div>
          <label className="block text-slate-300 font-medium mb-1">Payment Channel / Method *</label>
          <select
            value={method}
            onChange={e => setMethod(e.target.value as PaymentMethod)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-library-500"
          >
            <option value="UPI/Online">UPI / GPay / PhonePe</option>
            <option value="Cash">Cash at Counter</option>
            <option value="Card">Debit / Credit Card</option>
            <option value="Bank Transfer">Bank Transfer / NEFT</option>
          </select>
        </div>

        {/* Remarks Input */}
        <div>
          <label className="block text-slate-300 font-medium mb-1">Payment Reference / Remarks</label>
          <input
            type="text"
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            placeholder="e.g. Transaction ID #892182 / Cash receipt #104"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-library-500"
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
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-lg flex items-center gap-1.5"
          >
            <DollarSign className="w-4 h-4" />
            <span>{loading ? 'Processing...' : `Record ${formatCurrency(paymentAmount)} Payment`}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
