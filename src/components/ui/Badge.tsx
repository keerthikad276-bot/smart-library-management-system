import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  status: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Badge: React.FC<BadgeProps> = ({ status, className, size = 'md' }) => {
  const normalized = status.toLowerCase();

  const getStyles = () => {
    switch (normalized) {
      case 'available':
      case 'returned':
      case 'paid':
      case 'issued':
      case 'approved':
      case 'active':
      case 'open':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'borrowed':
      case 'reserved':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/25';
      case 'overdue':
      case 'unavailable':
      case 'rejected':
      case 'lost':
      case 'damaged':
      case 'inactive':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      case 'pending':
      case 'maintenance':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'partially paid':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25';
      case 'waived':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/25';
      case 'cancelled':
      case 'resolved':
        return 'bg-slate-600/20 text-slate-400 border-slate-600/30';
      case 'admin':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30 font-semibold';
      case 'student':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30 font-semibold';
      default:
        return 'bg-slate-700/40 text-slate-300 border-slate-600/30';
    }
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs font-medium',
    lg: 'px-3 py-1.5 text-sm font-medium',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border shadow-sm uppercase tracking-wide whitespace-nowrap',
        getStyles(),
        sizeStyles[size],
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />
      {status}
    </span>
  );
};
