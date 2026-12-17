export default function Logo({ size = 'md', showTagline = false }) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconSizes[size]} rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 p-[1.5px] shadow-lg shadow-violet-500/25`}
      >
        <div className="h-full w-full rounded-[10px] bg-[#0b0f24] flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
            <defs>
              <linearGradient id="tfGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a78bfa" />
                <stop offset="50%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#f472b6" />
              </linearGradient>
            </defs>
            <path
              d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V8.5C20 9.88 18.88 11 17.5 11H13V18.5C13 19.33 12.33 20 11.5 20H10.5C9.67 20 9 19.33 9 18.5V11H6.5C5.12 11 4 9.88 4 8.5V6.5Z"
              fill="url(#tfGrad)"
            />
            <circle cx="17.5" cy="16.5" r="2.5" fill="#22d3ee" />
          </svg>
        </div>
      </div>
      <div>
        <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-violet-100 to-cyan-200 bg-clip-text text-transparent">
          TaskFlow
        </span>
        {showTagline && (
          <p className="text-[11px] text-slate-400 -mt-1">Team Workspace</p>
        )}
      </div>
    </div>
  );
}
