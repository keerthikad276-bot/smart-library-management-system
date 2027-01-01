import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Mail,
  Hash,
  KeyRound,
  ArrowRight,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { isValidEmail } from '../../lib/utils';

const OTP_EXPIRY_SECONDS = 600; // 10 minutes display timer (configured in Supabase Auth)
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_RESENDS = 5;

export const StudentLoginPage: React.FC = () => {
  const { user, isConfigured, requestStudentOtp, verifyStudentOtp } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [rollNumber, setRollNumber] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [expiryLeft, setExpiryLeft] = useState(OTP_EXPIRY_SECONDS);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [sendCount, setSendCount] = useState(0);

  useEffect(() => {
    if (user?.role === 'student' && user.is_verified) {
      navigate('/student/dashboard', { replace: true });
    } else if (user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    if (step !== 'otp' || expiryLeft <= 0) return;
    const t = window.setInterval(() => setExpiryLeft(prev => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(t);
  }, [step, expiryLeft]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setInterval(() => setResendCooldown(prev => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(t);
  }, [resendCooldown]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanRoll) {
      setErrorMsg('Please enter your College Roll Number.');
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg('Please enter a valid College Email ID.');
      return;
    }
    if (sendCount >= MAX_RESENDS) {
      setErrorMsg('Maximum OTP attempts reached. Please wait and reload later.');
      return;
    }

    setLoading(true);
    const res = await requestStudentOtp(cleanRoll, cleanEmail);
    setLoading(false);

    if (!res.success) {
      setErrorMsg(res.message || 'Unable to send OTP.');
      return;
    }

    setSendCount(prev => prev + 1);
    setExpiryLeft(OTP_EXPIRY_SECONDS);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setOtp('');
    setStep('otp');
    setInfoMsg(res.message || `OTP sent to ${cleanEmail}. Check your inbox and spam folder.`);
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || sendCount >= MAX_RESENDS || loading) return;
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    const res = await requestStudentOtp(rollNumber, email);
    setLoading(false);

    if (!res.success) {
      setErrorMsg(res.message || 'Failed to resend OTP.');
      return;
    }

    setSendCount(prev => prev + 1);
    setExpiryLeft(OTP_EXPIRY_SECONDS);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
    setInfoMsg('A fresh verification code has been sent to your registered email.');
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (expiryLeft <= 0) {
      setErrorMsg('This verification code has expired. Please request a new OTP.');
      return;
    }

    setLoading(true);
    const res = await verifyStudentOtp(email, otp);
    setLoading(false);

    if (!res.success) {
      setErrorMsg(res.message || 'Verification failed.');
      return;
    }

    navigate('/student/dashboard', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle Ambient Background */}
      <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] rounded-full bg-library-600/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-indigo-600/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-800/80 bg-slate-900/75 backdrop-blur-xl shadow-2xl">
        {/* Left Brand Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 bg-gradient-to-br from-slate-900 via-library-950/70 to-slate-950 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-slate-800/80">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-gradient-to-tr from-library-600 to-sky-500 text-white shadow-lg shadow-library-600/25">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white">SmartLib</h1>
                <p className="text-xs text-library-300 font-medium">Central College Library Portal</p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight">
                Your Academic Library,{' '}
                <span className="bg-gradient-to-r from-library-300 to-emerald-400 bg-clip-text text-transparent">
                  Simplified.
                </span>
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                Search textbooks by title, author, or ISBN, check live rack availability, request books online, track due dates and ₹5/day overdue fines, and message the library desk directly.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-300">
            {[
              'Verified College Roll Number & Email OTP sign-in',
              'Real-time book copy availability & rack locations',
              'Online book requests, borrowing history & fine alerts',
              'Direct real-time chat with college librarians',
            ].map(item => (
              <div key={item} className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Login Form Panel (Student-Only — NO Admin Login link) */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-library-500/10 border border-library-500/30 text-library-300 text-[11px] font-semibold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Student Verification Portal
              </span>
              <h3 className="text-2xl font-bold text-white mt-3">
                {step === 'credentials' ? 'Student Sign In' : 'Verify One-Time Code'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {step === 'credentials'
                  ? 'Enter your registered College Roll Number and College Email ID to receive a real OTP.'
                  : `We sent a verification code to ${email.trim().toLowerCase()}.`}
              </p>
            </div>

            {!isConfigured && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-100">Supabase connection required</p>
                  <p className="text-amber-200/90 mt-0.5">
                    Configure <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to enable real email OTP sign-in.
                  </p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{infoMsg}</span>
              </div>
            )}

            {step === 'credentials' ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div>
                  <label htmlFor="roll-number" className="block text-xs font-medium text-slate-300 mb-1.5">
                    College Roll Number
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      id="roll-number"
                      type="text"
                      value={rollNumber}
                      onChange={e => setRollNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. 24CSE001"
                      autoComplete="username"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm font-mono uppercase focus:outline-none focus:border-library-500 transition-colors"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="student-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    College Email ID
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      id="student-email"
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@college.edu"
                      autoComplete="email"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-library-500 transition-colors"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-60 text-white font-semibold text-sm transition-all shadow-lg shadow-library-600/25 flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Verifying & Sending OTP...' : 'Send Verification OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label htmlFor="otp-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Verification Code (OTP)
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      id="otp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={8}
                      value={otp}
                      onChange={e => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-base font-mono tracking-[0.25em] focus:outline-none focus:border-library-500 transition-colors"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className={`inline-flex items-center gap-1.5 ${expiryLeft <= 60 ? 'text-rose-400' : ''}`}>
                    <Clock className="w-3.5 h-3.5" />
                    {expiryLeft > 0 ? `Expires in ${formatTimer(expiryLeft)}` : 'OTP expired'}
                  </span>
                  <span>
                    Attempts: {sendCount}/{MAX_RESENDS}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length < 6 || expiryLeft <= 0}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-semibold text-sm transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                >
                  <span>{loading ? 'Verifying...' : 'Verify & Open Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between pt-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('credentials');
                      setOtp('');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-slate-400 hover:text-white inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Change details
                  </button>

                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || sendCount >= MAX_RESENDS || loading}
                    className="text-library-400 hover:text-library-300 disabled:text-slate-500 inline-flex items-center gap-1 font-medium"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800/80 text-center">
              Protected by College Roster Verification & Supabase Email OTP. Trouble signing in? Contact the Central Library Help Desk.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
