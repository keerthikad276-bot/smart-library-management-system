import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatCurrency } from '../../lib/utils';
import { CheckCircle2, ShieldAlert } from 'lucide-react';

export const StudentFines: React.FC = () => {
  const { user } = useAuth();
  const { fines, studentStats, fineSettings } = useLibrary();

  // Fines for current student
  const studentFines = fines.filter(f => f.student_id === user?.id);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">My Overdue Fines Portal</h1>
        <p className="text-xs text-slate-400 mt-1">
          Review your itemized overdue fines, payment statuses, and waiver adjustments in Indian Rupee (₹).
        </p>
      </div>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-600/20 to-amber-950/40 border border-amber-500/30 space-y-1">
          <span className="text-xs font-semibold text-amber-300 uppercase tracking-wider">Current Pending Fine</span>
          <h3 className="text-3xl font-extrabold text-white">{formatCurrency(studentStats.pendingFineTotal)}</h3>
          <p className="text-[11px] text-amber-200">Pay at library counter via Cash / UPI / Card</p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Fine Rate Rule</span>
          <h3 className="text-2xl font-bold text-white">{formatCurrency(fineSettings.fine_per_day)} <span className="text-xs text-slate-400 font-normal">/ day overdue</span></h3>
          <p className="text-[11px] text-slate-400">Cap limit: {formatCurrency(fineSettings.max_fine_amount)}</p>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-emerald-950/40 border border-emerald-500/30 space-y-1">
          <span className="text-xs font-semibold text-emerald-300 uppercase tracking-wider">Total Fine Records</span>
          <h3 className="text-3xl font-extrabold text-white">{studentFines.length}</h3>
          <p className="text-[11px] text-emerald-200">Historical overdue entries logged</p>
        </div>
      </div>

      {/* Security Note */}
      <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center gap-3 text-xs text-slate-300">
        <ShieldAlert className="w-4 h-4 text-library-400 shrink-0" />
        <span>
          <strong>Student Read-Only Portal:</strong> Fine amounts and payment statuses are calculated automatically based on issue dates and can only be updated by authorised library admins.
        </span>
      </div>

      {/* Fines Breakdown List */}
      {studentFines.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No Overdue Fines!</h3>
          <p className="text-xs text-slate-400">
            Great job! You have zero overdue fine records attached to your student profile.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Book Title</th>
                <th className="py-3.5 px-4 font-semibold">Overdue Days</th>
                <th className="py-3.5 px-4 font-semibold">Fine Rate</th>
                <th className="py-3.5 px-4 font-semibold">Total Fine</th>
                <th className="py-3.5 px-4 font-semibold">Waived</th>
                <th className="py-3.5 px-4 font-semibold">Amount Paid</th>
                <th className="py-3.5 px-4 font-semibold">Net Due</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {studentFines.map(fine => {
                const netDue = fine.final_amount - fine.paid_amount;

                return (
                  <tr key={fine.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-white">
                      {fine.book_title || 'Overdue Book'}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-amber-300">{fine.overdue_days} Days</td>
                    <td className="py-3.5 px-4">{formatCurrency(fine.fine_per_day)}/day</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-200">{formatCurrency(fine.total_fine)}</td>
                    <td className="py-3.5 px-4 text-purple-300 font-mono">{formatCurrency(fine.waived_amount)}</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-mono font-bold">{formatCurrency(fine.paid_amount)}</td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-white">
                      {formatCurrency(Math.max(0, netDue))}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge status={fine.fine_status} size="sm" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
