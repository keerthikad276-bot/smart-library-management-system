import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  LogOut,
  UserCheck,
  CreditCard,
  LayoutDashboard,
  History,
  Library,
  Users,
  Clock,
  Inbox,
  MessageSquare,
  FileSpreadsheet,
  Settings,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { useMessaging } from '../../context/MessagingContext';
import { Badge } from '../ui/Badge';
import { formatCurrency } from '../../lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  fineBadge?: number;
}

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { studentStats, adminStats } = useLibrary();
  const { unreadTotal } = useMessaging();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!user) return null;

  const isAdmin = user.role === 'admin';

  const studentNav: NavItem[] = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/catalog', label: 'Browse Books', icon: Library },
    { to: '/student/my-books', label: 'Loans & Requests', icon: BookOpen, badge: studentStats.currentlyBorrowed + studentStats.pendingRequests },
    { to: '/student/history', label: 'History', icon: History },
    { to: '/student/fines', label: 'My Fines', icon: CreditCard, fineBadge: studentStats.pendingFineTotal },
    { to: '/student/messages', label: 'Messages', icon: MessageSquare, badge: unreadTotal },
    { to: '/student/profile', label: 'Profile', icon: UserCheck },
  ];

  const adminNav: NavItem[] = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/books', label: 'Books', icon: Library },
    { to: '/admin/requests', label: 'Requests', icon: Inbox, badge: adminStats.pendingRequests },
    { to: '/admin/borrows', label: 'Issue / Return', icon: BookOpen },
    { to: '/admin/overdue', label: 'Overdue', icon: Clock, badge: adminStats.overdue },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/fines', label: 'Fines', icon: CreditCard, fineBadge: adminStats.totalPendingFine },
    { to: '/admin/messages', label: 'Messages', icon: MessageSquare, badge: unreadTotal },
    { to: '/admin/excel', label: 'Excel Tools', icon: FileSpreadsheet },
    { to: '/admin/settings', label: 'Settings', icon: Settings },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  const handleLogout = async () => {
    await logout();
    navigate(isAdmin ? '/admin/login' : '/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link
            to={isAdmin ? '/admin/dashboard' : '/student/dashboard'}
            className="flex items-center gap-3 group"
          >
            <div
              className={`p-2 rounded-xl text-white shadow-lg group-hover:scale-105 transition-transform ${
                isAdmin
                  ? 'bg-gradient-to-tr from-rose-600 to-orange-500 shadow-rose-500/20'
                  : 'bg-gradient-to-tr from-library-600 to-sky-500 shadow-library-500/20'
              }`}
            >
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">SmartLib</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded font-semibold uppercase ${
                    isAdmin
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : 'bg-library-500/20 text-library-300 border border-library-500/30'
                  }`}
                >
                  {isAdmin ? 'Admin' : 'Student'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">College Library Platform</p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold text-slate-100">{user.full_name}</span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400 font-mono">
                  {user.roll_number || user.email}
                </span>
                <Badge status={user.role} size="sm" />
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-2 rounded-xl bg-slate-900 border border-slate-700/60 text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="md:hidden p-2 rounded-xl bg-slate-900 border border-slate-700/60 text-slate-300"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop Nav Bar */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto py-2 scrollbar-none border-t border-slate-800/60">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? isAdmin
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                      : 'bg-library-600 text-white shadow-md shadow-library-600/25'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-950/70 text-white border border-slate-700">
                    {item.badge}
                  </span>
                )}
                {item.fineBadge !== undefined && item.fineBadge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    {formatCurrency(item.fineBadge)}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden py-3 border-t border-slate-800 grid grid-cols-2 gap-2 animate-fade-in">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    isActive
                      ? isAdmin
                        ? 'bg-rose-600 text-white'
                        : 'bg-library-600 text-white'
                      : 'bg-slate-900 text-slate-300 border border-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-950/80 text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
