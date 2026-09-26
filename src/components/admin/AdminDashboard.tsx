import React from 'react';
import { useLibrary } from '../../context/LibraryContext';
import { StatCard } from '../ui/StatCard';
import { BookOpen, Library, CheckCircle, Clock, AlertTriangle, CreditCard, DollarSign, ShieldAlert } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface AdminDashboardProps {
  onNavigateTab: (tab: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateTab }) => {
  const { adminStats } = useLibrary();

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-rose-950/40 to-slate-950 border border-rose-500/30 p-6 lg:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" />
              <span>Head Librarian & Administrative Control Panel</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              Library Operations Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Manage textbook inventory, track student borrowing transactions, collect overdue fines in ₹, and audit library analytics.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigateTab('manage-books')}
              className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs transition-colors shadow-md flex items-center gap-1.5"
            >
              <Library className="w-4 h-4" />
              <span>Add New Book</span>
            </button>
            <button
              onClick={() => onNavigateTab('fines-admin')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-md flex items-center gap-1.5"
            >
              <CreditCard className="w-4 h-4" />
              <span>Fine Management</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Metric Cards Row 1: Book Inventory */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Book Inventory Statistics</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Book Titles"
            value={adminStats.totalBooks}
            icon={Library}
            subtitle="Unique catalog entries"
            variant="primary"
            onClick={() => onNavigateTab('manage-books')}
          />
          <StatCard
            title="Total Physical Copies"
            value={adminStats.totalCopies}
            icon={BookOpen}
            subtitle="Cumulative inventory count"
            variant="info"
            onClick={() => onNavigateTab('manage-books')}
          />
          <StatCard
            title="Available Copies Now"
            value={adminStats.availableCopies}
            icon={CheckCircle}
            subtitle="Ready to borrow"
            variant="success"
            onClick={() => onNavigateTab('manage-books')}
          />
          <StatCard
            title="Currently Borrowed"
            value={adminStats.currentlyBorrowed}
            icon={Clock}
            subtitle="Active student loans"
            variant="warning"
            onClick={() => onNavigateTab('borrow-records')}
          />
        </div>
      </div>

      {/* Main Metric Cards Row 2: Overdue & Fines Analytics */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Fines & Student Financial Analytics</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Pending Fine"
            value={formatCurrency(adminStats.totalPendingFine)}
            icon={CreditCard}
            subtitle={`${adminStats.studentsWithPendingFine} students with dues`}
            variant="warning"
            onClick={() => onNavigateTab('fines-admin')}
          />
          <StatCard
            title="Total Fine Collected"
            value={formatCurrency(adminStats.totalFineCollected)}
            icon={DollarSign}
            subtitle="Recorded in system"
            variant="success"
            onClick={() => onNavigateTab('fines-admin')}
          />
          <StatCard
            title="Total Fine Waived"
            value={formatCurrency(adminStats.totalWaivedFine)}
            icon={ShieldAlert}
            subtitle="Approved waivers"
            variant="purple"
            onClick={() => onNavigateTab('fines-admin')}
          />
          <StatCard
            title="Overdue Loans"
            value={adminStats.overdue}
            icon={AlertTriangle}
            subtitle="Past due date"
            variant="danger"
            onClick={() => onNavigateTab('overdue')}
          />
        </div>
      </div>

      {/* Inventory Utilization Progress Bar */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200">
          <span>Overall Book Copy Utilization</span>
          <span className="text-library-400">
            {Math.round(((adminStats.totalCopies - adminStats.availableCopies) / (adminStats.totalCopies || 1)) * 100)}% Copies In Circulation
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-slate-800 flex">
          <div
            style={{ width: `${((adminStats.totalCopies - adminStats.availableCopies) / (adminStats.totalCopies || 1)) * 100}%` }}
            className="h-full bg-gradient-to-r from-library-600 to-indigo-500 rounded-full"
          />
        </div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Available on shelves: <strong className="text-emerald-400">{adminStats.availableCopies}</strong></span>
          <span>Checked out by students: <strong className="text-sky-400">{adminStats.currentlyBorrowed}</strong></span>
        </div>
      </div>
    </div>
  );
};
