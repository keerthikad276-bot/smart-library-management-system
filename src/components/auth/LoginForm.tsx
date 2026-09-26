import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types';
import { LogIn, ShieldAlert, User, Lock, Sparkles } from 'lucide-react';

interface LoginFormProps {
  onSuccess: () => void;
  onSwitchToRegister: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onSuccess, onSwitchToRegister }) => {
  const { login, loginAsDemoStudent, loginAsDemoAdmin } = useAuth();
  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    const res = await login(email, password, role);
    setLoading(false);

    if (res.success) {
      onSuccess();
    } else {
      setErrorMsg(res.message || 'Invalid credentials');
    }
  };

  return (
    <div className="space-y-6">
      {/* Role Selection Tabs */}
      <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
        <button
          type="button"
          onClick={() => { setRole('student'); setEmail('aravind.s@college.edu'); }}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            role === 'student' ? 'bg-library-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Student Portal</span>
        </button>
        <button
          type="button"
          onClick={() => { setRole('admin'); setEmail('librarian@college.edu'); }}
          className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
            role === 'admin' ? 'bg-rose-600 text-white shadow' : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Admin / Librarian</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* 1-Click Demo Buttons */}
      <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-amber-400 font-semibold">
          <Sparkles className="w-4 h-4" />
          <span>Instant 1-Click Demo Sign-in:</span>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => { loginAsDemoStudent(); onSuccess(); }}
            className="px-3 py-2 rounded-lg bg-library-500/10 hover:bg-library-500/20 text-library-300 border border-library-500/30 text-xs font-medium transition-colors text-left"
          >
            👨‍🎓 Demo Student
          </button>
          <button
            type="button"
            onClick={() => { loginAsDemoAdmin(); onSuccess(); }}
            className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-medium transition-colors text-left"
          >
            🛡️ Demo Librarian
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
          <div className="relative">
            <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="user@college.edu"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-library-500"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-library-500"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-library-600 hover:bg-library-500 text-white font-semibold text-sm transition-all shadow-lg shadow-library-600/30 flex items-center justify-center gap-2"
        >
          <LogIn className="w-4 h-4" />
          <span>{loading ? 'Signing in...' : `Log In as ${role === 'admin' ? 'Librarian' : 'Student'}`}</span>
        </button>
      </form>

      <div className="text-center pt-2 text-xs text-slate-400">
        Don't have an account yet?{' '}
        <button onClick={onSwitchToRegister} className="text-library-400 hover:underline font-semibold">
          Create Account
        </button>
      </div>
    </div>
  );
};
