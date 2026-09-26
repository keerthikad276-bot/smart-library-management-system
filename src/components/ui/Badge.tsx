import React from 'react';
import { cn } from '../../lib/utils';
import type { BorrowStatus, FineStatus } from '../../types';

type BadgeType = BorrowStatus | FineStatus | 'Available' | 'admin' | 'student';

interface BadgeProps {
  status: BadgeType | string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Badge: React.FC<BadgeProps> = ({ status, className, size = 'md' }) => {
  const getStyles = () => {
    switch (status) {
      case 'Available':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'borrowed':
      case 'Borrowed':
        return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      case 'returned':
      case 'Returned':
      case 'Paid':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'overdue':
      case 'Overdue':
      case 'Pending':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse-subtle';
      case 'Partially Paid':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'Waived':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'admin':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20 font-semibold';
      case 'student':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20 font-semibold';
      default:
        return 'bg-slate-700/50 text-slate-300 border-slate-600/30';
    }
  };

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs font-medium',
    lg: 'px-3 py-1.5 text-sm font-medium'
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border shadow-sm backdrop-blur-sm uppercase tracking-wide',
        getStyles(),
        sizeStyles[size],
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
};
