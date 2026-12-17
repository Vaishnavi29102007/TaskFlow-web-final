import Logo from './Logo';

export function FullPageLoader({ message = 'Loading TaskFlow...' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 px-4">
      <Logo size="lg" />
      <div className="flex items-center gap-3">
        <div className="h-5 w-5 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
        <p className="text-sm text-slate-300">{message}</p>
      </div>
    </div>
  );
}

export function SectionLoader({ message = 'Loading data...' }) {
  return (
    <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
      <div className="h-8 w-8 rounded-full border-2 border-violet-400 border-t-transparent animate-spin" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}
