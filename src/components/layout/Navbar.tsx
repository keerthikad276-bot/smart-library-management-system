import React from 'react';
import { BookOpen, LogOut, UserCheck, ShieldAlert, CreditCard, LayoutDashboard, History, Library, Users, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatCurrency } from '../../lib/utils';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAuth: (view: 'login' | 'register') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, onOpenAuth }) => {
  const { user, role, logout, loginAsDemoStudent, loginAsDemoAdmin } = useAuth();
  const { studentStats, adminStats } = useLibrary();

  const studentTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalog', label: 'Browse Books', icon: Library },
    { id: 'my-books', label: 'My Borrowed Books', icon: BookOpen, badge: studentStats.currentlyBorrowed },
    { id: 'history', label: 'Borrowing History', icon: History },
    { id: 'fines', label: 'My Fines', icon: CreditCard, fineBadge: studentStats.pendingFineTotal },
    { id: 'profile', label: 'My Profile', icon: UserCheck },
  ];

  const adminTabs = [
    { id: 'admin-dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { id: 'manage-books', label: 'Manage Books', icon: Library },
    { id: 'borrow-records', label: 'Borrow Records', icon: BookOpen },
    { id: 'overdue', label: 'Overdue Books', icon: Clock, badge: adminStats.overdue },
    { id: 'students', label: 'Student Records', icon: Users },
    { id: 'fines-admin', label: 'Fine Management', icon: CreditCard, fineBadge: adminStats.totalPendingFine },
  ];

  const currentNavTabs = role === 'admin' ? adminTabs : studentTabs;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80">
      {/* Top Banner with Quick Demo Login Switcher */}
      <div className="bg-slate-900/90 border-b border-slate-800/50 px-4 py-1.5 text-xs text-slate-300">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-semibold text-emerald-400">Live Demo Mode</span>
            <span className="text-slate-400 hidden md:inline">| Instant 1-Click Role Testing</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loginAsDemoStudent}
              className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1.5 ${
                user?.role === 'student'
                  ? 'bg-library-500/20 text-library-300 border-library-500/40 font-semibold'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 text-library-400" />
              <span>Switch Student</span>
            </button>
            <button
              onClick={loginAsDemoAdmin}
              className={`px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1.5 ${
                user?.role === 'admin'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 font-semibold'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Switch Admin/Librarian</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Header Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div
            onClick={() => setActiveTab(role === 'admin' ? 'admin-dashboard' : 'dashboard')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-library-600 to-indigo-500 text-white shadow-lg shadow-library-500/20 group-hover:scale-105 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-library-300 bg-clip-text text-transparent">
                  SmartLib
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-library-500/20 text-library-300 border border-library-500/30 font-semibold">
                  v2.0
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium">College Book Management System</p>
            </div>
          </div>

          {/* User Status / Account Bar */}
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-sm font-semibold text-slate-200">{user.full_name}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400">{user.email}</span>
                    <Badge status={user.role} size="sm" />
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="Log out"
                  className="p-2 rounded-xl bg-slate-900 border border-slate-700/60 text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Log In
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="px-4 py-2 text-sm font-medium rounded-xl bg-library-600 hover:bg-library-500 text-white shadow-lg shadow-library-600/20 transition-all"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        {user && (
          <nav className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none border-t border-slate-800/60">
            {currentNavTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-library-600 text-white shadow-md shadow-library-600/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-900 text-slate-200 border border-slate-700">
                      {tab.badge}
                    </span>
                  )}
                  {tab.fineBadge !== undefined && tab.fineBadge > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
                      {formatCurrency(tab.fineBadge)}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
};
