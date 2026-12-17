import { Calendar, Clock, Edit3, Trash2, User, X } from 'lucide-react';
import { PriorityBadge, StatusBadge } from './StatusBadge';
import { formatDate, formatDateTime, getDeadlineMeta, getInitials } from '../utils/formatters';

export default function TaskDetailModal({
  task,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  isAdmin = false,
}) {
  if (!isOpen || !task) return null;

  const deadline = getDeadlineMeta(task.dueDate, task.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="glass-card w-full max-w-xl rounded-2xl p-6 relative my-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {deadline.isOverdue && (
              <span className="rounded-full bg-rose-500/20 border border-rose-500/35 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                Overdue
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 className="mt-4 text-2xl font-bold text-white leading-snug">{task.title}</h2>

        <div className="mt-4 rounded-xl bg-white/[0.03] border border-white/10 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            Description
          </p>
          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
            {task.description || 'No description provided for this task.'}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mb-2">
              <User className="h-3.5 w-3.5 text-violet-400" />
              Assigned Member
            </p>
            {task.assignedTo ? (
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white">
                  {getInitials(task.assignedTo.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{task.assignedTo.name}</p>
                  <p className="text-xs text-slate-400 truncate">{task.assignedTo.email}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Unassigned</p>
            )}
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5">
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mb-2">
              <Calendar className="h-3.5 w-3.5 text-cyan-400" />
              Due Date
            </p>
            <p
              className={`text-sm font-medium ${
                deadline.isOverdue
                  ? 'text-rose-300'
                  : deadline.isUrgent
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {task.dueDate ? formatDate(task.dueDate) : 'No deadline set'}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Created by {task.createdBy?.name || 'Admin'}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Created {formatDateTime(task.createdAt)}
          </span>
          <span>Updated {formatDateTime(task.updatedAt)}</span>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Move status:</label>
            <select
              value={task.status}
              onChange={(e) => onStatusChange(task._id, e.target.value)}
              className="input-dark rounded-lg px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-400/30 bg-violet-500/15 hover:bg-violet-500/25 text-xs font-semibold text-violet-200 transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Task
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onDelete(task)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-400/30 bg-rose-500/15 hover:bg-rose-500/25 text-xs font-semibold text-rose-200 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
