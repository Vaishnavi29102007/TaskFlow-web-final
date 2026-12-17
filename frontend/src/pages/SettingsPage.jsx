import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Mail, Save, Shield, User } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge } from '../components/StatusBadge';
import { formatDate, getInitials } from '../utils/formatters';

export default function SettingsPage() {
  const { user, updateCurrentUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdateName = async (e) => {
    e.preventDefault();
    setNameError('');
    if (!name.trim() || name.trim().length < 2) {
      setNameError('Name must be at least 2 characters.');
      return;
    }

    setSavingName(true);
    try {
      const { data } = await api.put(`/users/${user._id}`, { name: name.trim() });
      updateCurrentUser(data.user);
      toast.success('Profile name updated.');
    } catch (err) {
      setNameError(err.friendlyMessage || 'Failed to update profile name.');
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwords.currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }
    if (passwords.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.put(`/users/${user._id}`, {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      setPasswordError(err.friendlyMessage || 'Failed to change password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info('Signed out successfully.');
    navigate('/login');
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Profile Summary Card */}
      <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center text-xl font-bold text-white shadow-xl shadow-violet-600/25">
            {getInitials(user?.name)}
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-white">{user?.name}</h2>
              <RoleBadge role={user?.role} />
            </div>
            <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1">
              <Mail className="h-4 w-4" />
              {user?.email}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-200 transition-colors self-start sm:self-center"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Update Name */}
        <form onSubmit={handleUpdateName} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center">
              <User className="h-4.5 w-4.5 text-violet-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Profile Information</h3>
              <p className="text-xs text-slate-400">Update your display name</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {nameError && <p className="mt-1 text-xs text-rose-400">{nameError}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed opacity-75"
            />
          </div>

          <button
            type="submit"
            disabled={savingName}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-xs font-semibold text-white shadow-lg shadow-violet-600/20 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingName ? 'Saving...' : 'Save Name'}
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
              <KeyRound className="h-4.5 w-4.5 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Security & Password</h3>
              <p className="text-xs text-slate-400">Rotate your account password</p>
            </div>
          </div>

          {passwordError && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {passwordError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, currentPassword: e.target.value })
              }
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              placeholder="Minimum 6 characters"
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                setPasswords({ ...passwords, confirmPassword: e.target.value })
              }
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-xs font-semibold text-white shadow-lg shadow-cyan-600/20 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Account Permissions Summary */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="h-4.5 w-4.5 text-violet-300" />
          <h3 className="text-sm font-bold text-white">Account Role & Permissions</h3>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Your account has the <span className="text-white font-semibold">{user?.role}</span> role.{' '}
          {user?.role === 'admin'
            ? 'Administrators can view all workspace tasks, create and delete tasks, assign tasks to team members, manage member roles, and view organization-wide analytics.'
            : 'Members can view tasks assigned to them, update permitted task details, drag tasks across Kanban columns, monitor personal deadlines, and view personal analytics.'}
        </p>
      </div>
    </div>
  );
}
