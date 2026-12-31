import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../../context/LibraryContext';
import { useMessaging } from '../../context/MessagingContext';
import { StatCard } from '../ui/StatCard';
import {
  BookOpen,
  Library,
  CheckCircle,
  Clock,
  AlertTriangle,
  CreditCard,
  Users,
  Inbox,
  MessageSquare,
  ShieldAlert,
  FileSpreadsheet,
} from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

export const AdminDashboard: React.FC = () => {
  const { adminStats, borrowRecords, books, students } = useLibrary();
  const { unreadTotal } = useMessaging();
  const navigate = useNavigate();

  const recentActiveLoans = borrowRecords.filter(r => r.status !== 'returned').slice(0, 5);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-rose-950/35 to-slate-950 border border-rose-500/30 p-6 lg:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-400 uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4" />
              <span>Librarian Operations Console</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              College Library Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Live inventory analytics, student book requests, overdue fine monitoring in ₹, Excel import/export, and real-time student messages.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/admin/requests')}
              className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs shadow-md flex items-center gap-1.5"
            >
              <Inbox className="w-4 h-4" />
              <span>Requests ({adminStats.pendingRequests})</span>
            </button>
            <button
              onClick={() => navigate('/admin/excel')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Excel Tools</span>
            </button>
            <button
              onClick={() => navigate('/admin/messages')}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Inbox {unreadTotal > 0 ? `(${unreadTotal})` : ''}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Primary Metrics */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Students, Inventory & Circulation
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Registered Students"
            value={adminStats.totalStudents}
            icon={Users}
            subtitle="Active college roster"
            variant="purple"
            onClick={() => navigate('/admin/students')}
          />
          <StatCard
            title="Total Book Titles"
            value={adminStats.totalBooks}
            icon={Library}
            subtitle={`${adminStats.totalCopies} total tracked copies`}
            variant="primary"
            onClick={() => navigate('/admin/books')}
          />
          <StatCard
            title="Available Copies"
            value={adminStats.availableCopies}
            icon={CheckCircle}
            subtitle="Ready to issue"
            variant="success"
            onClick={() => navigate('/admin/books')}
          />
          <StatCard
            title="Currently Borrowed"
            value={adminStats.currentlyBorrowed}
            icon={BookOpen}
            subtitle="Active student loans"
            variant="info"
            onClick={() => navigate('/admin/borrows')}
          />
        </div>
      </div>

      {/* Action Metrics */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Requests, Overdue & Fines
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Pending Requests"
            value={adminStats.pendingRequests}
            icon={Inbox}
            subtitle="Awaiting approval"
            variant="warning"
            onClick={() => navigate('/admin/requests')}
          />
          <StatCard
            title="Overdue Books"
            value={adminStats.overdue}
            icon={AlertTriangle}
            subtitle="Past return deadline"
            variant="danger"
            onClick={() => navigate('/admin/overdue')}
          />
          <StatCard
            title="Total Pending Fines"
            value={formatCurrency(adminStats.totalPendingFine)}
            icon={CreditCard}
            subtitle={`${adminStats.studentsWithPendingFine} student(s) with dues`}
            variant="warning"
            onClick={() => navigate('/admin/fines')}
          />
          <StatCard
            title="Unread Messages"
            value={unreadTotal}
            icon={MessageSquare}
            subtitle="Student support inbox"
            variant="info"
            onClick={() => navigate('/admin/messages')}
          />
        </div>
      </div>

      {/* Utilization Bar */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-200">
          <span>Physical Copy Utilization</span>
          <span className="text-library-400">
            {Math.round(
              ((adminStats.totalCopies - adminStats.availableCopies) / (adminStats.totalCopies || 1)) * 100
            )}
            % In Circulation
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden border border-slate-800 flex">
          <div
            style={{
              width: `${
                ((adminStats.totalCopies - adminStats.availableCopies) / (adminStats.totalCopies || 1)) * 100
              }%`,
            }}
            className="h-full bg-gradient-to-r from-library-600 to-sky-400 rounded-full transition-all duration-500"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Available: <strong className="text-emerald-400">{adminStats.availableCopies}</strong>
          </span>
          <span>
            Borrowed: <strong className="text-sky-400">{adminStats.currentlyBorrowed}</strong>
          </span>
          <span>
            Collected Fines: <strong className="text-emerald-300">{formatCurrency(adminStats.totalFineCollected)}</strong>
          </span>
        </div>
      </div>

      {/* Student-wise Active Borrowing Snapshot */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-library-400" />
            Active Student Borrowing Snapshot
          </h3>
          <button
            onClick={() => navigate('/admin/borrows')}
            className="text-xs text-library-400 hover:underline font-semibold"
          >
            View All Records
          </button>
        </div>

        {recentActiveLoans.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">No active book loans right now.</p>
        ) : (
          <div className="divide-y divide-slate-800/80 text-xs">
            {recentActiveLoans.map(rec => {
              const student = students.find(s => s.id === rec.student_id);
              const book = books.find(b => b.id === rec.book_id);
              return (
                <div key={rec.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-white">{book?.title || 'Book'}</span>
                    <span className="text-slate-400 block sm:inline sm:ml-2">
                      — {student?.full_name || 'Student'} ({student?.roll_number || 'N/A'})
                    </span>
                  </div>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Due: {new Date(rec.due_date).toLocaleDateString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
