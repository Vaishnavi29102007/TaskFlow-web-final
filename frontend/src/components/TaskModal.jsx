import { useEffect, useState } from 'react';
import { X, Calendar, User, Flag, Layers } from 'lucide-react';
import { toDateInputValue } from '../utils/formatters';

export default function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  members = [],
  isAdmin = false,
  loading = false,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'To Do',
    assignedTo: '',
    dueDate: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialTask) {
        setForm({
          title: initialTask.title || '',
          description: initialTask.description || '',
          priority: initialTask.priority || 'Medium',
          status: initialTask.status || 'To Do',
          assignedTo: initialTask.assignedTo?._id || initialTask.assignedTo || '',
          dueDate: toDateInputValue(initialTask.dueDate),
        });
      } else {
        setForm({
          title: '',
          description: '',
          priority: 'Medium',
          status: 'To Do',
          assignedTo: '',
          dueDate: '',
        });
      }
      setErrors({});
    }
  }, [isOpen, initialTask]);

  if (!isOpen) return null;

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) {
      nextErrors.title = 'Task title is required.';
    } else if (form.title.trim().length < 2) {
      nextErrors.title = 'Title must be at least 2 characters.';
    }
    if (form.description.length > 2000) {
      nextErrors.description = 'Description cannot exceed 2000 characters.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate ? form.dueDate : null,
    };

    if (isAdmin) {
      payload.assignedTo = form.assignedTo || null;
    }

    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="glass-card w-full max-w-xl rounded-2xl p-6 relative my-8">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-white">
              {initialTask ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {initialTask
                ? 'Update task details and track progress.'
                : 'Fill in the details below to add a task to the workspace.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Task Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Launch analytics dashboard v2"
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-400">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Add acceptance criteria, links, or notes for the assignee..."
              className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm resize-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-400">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                <Flag className="h-3.5 w-3.5 text-pink-400" />
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                <Layers className="h-3.5 w-3.5 text-cyan-400" />
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                <User className="h-3.5 w-3.5 text-violet-400" />
                Assigned To
              </label>
              {isAdmin ? (
                <select
                  value={form.assignedTo}
                  onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                  className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name} ({member.role})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed">
                  {initialTask?.assignedTo?.name || 'Assigned to you'} (Admin manages assignment)
                </div>
              )}
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-400" />
                Due Date
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="input-dark w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-sm font-medium text-slate-300 hover:bg-white/5 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition-all disabled:opacity-60 flex items-center gap-2"
            >
              {loading && (
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              )}
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
