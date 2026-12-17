import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Calendar,
  GripVertical,
  Plus,
  Search,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SectionLoader } from '../components/Loader';
import { PriorityBadge } from '../components/StatusBadge';
import TaskModal from '../components/TaskModal';
import TaskDetailModal from '../components/TaskDetailModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, getDeadlineMeta, getInitials } from '../utils/formatters';

const COLUMNS = [
  {
    id: 'To Do',
    title: 'To Do',
    dot: 'bg-slate-400',
    accent: 'border-slate-400/20',
  },
  {
    id: 'In Progress',
    title: 'In Progress',
    dot: 'bg-cyan-400',
    accent: 'border-cyan-400/30',
  },
  {
    id: 'Completed',
    title: 'Completed',
    dot: 'bg-emerald-400',
    accent: 'border-emerald-400/30',
  },
];

function KanbanCard({ task, onOpenDetail, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    data: { status: task.status, task },
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const deadline = getDeadlineMeta(task.dueDate, task.status);

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      onClick={() => !isDragging && onOpenDetail?.(task)}
      className={`group rounded-xl border bg-[#13193b]/90 p-4 space-y-3 cursor-grab active:cursor-grabbing transition-all select-none ${
        isDragging
          ? 'opacity-35 border-violet-400/50 scale-[0.98]'
          : isOverlay
            ? 'border-cyan-400/60 shadow-2xl shadow-violet-900/50 rotate-1 scale-[1.02]'
            : 'border-white/10 hover:border-violet-400/40 hover:-translate-y-0.5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <PriorityBadge priority={task.priority} />
        <GripVertical className="h-4 w-4 text-slate-500 group-hover:text-slate-300 shrink-0" />
      </div>

      <div>
        <h4 className="text-sm font-bold text-white leading-snug line-clamp-2">
          {task.title}
        </h4>
        {task.description && (
          <p className="text-xs text-slate-400 line-clamp-2 mt-1">{task.description}</p>
        )}
      </div>

      <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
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

        {task.dueDate && (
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
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>
    </div>
  );
}

function KanbanColumn({ column, tasks, onOpenDetail, onQuickCreate, isAdmin }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: { status: column.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`glass-card rounded-2xl p-4 flex flex-col min-h-[520px] transition-colors ${
        isOver ? 'border-cyan-400/60 bg-cyan-500/[0.06]' : column.accent
      }`}
    >
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
          <h3 className="text-sm font-bold text-white">{column.title}</h3>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold text-slate-300">
            {tasks.length}
          </span>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => onQuickCreate(column.id)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title={`Add task to ${column.title}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>

      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <div className="flex-1 space-y-3">
          {tasks.length === 0 ? (
            <div className="h-36 rounded-xl border border-dashed border-white/10 flex items-center justify-center text-xs text-slate-500 px-4 text-center">
              Drop a task card here to move to {column.title}
            </div>
          ) : (
            tasks.map((task) => (
              <KanbanCard key={task._id} task={task} onOpenDetail={onOpenDetail} />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}

export default function KanbanPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState(null);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTask, setDetailTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchBoardData = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, usersRes] = await Promise.all([api.get('/tasks'), api.get('/users')]);
      setTasks(tasksRes.data.tasks || []);
      setMembers(usersRes.data.users || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load Kanban board.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchBoardData();
  }, [fetchBoardData]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        !search.trim() || task.title.toLowerCase().includes(search.trim().toLowerCase());
      const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
      return matchesSearch && matchesPriority;
    });
  }, [tasks, search, priorityFilter]);

  const tasksByColumn = useMemo(() => {
    const map = { 'To Do': [], 'In Progress': [], Completed: [] };
    filteredTasks.forEach((task) => {
      if (map[task.status]) {
        map[task.status].push(task);
      }
    });
    return map;
  }, [filteredTasks]);

  const persistStatusChange = async (taskId, targetStatus, previousTasks) => {
    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status: targetStatus });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data.task : t)));
      if (detailTask?._id === taskId) setDetailTask(data.task);
      toast.success(`Moved task to "${targetStatus}".`);
    } catch (err) {
      setTasks(previousTasks);
      toast.error(err.friendlyMessage || 'Failed to save status change.');
    }
  };

  const handleDragStart = (event) => {
    const found = tasks.find((t) => t._id === event.active.id);
    setActiveTask(found || null);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    let targetStatus = null;
    if (COLUMNS.some((col) => col.id === over.id)) {
      targetStatus = over.id;
    } else if (over.data?.current?.status) {
      targetStatus = over.data.current.status;
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      targetStatus = overTask?.status || null;
    }

    if (!targetStatus || targetStatus === draggedTask.status) return;

    const previousTasks = [...tasks];
    setTasks((prev) =>
      prev.map((t) => (t._id === draggedTask._id ? { ...t, status: targetStatus } : t))
    );

    persistStatusChange(draggedTask._id, targetStatus, previousTasks);
  };

  const handleQuickCreate = (status) => {
    setEditingTask({
      title: '',
      description: '',
      priority: 'Medium',
      status,
      assignedTo: '',
      dueDate: '',
      _isTemplate: true,
    });
    setTaskModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    setSaving(true);
    try {
      if (editingTask && !editingTask._isTemplate) {
        const { data } = await api.put(`/tasks/${editingTask._id}`, payload);
        setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
        toast.success('Task updated.');
      } else {
        const { data } = await api.post('/tasks', payload);
        setTasks((prev) => [data.task, ...prev]);
        toast.success('Task created.');
      }
      setTaskModalOpen(false);
      setEditingTask(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to save task.');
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
      toast.success('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete task.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <SectionLoader message="Loading Kanban board..." />;
  }

  return (
    <div className="space-y-6">
      {/* Board Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Interactive Kanban Board</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Drag and drop task cards between columns to persist status updates in MongoDB
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter board..."
              className="input-dark rounded-xl pl-9 pr-3 py-2 text-sm w-48"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="input-dark rounded-xl px-3 py-2 text-sm"
            aria-label="Filter priority"
          >
            <option value="all">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleQuickCreate('To Do')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/25"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )}
        </div>
      </div>

      {/* Kanban Columns */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={tasksByColumn[column.id]}
              onOpenDetail={(task) => setDetailTask(task)}
              onQuickCreate={handleQuickCreate}
              isAdmin={isAdmin}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? <KanbanCard task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>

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
        onEdit={(t) => {
          setDetailTask(null);
          setEditingTask(t);
          setTaskModalOpen(true);
        }}
        onDelete={(t) => {
          setDetailTask(null);
          setDeleteTarget(t);
        }}
        onStatusChange={(id, status) => persistStatusChange(id, status, [...tasks])}
        isAdmin={isAdmin}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete Task"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        loading={saving}
      />
    </div>
  );
}
