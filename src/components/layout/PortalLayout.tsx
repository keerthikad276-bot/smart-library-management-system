import React from 'react';
import { Outlet } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { NotificationToast } from '../ui/NotificationToast';
import { useLibrary } from '../../context/LibraryContext';

export const PortalLayout: React.FC = () => {
  const { error, loading, refreshAll, toastMessage } = useLibrary();

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 font-sans selection:bg-library-500 selection:text-white">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              onClick={refreshAll}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Retry
            </button>
          </div>
        )}

        <Outlet />
      </main>

      <Footer />
      <NotificationToast toast={toastMessage} />
    </div>
  );
};
