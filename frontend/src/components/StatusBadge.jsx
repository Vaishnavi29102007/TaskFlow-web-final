import { CheckCircle2, Clock, CircleDot, Shield, User as UserIcon, Flag } from 'lucide-react';

export function StatusBadge({ status }) {
  const config = {
    'To Do': {
      classes: 'bg-slate-500/15 text-slate-200 border-slate-400/25',
      Icon: Clock,
    },
    'In Progress': {
      classes: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
      Icon: CircleDot,
    },
    Completed: {
      classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
      Icon: CheckCircle2,
    },
  }[status] || {
    classes: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    Icon: Clock,
  };

  const { classes, Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const classes = {
    Low: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    Medium: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    High: 'bg-pink-500/15 text-pink-300 border-pink-400/35',
  }[priority] || 'bg-slate-500/15 text-slate-300 border-slate-500/25';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      <Flag className="h-3 w-3" />
      {priority}
    </span>
  );
}

export function RoleBadge({ role }) {
  const isAdmin = role === 'admin';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
        isAdmin
          ? 'bg-violet-500/20 text-violet-200 border-violet-400/35'
          : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/25'
      }`}
    >
      {isAdmin ? <Shield className="h-3 w-3 text-violet-300" /> : <UserIcon className="h-3 w-3 text-cyan-300" />}
      {isAdmin ? 'Admin' : 'Member'}
    </span>
  );
}
