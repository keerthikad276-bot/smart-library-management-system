import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  subtitle?: string;
  trend?: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'purple' | 'info';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  subtitle,
  variant = 'primary',
  onClick
}) => {
  const variantStyles = {
    primary: 'from-library-600/20 to-library-900/10 border-library-500/30 text-library-400',
    success: 'from-emerald-600/20 to-emerald-900/10 border-emerald-500/30 text-emerald-400',
    warning: 'from-amber-600/20 to-amber-900/10 border-amber-500/30 text-amber-400',
    danger: 'from-rose-600/20 to-rose-900/10 border-rose-500/30 text-rose-400',
    purple: 'from-purple-600/20 to-purple-900/10 border-purple-500/30 text-purple-400',
    info: 'from-sky-600/20 to-sky-900/10 border-sky-500/30 text-sky-400',
  };

  return (
    <div
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-2xl border p-5 bg-gradient-to-br transition-all duration-300 shadow-lg group',
        variantStyles[variant],
        onClick && 'cursor-pointer hover:-translate-y-1 hover:shadow-library-500/10'
      )}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</p>
          <h3 className="mt-2 text-2xl lg:text-3xl font-bold tracking-tight text-white">{value}</h3>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className={cn('p-3.5 rounded-xl bg-slate-900/80 border border-white/10 group-hover:scale-110 transition-transform')}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
};
