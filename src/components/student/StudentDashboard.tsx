import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useMessaging } from '../../context/MessagingContext';
import { StatCard } from '../ui/StatCard';
import { Badge } from '../ui/Badge';
import {
  BookOpen,
  Clock,
  AlertTriangle,
  CreditCard,
  ArrowRight,
  MapPin,
  Inbox,
  MessageSquare,
} from 'lucide-react';
import { formatCurrency, formatDate, getRemainingDays } from '../../lib/utils';
import type { Book } from '../../types';

interface StudentDashboardProps {
  onSelectBook: (book: Book) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ onSelectBook }) => {
  const { user } = useAuth();
  const { studentStats, borrowRecords, books } = useLibrary();
  const { unreadTotal } = useMessaging();
  const navigate = useNavigate();

  const activeLoans = borrowRecords
    .filter(r => r.student_id === user?.id && r.status !== 'returned')
    .slice(0, 3);

  const recommended = books.slice(0, 4);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-library-900 via-slate-900 to-indigo-950 border border-library-500/30 p-6 lg:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-library-300 uppercase tracking-wider">
              <span className="font-mono">{user?.roll_number || 'VERIFIED STUDENT'}</span>
              {user?.department && <span>• {user.department}</span>}
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white mt-1">
              Welcome, {user?.full_name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Browse the catalog, request books online, monitor due dates and ₹5/day overdue fines, or chat live with a librarian.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => navigate('/student/catalog')}
              className="px-4 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs shadow-lg flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Browse Books</span>
            </button>
            <button
              onClick={() => navigate('/student/messages')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <span>Messages {unreadTotal > 0 ? `(${unreadTotal})` : ''}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pending Fine Alert */}
      {studentStats.pendingFineTotal > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Pending Fine Balance</h4>
              <p className="text-xs text-amber-300">
                You have <span className="font-extrabold text-white">{formatCurrency(studentStats.pendingFineTotal)}</span> in unpaid overdue fines.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/student/fines')}
            className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 shrink-0 self-start sm:self-auto"
          >
            View My Fines
          </button>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Currently Borrowed"
          value={studentStats.currentlyBorrowed}
          icon={BookOpen}
          subtitle="Active issued books"
          variant="primary"
          onClick={() => navigate('/student/my-books')}
        />
        <StatCard
          title="Pending Requests"
          value={studentStats.pendingRequests}
          icon={Inbox}
          subtitle="Awaiting librarian issue"
          variant="info"
          onClick={() => navigate('/student/my-books')}
        />
        <StatCard
          title="Overdue Loans"
          value={studentStats.overdue}
          icon={Clock}
          subtitle={`${studentStats.dueSoon} due soon`}
          variant={studentStats.overdue > 0 ? 'danger' : 'success'}
          onClick={() => navigate('/student/my-books')}
        />
        <StatCard
          title="Pending Fines"
          value={formatCurrency(studentStats.pendingFineTotal)}
          icon={CreditCard}
          subtitle="₹5/overdue day"
          variant="purple"
          onClick={() => navigate('/student/fines')}
        />
      </div>

      {/* Active Loans */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Active Loans</h3>
            <p className="text-xs text-slate-400">Books currently issued to your account</p>
          </div>
          <button
            onClick={() => navigate('/student/my-books')}
            className="text-xs font-semibold text-library-400 hover:text-library-300 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {activeLoans.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/40 border border-slate-800 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400 font-medium">No active book loans right now.</p>
            <button
              onClick={() => navigate('/student/catalog')}
              className="px-4 py-2 rounded-xl bg-library-600/20 text-library-300 hover:bg-library-600/30 text-xs font-semibold border border-library-500/30"
            >
              Search Library Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeLoans.map(record => {
              const book = books.find(b => b.id === record.book_id);
              const remainingDays = getRemainingDays(record.due_date);
              const isOverdue = remainingDays < 0;

              return (
                <div
                  key={record.id}
                  className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-white line-clamp-1">{book?.title || 'Book'}</h4>
                      <Badge status={isOverdue ? 'overdue' : 'borrowed'} size="sm" />
                    </div>
                    <p className="text-xs text-slate-400">{book?.author}</p>
                    <div className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                      <MapPin className="w-3 h-3 text-library-400" />
                      <span>{book?.rack_number || book?.location}</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Due: {formatDate(record.due_date)}</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                        isOverdue
                          ? 'bg-rose-500/20 text-rose-300'
                          : remainingDays <= 3
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {isOverdue ? `${Math.abs(remainingDays)}d overdue` : `${remainingDays}d left`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Catalog Highlights */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Available in Library</h3>
            <p className="text-xs text-slate-400">Quickly inspect edition, rack, and request copies</p>
          </div>
          <button
            onClick={() => navigate('/student/catalog')}
            className="text-xs font-semibold text-library-400 hover:text-library-300 flex items-center gap-1"
          >
            <span>Full Catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recommended.map(book => (
            <div
              key={book.id}
              onClick={() => onSelectBook(book)}
              className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-library-500/40 cursor-pointer transition-all flex items-center gap-3 group"
            >
              <img
                src={book.cover_url}
                alt={book.title}
                className="w-12 h-16 object-cover rounded-lg bg-slate-950 shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="min-w-0 space-y-1">
                <h4 className="text-xs font-bold text-white group-hover:text-library-300 line-clamp-2">
                  {book.title}
                </h4>
                <p className="text-[10px] text-slate-400 font-mono truncate">
                  {book.rack_number || book.location}
                </p>
                <Badge status={book.available_copies > 0 ? 'Available' : 'Unavailable'} size="sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
