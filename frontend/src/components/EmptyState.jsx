import { FolderOpen } from 'lucide-react';

export default function EmptyState({
  icon: Icon = FolderOpen,
  title = 'Nothing here yet',
  description = 'Items will appear here once created.',
  action,
}) {
  return (
    <div className="glass-card rounded-2xl p-10 text-center flex flex-col items-center justify-center">
      <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-white/10 flex items-center justify-center mb-4">
        <Icon className="h-7 w-7 text-violet-300" />
      </div>
      <h3 className="text-lg font-semibold text-white mb-1.5">{title}</h3>
      <p className="text-sm text-slate-400 max-w-md mb-5">{description}</p>
      {action}
    </div>
  );
}
