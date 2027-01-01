import React, { useState } from 'react';
import { Lock, ShieldCheck, CheckCircle2, AlertCircle, KeyRound, Mail, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLibrary } from '../../context/LibraryContext';
import { Badge } from '../ui/Badge';
import { formatCurrency, validatePasswordStrength } from '../../lib/utils';

export const AdminSettings: React.FC = () => {
  const { user, changeAdminPassword, sendAdminPasswordReset } = useAuth();
  const { fineSettings, updateFineSettings, showToast } = useLibrary();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const [finePerDay, setFinePerDay] = useState<number>(fineSettings.fine_per_day);
  const [maxFineAmount, setMaxFineAmount] = useState<number>(fineSettings.max_fine_amount);
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(fineSettings.grace_period_days);
  const [fineLoading, setFineLoading] = useState(false);

  React.useEffect(() => {
    setFinePerDay(fineSettings.fine_per_day);
    setMaxFineAmount(fineSettings.max_fine_amount);
    setGracePeriodDays(fineSettings.grace_period_days);
  }, [fineSettings]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    if (!currentPassword) {
      setPwdError('Please enter your current password.');
      return;
    }

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      setPwdError(strengthError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdError('New password and confirm password do not match.');
      return;
    }

    setPwdLoading(true);
    const res = await changeAdminPassword(currentPassword, newPassword);
    setPwdLoading(false);

    if (!res.success) {
      setPwdError(res.message || 'Could not update password.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdSuccess(res.message || 'Password changed successfully.');
    showToast('Password Changed', 'Your old password is no longer valid.', 'success');
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    const res = await sendAdminPasswordReset(user.email);
    showToast(
      res.success ? 'Recovery Email Sent' : 'Failed to Send',
      res.message,
      res.success ? 'success' : 'error'
    );
  };

  const handleFineSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFineLoading(true);
    await updateFineSettings({
      fine_per_day: finePerDay,
      max_fine_amount: maxFineAmount,
      grace_period_days: gracePeriodDays,
    });
    setFineLoading(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Administrator Settings</h1>
        <p className="text-xs text-slate-400 mt-1">
          Manage your librarian account security, update passwords during handover, and configure library fine rules.
        </p>
      </div>

      {/* Account Overview */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 flex items-center justify-center font-bold text-lg">
            {user?.full_name?.charAt(0) || 'A'}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{user?.full_name}</h3>
            <p className="text-xs text-slate-400">{user?.email}</p>
          </div>
        </div>
        <Badge status="admin" size="sm" />
      </div>

      {/* Change Password Card */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <div className="p-2 rounded-xl bg-library-500/15 text-library-400">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Change Administrator Password</h2>
            <p className="text-xs text-slate-400">
              Recommended immediately after handover. Your old password will stop working right after saving.
            </p>
          </div>
        </div>

        {pwdError && (
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{pwdError}</span>
          </div>
        )}

        {pwdSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{pwdSuccess}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label htmlFor="current-password" className="block text-xs font-medium text-slate-300 mb-1.5">
              Current Password *
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
              <input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Enter current password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-library-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                New Password *
              </label>
              <input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Min 8 chars, A-Z, a-z, 0-9"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-library-500"
                required
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm New Password *
              </label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Repeat new password"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-library-500"
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleSendResetEmail}
              className="text-xs text-slate-400 hover:text-library-300 inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              Send password recovery email instead
            </button>

            <button
              type="submit"
              disabled={pwdLoading}
              className="px-5 py-2.5 rounded-xl bg-library-600 hover:bg-library-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-2 shadow-lg"
            >
              <ShieldCheck className="w-4 h-4" />
              {pwdLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Fine Rules Quick Settings */}
      <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-4">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Library Fine Policy</h2>
            <p className="text-xs text-slate-400">
              Current rule: {formatCurrency(fineSettings.fine_per_day)} per overdue day, max cap{' '}
              {formatCurrency(fineSettings.max_fine_amount)}.
            </p>
          </div>
        </div>

        <form onSubmit={handleFineSave} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Rate per Day (₹)</label>
            <input
              type="number"
              min={0}
              step="1"
              value={finePerDay}
              onChange={e => setFinePerDay(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Maximum Cap (₹)</label>
            <input
              type="number"
              min={0}
              step="10"
              value={maxFineAmount}
              onChange={e => setMaxFineAmount(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Grace Period (Days)</label>
            <input
              type="number"
              min={0}
              step="1"
              value={gracePeriodDays}
              onChange={e => setGracePeriodDays(parseInt(e.target.value, 10) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono focus:outline-none focus:border-library-500"
            />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={fineLoading}
              className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-60 text-white font-semibold"
            >
              {fineLoading ? 'Saving Policy...' : 'Save Fine Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
