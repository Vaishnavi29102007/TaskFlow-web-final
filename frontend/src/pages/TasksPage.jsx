import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  CheckSquare,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { SectionLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, getDeadlineMeta, getInitials } from '../utils/formatters';

export default function TasksPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Filters & Search
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');
  const [deadlineFilter, setDeadlineFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(async () => {
    try {
      const { data } = await api.get('/users');
      setMembers(data.users || []);
    } catch {
      // Non-fatal if team roster fails; tasks still load
    }
  }, []);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        sort: sortBy,
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (isAdmin && assigneeFilter !== 'all') params.assignedTo = assigneeFilter;
      if (deadlineFilter !== 'all') params.deadline = deadlineFilter;

      const { data } = await api.get('/tasks', { params });
      setTasks(data.tasks || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, priorityFilter, assigneeFilter, deadlineFilter, sortBy, isAdmin]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setAssigneeFilter('all');
    setDeadlineFilter('all');
    setSortBy('newest');
  };

  const handleSaveTask = async (payload) => {
    setSaving(true);
    try {
      if (editingTask) {
        const { data } = await api.put(`/tasks/${editingTask._id}`, payload);
        setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
        if (detailTask?._id === data.task._id) setDetailTask(data.task);
        toast.success('Task updated successfully.');
      } else {
        await api.post('/tasks', payload);
        toast.success('Task created successfully.');
        await fetchTasks();
      }
      setTaskModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save task.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.task : t)));
      if (detailTask?._id === taskId) setDetailTask(data.task);
      toast.success(`Moved task to ${newStatus}.`);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to update task status.');
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/tasks/${deleteTarget._id}`);
      setTasks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      if (detailTask?._id === deleteTarget._id) setDetailTask(null);
      toast.success('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to delete task.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const openEditModal = (task) => {
    setDetailTask(null);
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">
            {isAdmin ? 'All Team Tasks' : 'My Assigned Tasks'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} matching current filters
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-violet-600/30 text-white' : 'text-slate-400 hover:text-white'
              }`}
              aria-label="Card view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-violet-600/30 text-white' : 'text-slate-400 hover:text-white'
              }`}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition-all"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
          <div className="xl:col-span-2 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title..."
              className="input-dark w-full rounded-xl pl-10 pr-4 py-2 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-dark rounded-xl px-3 py-2 text-sm"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input-dark rounded-xl px-3 py-2 text-sm"
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          {isAdmin ? (
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="input-dark rounded-xl px-3 py-2 text-sm"
              aria-label="Filter by assignee"
            >
              <option value="all">All Members</option>
              <option value="unassigned">Unassigned</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={deadlineFilter}
              onChange={(e) => setDeadlineFilter(e.target.value)}
              className="input-dark rounded-xl px-3 py-2 text-sm"
              aria-label="Filter by deadline"
            >
              <option value="all">All Deadlines</option>
              <option value="overdue">Overdue</option>
              <option value="today">Due Today</option>
              <option value="week">Due This Week</option>
              <option value="upcoming">Upcoming</option>
            </select>
          )}

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-dark flex-1 rounded-xl px-3 py-2 text-sm"
              aria-label="Sort tasks"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="dueDateAsc">Due Date (Earliest)</option>
              <option value="dueDateDesc">Due Date (Latest)</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="p-2 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-400">Deadline filter:</span>
            {[
              { id: 'all', label: 'All' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'today', label: 'Due Today' },
              { id: 'week', label: 'This Week' },
              { id: 'upcoming', label: 'Upcoming' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDeadlineFilter(item.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  deadlineFilter === item.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/35'
                    : 'bg-white/[0.03] text-slate-400 border border-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tasks Display */}
      {loading ? (
        <SectionLoader message="Fetching tasks from MongoDB..." />
      ) : error ? (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-sm text-rose-300 mb-4">{error}</p>
          <button
            type="button"
            onClick={fetchTasks}
            className="px-4 py-2 rounded-xl bg-violet-600 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description={
            isAdmin
              ? 'Create your first task or adjust your search and filter settings.'
              : 'You have no tasks matching these filters right now.'
          }
          action={
            isAdmin && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tasks.map((task) => {
            const deadline = getDeadlineMeta(task.dueDate, task.status);
            return (
              <div
                key={task._id}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-violet-400/35 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <StatusBadge status={task.status} />
                    <PriorityBadge priority={task.priority} />
                  </div>

                  <h3
                    onClick={() => setDetailTask(task)}
                    className="text-base font-bold text-white hover:text-cyan-300 cursor-pointer transition-colors line-clamp-2"
                  >
                    {task.title}
                  </h3>

                  <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {task.description || 'No description added.'}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {task.assignedTo ? (
                        <>
                          <div className="h-6 w-6 rounded-full bg-gradient-to-br from-violet-500 to-cyan-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                            {getInitials(task.assignedTo.name)}
                          </div>
                          <span className="text-slate-300 truncate">{task.assignedTo.name}</span>
                        </>
                      ) : (
                        <span className="text-slate-500">Unassigned</span>
                      )}
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 font-medium shrink-0 ${
                        deadline.isOverdue
                          ? 'text-rose-300'
                          : deadline.isUrgent
                            ? 'text-amber-300'
                            : 'text-slate-400'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      className="input-dark rounded-lg px-2.5 py-1.5 text-xs"
                      aria-label={`Change status for ${task.title}`}
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDetailTask(task)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/5 transition-colors"
                        title="View details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-white/5 transition-colors"
                        title="Edit task"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(task)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete task"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.02] text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Task</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Priority</th>
                  <th className="px-4 py-3.5">Assignee</th>
                  <th className="px-4 py-3.5">Due Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {tasks.map((task) => {
                  const deadline = getDeadlineMeta(task.dueDate, task.status);
                  return (
                    <tr key={task._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4 max-w-xs">
                        <p
                          onClick={() => setDetailTask(task)}
                          className="font-semibold text-white hover:text-cyan-300 cursor-pointer truncate"
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-400 truncate mt-0.5">
                          Created {formatDate(task.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          className="input-dark rounded-lg px-2.5 py-1 text-xs"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>
                      <td className="px-4 py-4">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-300">
                        {task.assignedTo ? task.assignedTo.name : 'Unassigned'}
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <span
                          className={
                            deadline.isOverdue
                              ? 'text-rose-300 font-semibold'
                              : deadline.isUrgent
                                ? 'text-amber-300 font-semibold'
                                : 'text-slate-300'
                          }
                        >
                          {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailTask(task)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-white/5"
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(task)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-violet-300 hover:bg-white/5"
                            title="Edit"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialTask={editingTask}
        members={members}
        isAdmin={isAdmin}
        loading={saving}
      />

      <TaskDetailModal
        task={detailTask}
        isOpen={Boolean(detailTask)}
        onClose={() => setDetailTask(null)}
        onEdit={openEditModal}
        onDelete={(t) => {
          setDetailTask(null);
          setDeleteTarget(t);
        }}
        onStatusChange={handleStatusChange}
        isAdmin={isAdmin}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        loading={saving}
      />
    </div>
  );
}
