import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import { BookOpen, Clock, AlertTriangle, CreditCard, ArrowRight, MapPin, Sparkles } from 'lucide-react';
import { formatCurrency, formatDate, getRemainingDays } from '../../lib/utils';
import type { Book } from '../../types';

interface StudentDashboardProps {
  onNavigateTab: (tab: string) => void;
  onSelectBook: (book: Book) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ onNavigateTab, onSelectBook }) => {
  const { user } = useAuth();
  const { studentStats, borrowRecords, books } = useLibrary();

  // Get active loans for the current student
  const activeLoans = borrowRecords
    .filter(r => r.student_id === user?.id && r.status !== 'returned')
    .slice(0, 3);

  // Recommended books
  const recommended = books.slice(0, 3);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-library-900 via-slate-900 to-indigo-950 border border-library-500/30 p-6 lg:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-library-300 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-library-400" />
              <span>Student Academic Library Portal</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              Welcome back, {user?.full_name}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Track your borrowed textbooks, check return countdowns, view pending fine balances, and explore the library catalog.
            </p>
          </div>

          <button
            onClick={() => onNavigateTab('catalog')}
            className="px-5 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs transition-all shadow-lg shadow-library-600/30 flex items-center gap-2 shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span>Browse Catalog</span>
          </button>
        </div>
      </div>

      {/* Overdue / Fine Alert Banner if applicable */}
      {studentStats.pendingFineTotal > 0 && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Pending Fine Alert</h4>
              <p className="text-xs text-amber-300">
                You have an unpaid fine balance of <span className="font-extrabold text-white">{formatCurrency(studentStats.pendingFineTotal)}</span>. Please clear your dues at the library counter.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('fines')}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors shrink-0"
          >
            View My Fines
          </button>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Currently Borrowed"
          value={studentStats.currentlyBorrowed}
          icon={BookOpen}
          subtitle="Active book loans"
          variant="primary"
          onClick={() => onNavigateTab('my-books')}
        />
        <StatCard
          title="Due Soon (<= 3 Days)"
          value={studentStats.dueSoon}
          icon={Clock}
          subtitle="Require prompt return"
          variant="warning"
          onClick={() => onNavigateTab('my-books')}
        />
        <StatCard
          title="Overdue Loans"
          value={studentStats.overdue}
          icon={AlertTriangle}
          subtitle="Accruing fines"
          variant="danger"
          onClick={() => onNavigateTab('my-books')}
        />
        <StatCard
          title="Total Fine Dues"
          value={formatCurrency(studentStats.pendingFineTotal)}
          icon={CreditCard}
          subtitle="Unpaid fine amount"
          variant="purple"
          onClick={() => onNavigateTab('fines')}
        />
      </div>

      {/* Active Borrowed Books Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">My Active Book Loans</h3>
            <p className="text-xs text-slate-400">Books currently issued under your student account</p>
          </div>
          <button
            onClick={() => onNavigateTab('my-books')}
            className="text-xs font-semibold text-library-400 hover:text-library-300 flex items-center gap-1"
          >
            <span>View All ({studentStats.currentlyBorrowed})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeLoans.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400 font-medium">You have no active book loans right now.</p>
            <button
              onClick={() => onNavigateTab('catalog')}
              className="px-4 py-2 rounded-xl bg-library-600/20 text-library-300 hover:bg-library-600/30 text-xs font-semibold border border-library-500/30 transition-colors"
            >
              Explore Library Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeLoans.map(record => {
              const book = books.find(b => b.id === record.book_id) || record.book;
              const remainingDays = getRemainingDays(record.due_date);
              const isOverdue = remainingDays < 0;

              return (
                <div
                  key={record.id}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-white line-clamp-1">{book?.title || 'Book Title'}</h4>
                      <Badge status={isOverdue ? 'overdue' : 'borrowed'} size="sm" />
                    </div>
                    <p className="text-xs text-slate-400">Author: {book?.author || 'Unknown'}</p>
                    <div className="text-xs text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-library-400" />
                      <span>{book?.location || 'General Shelf'}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Due: {formatDate(record.due_date)}</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                        isOverdue
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : remainingDays <= 3
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {isOverdue ? `${Math.abs(remainingDays)} days overdue` : `${remainingDays} days remaining`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recommended Books Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Recommended Books</h3>
            <p className="text-xs text-slate-400">Discover new additions and core reference material</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {recommended.map(book => (
            <div
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-library-500/40 cursor-pointer transition-all flex items-center gap-4 group"
            >
              <img
                src={book.cover_url}
                alt={book.title}
                className="w-14 h-20 object-cover rounded-lg bg-slate-950 group-hover:scale-105 transition-transform"
              />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-white group-hover:text-library-300 line-clamp-2">
                  {book.title}
                </h4>
                <p className="text-[11px] text-slate-400">{book.category}</p>
                <div className="pt-1">
                  <Badge status={book.available_copies > 0 ? 'Available' : 'borrowed'} size="sm" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
