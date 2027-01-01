import React, { useState, useMemo } from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { FinePaymentModal } from './FinePaymentModal';
import { FineWaiveModal } from './FineWaiveModal';
import { FineSettingsModal } from './FineSettingsModal';
import { formatCurrency } from '../../lib/utils';
import { exportFineReportExcel } from '../../lib/excel';
import type { Fine } from '../../types';
import { CreditCard, DollarSign, Settings, Search, ShieldAlert, Download, RefreshCw } from 'lucide-react';

export const FineManagement: React.FC = () => {
  const { fines, adminStats, fineSettings, syncOverdueFines } = useLibrary();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [syncing, setSyncing] = useState(false);

  const [paymentFine, setPaymentFine] = useState<Fine | null>(null);
  const [waiveFine, setWaiveFine] = useState<Fine | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const filteredFines = useMemo(() => {
    return fines.filter(f => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (f.student_name && f.student_name.toLowerCase().includes(q)) ||
        (f.student_roll_number && f.student_roll_number.toLowerCase().includes(q)) ||
        (f.student_email && f.student_email.toLowerCase().includes(q)) ||
        (f.book_title && f.book_title.toLowerCase().includes(q));

      const matchesStatus = filterStatus === 'All' || f.fine_status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [fines, searchQuery, filterStatus]);

  const handleSync = async () => {
    setSyncing(true);
    await syncOverdueFines();
    setSyncing(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Fine & Financial Operations</h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated ₹{fineSettings.fine_per_day}/day overdue fines with duplicate prevention, payment tracking, and Excel reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={handleSync}
            disabled={syncing}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-4 h-4 text-sky-400 ${syncing ? 'animate-spin' : ''}`} />
            <span>Recalculate</span>
          </button>
          <button
            onClick={() => exportFineReportExcel(filteredFines)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export Excel</span>
          </button>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
          >
            <Settings className="w-4 h-4 text-library-400" />
            <span>Fine Rules (₹{fineSettings.fine_per_day}/day)</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-amber-600/10 border border-amber-500/30 space-y-1">
          <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Total Pending Fine</span>
          <h3 className="text-2xl font-extrabold text-white">{formatCurrency(adminStats.totalPendingFine)}</h3>
          <p className="text-[11px] text-amber-200">{adminStats.studentsWithPendingFine} student(s) with dues</p>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-600/10 border border-emerald-500/30 space-y-1">
          <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">Total Fine Collected</span>
          <h3 className="text-2xl font-extrabold text-white">{formatCurrency(adminStats.totalFineCollected)}</h3>
          <p className="text-[11px] text-emerald-200">Deposited into library account</p>
        </div>

        <div className="p-4 rounded-2xl bg-purple-600/10 border border-purple-500/30 space-y-1">
          <span className="text-[11px] font-bold text-purple-300 uppercase tracking-wider">Total Fine Waived</span>
          <h3 className="text-2xl font-extrabold text-white">{formatCurrency(adminStats.totalWaivedFine)}</h3>
          <p className="text-[11px] text-purple-200">Authorized librarian exemptions</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Current Daily Rate</span>
          <h3 className="text-2xl font-extrabold text-white">{formatCurrency(fineSettings.fine_per_day)}</h3>
          <p className="text-[11px] text-slate-400">Max cap: {formatCurrency(fineSettings.max_fine_amount)}</p>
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
            placeholder="Search roll no, student, email, book..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-library-500"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto scrollbar-none">
          {['All', 'Pending', 'Paid', 'Partially Paid', 'Waived'].map(st => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                filterStatus === st
                  ? 'bg-library-600 text-white border-library-500 shadow'
                  : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filteredFines.length === 0 ? (
        <div className="p-12 rounded-3xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
          <CreditCard className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No fine records found</h3>
          <p className="text-xs text-slate-400">Automatic fines appear here when loans become overdue.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Student (Roll No)</th>
                <th className="py-3.5 px-4">Book Title</th>
                <th className="py-3.5 px-4">Overdue Days</th>
                <th className="py-3.5 px-4">Total Fine</th>
                <th className="py-3.5 px-4">Waived</th>
                <th className="py-3.5 px-4">Paid</th>
                <th className="py-3.5 px-4">Net Balance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredFines.map(fine => {
                const netDue = Math.max(0, fine.final_amount - fine.paid_amount);

                return (
                  <tr key={fine.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-white block">{fine.student_name || 'Student'}</span>
                      <span className="text-[11px] font-mono text-library-300 block">
                        {fine.student_roll_number || 'N/A'}
                      </span>
                      <span className="text-[10px] text-slate-500">{fine.student_email}</span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-200">{fine.book_title}</td>
                    <td className="py-3.5 px-4 font-bold text-amber-300">{fine.overdue_days} Days</td>
                    <td className="py-3.5 px-4 font-mono text-slate-200">{formatCurrency(fine.total_fine)}</td>
                    <td className="py-3.5 px-4 font-mono text-purple-300">{formatCurrency(fine.waived_amount)}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-400 font-bold">{formatCurrency(fine.paid_amount)}</td>
                    <td className="py-3.5 px-4 font-mono font-extrabold text-white">{formatCurrency(netDue)}</td>
                    <td className="py-3.5 px-4">
                      <Badge status={fine.fine_status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {netDue > 0 && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setPaymentFine(fine)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-[11px] inline-flex items-center gap-1"
                          >
                            <DollarSign className="w-3.5 h-3.5" />
                            <span>Collect</span>
                          </button>
                          <button
                            onClick={() => setWaiveFine(fine)}
                            className="px-2.5 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 font-semibold text-[11px] inline-flex items-center gap-1"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Waive</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {paymentFine && (
        <FinePaymentModal
          fine={paymentFine}
          isOpen={Boolean(paymentFine)}
          onClose={() => setPaymentFine(null)}
        />
      )}

      {waiveFine && (
        <FineWaiveModal
          fine={waiveFine}
          isOpen={Boolean(waiveFine)}
          onClose={() => setWaiveFine(null)}
        />
      )}

      {isSettingsOpen && (
        <FineSettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      )}
    </div>
  );
};
