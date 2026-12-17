import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListChecks,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SectionLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import TaskDetailModal from '../components/TaskDetailModal';
import TaskModal from '../components/TaskModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, getDeadlineMeta, getInitials } from '../utils/formatters';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function DeadlinesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('agenda'); // 'agenda' | 'calendar'

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const [detailTask, setDetailTask] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadDeadlines = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, usersRes] = await Promise.all([
        api.get('/tasks', { params: { sort: 'dueDateAsc' } }),
        api.get('/users'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setMembers(usersRes.data.users || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load deadlines.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDeadlines();
  }, [loadDeadlines]);

  const { overdueTasks, upcomingTasks } = useMemo(() => {
    const now = new Date();
    const withDue = tasks
      .filter((t) => t.dueDate && t.status !== 'Completed')
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    return {
      overdueTasks: withDue.filter((t) => new Date(t.dueDate) < now),
      upcomingTasks: withDue.filter((t) => new Date(t.dueDate) >= now),
    };
  }, [tasks]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < firstDayIdx; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(year, month, day);
      const dayKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayTasks = tasks.filter((t) => {
        if (!t.dueDate) return false;
        const d = new Date(t.dueDate);
        return (
          d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
        );
      });
      cells.push({ day, dateObj, dayKey, tasks: dayTasks });
    }
    return cells;
  }, [currentMonth, tasks]);

  const handleStatusChange = async (taskId, status) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.task : t)));
      if (detailTask?._id === taskId) setDetailTask(data.task);
      toast.success(`Task marked as ${status}.`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to update task status.');
    }
  };

  const handleSaveTask = async (payload) => {
    if (!editingTask) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/tasks/${editingTask._id}`, payload);
      setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
      setEditingTask(null);
      toast.success('Task updated.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      setTasks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
      toast.success('Task deleted.');
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete task.');
    } finally {
      setSaving(false);
    }
  };

  const renderDeadlineCard = (task) => {
    const meta = getDeadlineMeta(task.dueDate, task.status);
    return (
      <div
        key={task._id}
        onClick={() => setDetailTask(task)}
        className={`glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 ${
          meta.isOverdue
            ? 'border-rose-500/40 bg-rose-500/[0.06]'
            : meta.isUrgent
              ? 'border-amber-500/40 bg-amber-500/[0.05]'
              : 'hover:border-violet-400/35'
        }`}
      >
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
            {meta.isOverdue && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200">
                <AlertTriangle className="h-3 w-3" />
                Overdue
              </span>
            )}
            {!meta.isOverdue && meta.isUrgent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/35 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                <Clock className="h-3 w-3" />
                Urgent
              </span>
            )}
          </div>
          <h4 className="text-base font-bold text-white truncate">{task.title}</h4>
          {task.description && (
            <p className="text-xs text-slate-400 line-clamp-1">{task.description}</p>
          )}
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
          <span
            className={`text-sm font-bold ${
              meta.isOverdue
                ? 'text-rose-300'
                : meta.isUrgent
                  ? 'text-amber-300'
                  : 'text-cyan-300'
            }`}
          >
            {formatDate(task.dueDate)}
          </span>
          {task.assignedTo ? (
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <div className="h-5 w-5 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-[9px] font-bold text-white">
                {getInitials(task.assignedTo.name)}
              </div>
              <span>{task.assignedTo.name}</span>
            </div>
          ) : (
            <span className="text-xs text-slate-500">Unassigned</span>
          )}
        </div>
      </div>
    );
  };

  if (loading) {
    return <SectionLoader message="Loading deadlines and schedule..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Deadlines & Timeline</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {overdueTasks.length} overdue &middot; {upcomingTasks.length} upcoming active tasks
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('agenda')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'agenda'
                ? 'bg-violet-600/30 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            Agenda View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              viewMode === 'calendar'
                ? 'bg-violet-600/30 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <CalendarIcon className="h-4 w-4" />
            Calendar View
          </button>
        </div>
      </div>

      {viewMode === 'agenda' ? (
        overdueTasks.length === 0 && upcomingTasks.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No pending deadlines"
            description="All scheduled tasks are completed or have no due date assigned."
          />
        ) : (
          <div className="space-y-8">
            {/* Overdue Section */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
                <h3 className="text-base font-bold text-white">
                  Overdue Tasks ({overdueTasks.length})
                </h3>
              </div>

              {overdueTasks.length === 0 ? (
                <div className="glass-card rounded-2xl p-5 text-sm text-emerald-300 border-emerald-500/20">
                  Great job! There are zero overdue tasks right now.
                </div>
              ) : (
                <div className="space-y-3">{overdueTasks.map(renderDeadlineCard)}</div>
              )}
            </section>

            {/* Upcoming Section */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">
                  Upcoming Deadlines ({upcomingTasks.length})
                </h3>
              </div>

              {upcomingTasks.length === 0 ? (
                <div className="glass-card rounded-2xl p-5 text-sm text-slate-400">
                  No upcoming deadlines scheduled.
                </div>
              ) : (
                <div className="space-y-3">{upcomingTasks.map(renderDeadlineCard)}</div>
              )}
            </section>
          </div>
        )
      ) : (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">
              {currentMonth.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="p-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                }}
                className="px-3 py-1.5 rounded-xl border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/5"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() =>
                  setCurrentMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="p-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-1.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell, idx) => {
              if (!cell) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-24 rounded-xl bg-white/[0.01] border border-white/[0.04]"
                  />
                );
              }
              const today = new Date();
              const isToday =
                cell.dateObj.getDate() === today.getDate() &&
                cell.dateObj.getMonth() === today.getMonth() &&
                cell.dateObj.getFullYear() === today.getFullYear();

              return (
                <div
                  key={cell.dayKey}
                  className={`min-h-24 rounded-xl border p-2 flex flex-col gap-1.5 ${
                    isToday
                      ? 'border-cyan-400/50 bg-cyan-500/[0.08]'
                      : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <span
                    className={`text-xs font-bold ${
                      isToday ? 'text-cyan-300' : 'text-slate-300'
                    }`}
                  >
                    {cell.day}
                  </span>
                  <div className="space-y-1 overflow-y-auto max-h-20">
                    {cell.tasks.map((t) => {
                      const meta = getDeadlineMeta(t.dueDate, t.status);
                      return (
                        <button
                          key={t._id}
                          type="button"
                          onClick={() => setDetailTask(t)}
                          className={`w-full text-left px-1.5 py-1 rounded-md text-[10px] font-medium truncate transition-colors ${
                            t.status === 'Completed'
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : meta.isOverdue
                                ? 'bg-rose-500/25 text-rose-200'
                                : meta.isUrgent
                                  ? 'bg-amber-500/25 text-amber-200'
                                  : 'bg-violet-500/25 text-violet-100'
                          }`}
                          title={t.title}
                        >
                          {t.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <TaskDetailModal
        task={detailTask}
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        onEdit={(t) => {
          setDetailTask(null);
          setEditingTask(t);
        }}
        onDelete={(t) => {
          setDetailTask(null);
          setDeleteTarget(t);
        }}
        onStatusChange={handleStatusChange}
        isAdmin={isAdmin}
      />

      <TaskModal
        isOpen={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        members={members}
        isAdmin={isAdmin}
        loading={saving}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        loading={saving}
      />
    </div>
  );
}
