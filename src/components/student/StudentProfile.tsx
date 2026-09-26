import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatDate, formatCurrency } from '../../lib/utils';

export const StudentProfile: React.FC = () => {
  const { user } = useAuth();
  const { studentStats } = useLibrary();

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Student Account Profile</h1>
        <p className="text-xs text-slate-400 mt-1">
          View your membership ID, borrowing quota, and registered details.
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 lg:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-library-600 to-indigo-500 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg">
              {user?.full_name?.charAt(0) || 'S'}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{user?.full_name}</h2>
              <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
              <div className="flex items-center gap-2 mt-2">
                <Badge status={user?.role || 'student'} size="sm" />
                <span className="text-[11px] text-slate-500 font-mono">ID: {user?.id}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Account Type</span>
            <p className="text-sm font-bold text-white">Full-time Student Membership</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Member Since</span>
            <p className="text-sm font-bold text-white">{formatDate(user?.created_at)}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Active Loans Limit</span>
            <p className="text-sm font-bold text-emerald-400">Up to 5 concurrent volumes</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Unpaid Fine Balance</span>
            <p className="text-sm font-bold text-amber-400">{formatCurrency(studentStats.pendingFineTotal)}</p>
          </div>
        </div>

        {/* Borrowing Stats Summary */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Lifetime Library Usage</h4>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-white block">{studentStats.totalBorrowed}</span>
              <span className="text-[11px] text-slate-400">Total Volumes Borrowed</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-library-400 block">{studentStats.currentlyBorrowed}</span>
              <span className="text-[11px] text-slate-400">Active Book Loans</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-amber-400 block">{studentStats.overdue}</span>
              <span className="text-[11px] text-slate-400">Overdue Loans</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
