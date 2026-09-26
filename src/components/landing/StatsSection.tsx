import React from 'react';
import { BookOpen, Users, Clock, CheckCircle } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';

export const StatsSection: React.FC = () => {
  const { adminStats } = useLibrary();

  const stats = [
    { label: 'Total Books in Catalog', value: adminStats.totalBooks, icon: BookOpen, color: 'text-library-400' },
    { label: 'Total Copies Managed', value: adminStats.totalCopies, icon: CheckCircle, color: 'text-emerald-400' },
    { label: 'Available Copies Now', value: adminStats.availableCopies, icon: Clock, color: 'text-sky-400' },
    { label: 'Registered Students', value: adminStats.totalStudents, icon: Users, color: 'text-purple-400' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
      {stats.map((item, idx) => {
        const Icon = item.icon;
        return (
          <div
            key={idx}
            className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2 backdrop-blur-sm"
          >
            <div className={`mx-auto w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center ${item.color}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h4 className="text-2xl font-bold text-white">{item.value}</h4>
            <p className="text-xs text-slate-400 font-medium">{item.label}</p>
          </div>
        );
      })}
    </div>
  );
};
