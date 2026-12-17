import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  Clock,
  Layers,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { SectionLoader } from '../components/Loader';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { formatDate, formatDateTime, getDeadlineMeta } from '../utils/formatters';

const PRIORITY_COLORS = {
  Low: '#38bdf8',
  Medium: '#fbbf24',
  High: '#f472b6',
};

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/15 bg-[#0d1229]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-xl text-xs">
      <p className="font-semibold text-white mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2 text-slate-300">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color || '#a78bfa' }}
          />
          <span className="capitalize">{entry.name}:</span>
          <span className="font-bold text-white">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, activitiesRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/activities'),
      ]);
      setStats(statsRes.data.stats);
      setActivities(activitiesRes.data.activities || []);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <SectionLoader message="Loading live workspace analytics..." />;
  }

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-rose-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">Unable to load dashboard</h2>
        <p className="text-sm text-slate-400">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.totalTasks,
      icon: Layers,
      accent: 'from-violet-500/20 to-indigo-500/20 text-violet-300 border-violet-400/25',
    },
    {
      label: 'Completed',
      value: stats.completedTasks,
      icon: CheckCircle2,
      accent: 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-400/25',
    },
    {
      label: 'In Progress',
      value: stats.inProgressTasks,
      icon: CircleDot,
      accent: 'from-cyan-500/20 to-blue-500/20 text-cyan-300 border-cyan-400/25',
    },
    {
      label: 'Pending (To Do)',
      value: stats.pendingTasks,
      icon: Clock,
      accent: 'from-slate-500/20 to-indigo-500/15 text-slate-200 border-slate-400/25',
    },
    {
      label: 'Overdue',
      value: stats.overdueTasks,
      icon: AlertTriangle,
      accent: 'from-rose-500/20 to-pink-500/20 text-rose-300 border-rose-400/30',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Completion Progress */}
      <div className="glass-card rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
            {isAdmin ? 'Workspace Overview' : 'Personal Overview'}
          </p>
          <h2 className="text-2xl font-bold text-white mt-1">
            Welcome back, {user?.name}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {stats.totalTasks === 0
              ? 'No tasks recorded yet. Create or assign tasks to track velocity.'
              : `${stats.completedTasks} of ${stats.totalTasks} tasks completed (${stats.completionPercentage}% overall completion).`}
          </p>
        </div>

        <div className="w-full lg:w-80 rounded-2xl bg-white/[0.03] border border-white/10 p-4">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-cyan-300" />
              Completion Rate
            </span>
            <span className="text-base font-bold bg-gradient-to-r from-violet-300 to-cyan-300 bg-clip-text text-transparent">
              {stats.completionPercentage}%
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 transition-all duration-700"
              style={{ width: `${stats.completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">{label}</p>
              <div
                className={`h-9 w-9 rounded-xl bg-gradient-to-br border flex items-center justify-center ${accent}`}
              >
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Weekly Productivity Chart */}
        <div className="xl:col-span-7 glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-white">Weekly Productivity</h3>
              <p className="text-xs text-slate-400">
                Tasks created vs completed over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                Created
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                Completed
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.weeklyProductivity}>
                <defs>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="created"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  stroke="#22d3ee"
                  strokeWidth={2.5}
                  fill="url(#gradCompleted)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Priority Distribution */}
        <div className="xl:col-span-5 glass-card rounded-2xl p-6">
          <div className="mb-5">
            <h3 className="text-base font-bold text-white">Priority Distribution</h3>
            <p className="text-xs text-slate-400">Breakdown by Low, Medium, and High urgency</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.priorityDistribution} barSize={44}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="priority" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="count" name="Tasks" radius={[10, 10, 0, 0]}>
                  {stats.priorityDistribution.map((entry) => (
                    <Cell
                      key={entry.priority}
                      fill={PRIORITY_COLORS[entry.priority] || '#8b5cf6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Upcoming Deadlines & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-cyan-300" />
              <h3 className="text-base font-bold text-white">Upcoming Deadlines</h3>
            </div>
            <Link
              to="/deadlines"
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.upcomingDeadlines.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-sm text-slate-400">
              No active tasks with upcoming deadlines.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.upcomingDeadlines.map((task) => {
                const meta = getDeadlineMeta(task.dueDate, task.status);
                return (
                  <div
                    key={task._id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 flex items-center justify-between gap-3 hover:border-violet-400/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <StatusBadge status={task.status} />
                        <PriorityBadge priority={task.priority} />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`text-xs font-semibold ${
                          meta.isOverdue
                            ? 'text-rose-300'
                            : meta.isUrgent
                              ? 'text-amber-300'
                              : 'text-slate-300'
                        }`}
                      >
                        {formatDate(task.dueDate)}
                      </span>
                      {meta.isOverdue && (
                        <p className="text-[11px] text-rose-400 font-medium">Overdue</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 glass-card rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-violet-300" />
              <h3 className="text-base font-bold text-white">Recent Activities</h3>
            </div>
            <Link
              to="/tasks"
              className="text-xs font-semibold text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
            >
              Tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activities.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-sm text-slate-400">
              No workspace activity logged yet.
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {activities.map((item) => (
                <div
                  key={item._id}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 flex items-start gap-3"
                >
                  <div className="h-2 w-2 rounded-full bg-gradient-to-r from-violet-400 to-cyan-400 mt-2 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-200 leading-snug">{item.description}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {formatDateTime(item.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
