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
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Student Profile</h1>
        <p className="text-xs text-slate-400 mt-1">
          Your verified college library membership and borrowing summary.
        </p>
      </div>

      <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-6 lg:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border-b border-slate-800 pb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-library-600 to-indigo-500 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg shrink-0">
            {user?.full_name?.charAt(0) || 'S'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.full_name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <Badge status="student" size="sm" />
              {user?.roll_number && (
                <span className="px-2 py-0.5 rounded-full bg-library-500/15 border border-library-500/30 text-library-300 text-[10px] font-mono font-bold">
                  {user.roll_number}
                </span>
              )}
              {user?.is_verified && <Badge status="active" size="sm" />}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Department</span>
            <p className="text-sm font-bold text-white">{user?.department || 'General'}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Year of Study</span>
            <p className="text-sm font-bold text-white">{user?.year_of_study || '—'}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Registered Since</span>
            <p className="text-sm font-bold text-white">{formatDate(user?.created_at)}</p>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-xs text-slate-500 font-semibold uppercase">Pending Fine Balance</span>
            <p className="text-sm font-bold text-amber-400">{formatCurrency(studentStats.pendingFineTotal)}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">Library Activity</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-white block">{studentStats.totalBorrowed}</span>
              <span className="text-[11px] text-slate-400">Total Borrowed</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-library-400 block">{studentStats.currentlyBorrowed}</span>
              <span className="text-[11px] text-slate-400">Active Loans</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-sky-400 block">{studentStats.pendingRequests}</span>
              <span className="text-[11px] text-slate-400">Requests</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-xl font-bold text-rose-400 block">{studentStats.overdue}</span>
              <span className="text-[11px] text-slate-400">Overdue</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
