import { useEffect, useState } from 'react';
import { X, UserPlus, Shield } from 'lucide-react';

export default function MemberModal({
  isOpen,
  onClose,
  onSubmit,
  initialMember = null,
  loading = false,
}) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialMember) {
        setForm({
          name: initialMember.name || '',
          email: initialMember.email || '',
          password: '',
          role: initialMember.role || 'user',
        });
      } else {
        setForm({ name: '', email: '', password: '', role: 'user' });
      }
      setErrors({});
    }
  }, [isOpen, initialMember]);

  if (!isOpen) return null;

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }
    if (!initialMember) {
      if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
        next.email = 'Valid email address is required.';
      }
      if (!form.password || form.password.length < 6) {
        next.password = 'Password must be at least 6 characters.';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    if (initialMember) {
      onSubmit({ name: form.name.trim(), role: form.role });
    } else {
      onSubmit({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="glass-card w-full max-w-md rounded-2xl p-6 relative">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-violet-500/20 border border-violet-400/30 flex items-center justify-center">
              <UserPlus className="h-4 w-4 text-violet-300" />
            </div>
            <h2 className="text-lg font-bold text-white">
              {initialMember ? 'Edit Team Member' : 'Add Team Member'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="text-slate-400 hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Alex Morgan"
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-rose-400">{errors.name}</p>}
          </div>

          {!initialMember && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="alex@company.com"
                  className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                {errors.email && <p className="mt-1 text-xs text-rose-400">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Initial Password
                </label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-rose-400">{errors.password}</p>
                )}
              </div>
            </>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              <Shield className="h-3.5 w-3.5 text-violet-400" />
              Workspace Role
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            >
              <option value="user">Member (View & update assigned tasks)</option>
              <option value="admin">Admin (Full workspace control)</option>
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-white/10 text-sm text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 disabled:opacity-50 flex items-center gap-2"
            >
              {loading && (
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              )}
              {initialMember ? 'Save Member' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
