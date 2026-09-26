import React from 'react';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ToastProps {
  toast: { title: string; desc?: string; type: 'success' | 'error' | 'info' } | null;
}

export const NotificationToast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
    info: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
  };

  const borderStyles = {
    success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-100',
    error: 'border-rose-500/40 bg-slate-900/95 text-rose-100',
    info: 'border-sky-500/40 bg-slate-900/95 text-sky-100',
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-bounce-subtle">
      <div
        className={cn(
          'flex items-start gap-3 p-4 rounded-xl border shadow-2xl backdrop-blur-md',
          borderStyles[toast.type]
        )}
      >
        {icons[toast.type]}
        <div>
          <h4 className="text-sm font-semibold">{toast.title}</h4>
          {toast.desc && <p className="mt-0.5 text-xs text-slate-300">{toast.desc}</p>}
        </div>
      </div>
    </div>
  );
};
