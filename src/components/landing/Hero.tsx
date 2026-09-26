import React, { useState } from 'react';
import { Search, BookOpen, ShieldCheck, Sparkles, ArrowRight, Zap, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface HeroProps {
  onSearch: (query: string) => void;
  onExplore: () => void;
  onOpenAuth: (view: 'login' | 'register') => void;
}

export const Hero: React.FC<HeroProps> = ({ onSearch, onExplore, onOpenAuth }) => {
  const { user, loginAsDemoStudent, loginAsDemoAdmin } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearch(searchQuery);
    } else {
      onExplore();
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 p-8 lg:p-12 shadow-2xl">
      {/* Background Decorative Glow */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-library-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
        {/* Top Feature Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-library-500/10 border border-library-500/30 text-library-300 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-library-400" />
          <span>Real-time Availability & Fine Management System</span>
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Smart College Library <br />
          <span className="bg-gradient-to-r from-library-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
            Book & Inventory Management
          </span>
        </h1>

        <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
          Instantly check book availability, borrow digital and physical copies, track 14-day due dates, calculate overdue fines in Indian Rupee (₹), and access librarian controls.
        </p>

        {/* Quick Book Search Bar */}
        <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto pt-2">
          <div className="relative flex items-center shadow-2xl rounded-2xl overflow-hidden bg-slate-950/90 border border-slate-700/80 focus-within:border-library-500">
            <Search className="absolute left-4 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search books by title, author, ISBN (e.g. Clean Code, Cormen)..."
              className="w-full pl-12 pr-32 py-4 text-sm bg-transparent text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              className="absolute right-2 px-5 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-md"
            >
              <span>Search Books</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {/* Action Buttons & Quick Demo Links */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          {!user ? (
            <>
              <button
                onClick={() => onOpenAuth('register')}
                className="px-6 py-3 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-sm transition-all shadow-lg shadow-library-600/30 flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                <span>Get Started (Register)</span>
              </button>
              <button
                onClick={loginAsDemoStudent}
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition-colors flex items-center gap-2"
              >
                <Zap className="w-4 h-4 text-emerald-400" />
                <span>Instant Student Demo</span>
              </button>
              <button
                onClick={loginAsDemoAdmin}
                className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition-colors flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-rose-400" />
                <span>Instant Admin Demo</span>
              </button>
            </>
          ) : (
            <button
              onClick={onExplore}
              className="px-6 py-3 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-sm transition-all shadow-lg shadow-library-600/30 flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Explore Book Catalog</span>
            </button>
          )}
        </div>

        {/* Feature Checkmarks */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 max-w-3xl mx-auto border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Real-time Availability</span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Exact Shelf Locations</span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Automated Fines (₹)</span>
          </div>
          <div className="flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Supabase Auth & RLS</span>
          </div>
        </div>
      </div>
    </div>
  );
};
