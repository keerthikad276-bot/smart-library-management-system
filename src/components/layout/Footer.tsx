import React from 'react';
import { BookOpen, Clock, Mail, MapPin, Phone } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-950 border-t border-slate-800/80 mt-16 text-slate-400 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Col */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-lg">
              <BookOpen className="w-5 h-5 text-library-400" />
              <span>Smart Library System</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Empowering students and librarians with real-time book tracking, automated loan return periods, and transparent fine management in Indian Rupee (₹).
            </p>
          </div>

          {/* Quick Info */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Library Hours</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-library-400" />
                <span>Mon - Fri: 8:00 AM - 8:00 PM</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Sat - Sun: 9:00 AM - 5:00 PM</span>
              </li>
            </ul>
          </div>

          {/* Contact & Location */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Contact & Location</h4>
            <ul className="space-y-2 text-xs">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-library-400" />
                <span>Central Library Building, Block A</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-library-400" />
                <span>+91 44 2257 8000</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-library-400" />
                <span>library-help@college.edu</span>
              </li>
            </ul>
          </div>

          {/* Rules Summary */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Borrowing Rules</h4>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>• Standard loan period: 14 Days</li>
              <li>• Default fine rate: ₹5.00 / day overdue</li>
              <li>• Maximum fine cap: ₹500.00</li>
              <li>• Single active copy limit per book per student</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-900 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Smart Library Book Management System. All rights reserved.</p>
          <p className="mt-2 sm:mt-0 font-mono">React + TypeScript + Supabase + Tailwind</p>
        </div>
      </div>
    </footer>
  );
};
