import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  Kanban,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Kanban,
    title: 'Interactive Kanban Board',
    description:
      'Drag and drop tasks seamlessly across To Do, In Progress, and Completed columns with instant MongoDB persistence.',
    accent: 'from-violet-500/20 to-indigo-500/20 text-violet-300 border-violet-400/25',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics',
    description:
      'Monitor completion velocity, priority breakdown, overdue alerts, and weekly productivity directly from live workspace data.',
    accent: 'from-cyan-500/20 to-blue-500/20 text-cyan-300 border-cyan-400/25',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Enforced backend permissions separate Admin workspace management from focused Member task execution.',
    accent: 'from-pink-500/20 to-rose-500/20 text-pink-300 border-pink-400/25',
  },
  {
    icon: CalendarCheck,
    title: 'Smart Deadline Radar',
    description:
      'Spot overdue and urgent deliverables immediately with prioritized lists and an interactive monthly calendar view.',
    accent: 'from-amber-500/20 to-orange-500/20 text-amber-300 border-amber-400/25',
  },
  {
    icon: Users,
    title: 'Team Workload Clarity',
    description:
      'Assign tasks, track per-member completion counts, and balance responsibilities across your entire organization.',
    accent: 'from-emerald-500/20 to-teal-500/20 text-emerald-300 border-emerald-400/25',
  },
  {
    icon: Lock,
    title: 'JWT & Bcrypt Security',
    description:
      'Enterprise-grade authentication with salted password hashing, protected API middleware, and clean session handling.',
    accent: 'from-indigo-500/20 to-violet-500/20 text-indigo-300 border-indigo-400/25',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Launch Your Workspace',
    description:
      'Sign up in seconds. The first workspace creator is provisioned as Admin, ready to invite and organize the team.',
  },
  {
    step: '02',
    title: 'Create & Assign Tasks',
    description:
      'Define priorities, set target deadlines, and assign work to team members with full search and filter controls.',
  },
  {
    step: '03',
    title: 'Execute & Measure Impact',
    description:
      'Move cards across the Kanban board, resolve upcoming deadlines, and track weekly velocity on the executive dashboard.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 glass-panel border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:opacity-95 transition-all"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-cyan-400 transition-all"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-16 pb-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1.5 text-xs font-semibold text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              Modern Team Task & Workflow Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
              Manage Your Team.{' '}
              <span className="bg-gradient-to-r from-violet-400 via-cyan-300 to-pink-400 bg-clip-text text-transparent">
                Organize Your Work.
              </span>{' '}
              Achieve More.
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              TaskFlow unifies Kanban execution, deadline tracking, role-based team permissions, and
              real-time productivity analytics in one sleek dark workspace built for high-velocity teams.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-sm sm:text-base font-semibold text-white shadow-xl shadow-violet-600/30 transition-all"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] text-sm sm:text-base font-semibold text-slate-100 transition-all"
                >
                  Sign In to Workspace
                </Link>
              )}
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Drag & Drop Kanban
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                Role-Based Security
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-400" />
                MongoDB Atlas Ready
              </span>
            </div>
          </div>

          {/* Interactive-style SaaS Preview Graphic */}
          <div className="lg:col-span-6">
            <div className="glass-card rounded-3xl p-5 sm:p-6 relative overflow-hidden">
              <div className="absolute -top-24 -right-24 h-56 w-56 rounded-full bg-violet-600/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-24 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />

              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-slate-400">
                    TaskFlow Workspace Preview
                  </span>
                </div>
                <span className="rounded-full bg-cyan-500/15 border border-cyan-400/30 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                  Sprint Active
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-5">
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">Completion</p>
                  <p className="text-xl font-bold text-white mt-1">84%</p>
                  <div className="h-1.5 w-full rounded-full bg-white/10 mt-2 overflow-hidden">
                    <div className="h-full w-[84%] rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">In Progress</p>
                  <p className="text-xl font-bold text-cyan-300 mt-1">12</p>
                  <p className="text-[11px] text-slate-400 mt-2">Across 4 members</p>
                </div>
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
                  <p className="text-[11px] text-slate-400">On-Time Rate</p>
                  <p className="text-xl font-bold text-emerald-300 mt-1">96%</p>
                  <p className="text-[11px] text-slate-400 mt-2">This week</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-4">
                {[
                  {
                    col: 'To Do',
                    dot: 'bg-slate-400',
                    cards: [
                      { title: 'API Rate Limiter', tag: 'High', color: 'text-pink-300 bg-pink-500/15' },
                      { title: 'Audit Logs UI', tag: 'Medium', color: 'text-amber-300 bg-amber-500/15' },
                    ],
                  },
                  {
                    col: 'In Progress',
                    dot: 'bg-cyan-400',
                    cards: [
                      { title: 'Kanban DnD Sync', tag: 'High', color: 'text-pink-300 bg-pink-500/15' },
                      { title: 'Role Middleware', tag: 'Low', color: 'text-sky-300 bg-sky-500/15' },
                    ],
                  },
                  {
                    col: 'Completed',
                    dot: 'bg-emerald-400',
                    cards: [
                      { title: 'JWT Auth Flow', tag: 'High', color: 'text-emerald-300 bg-emerald-500/15' },
                      { title: 'Mongo Indexes', tag: 'Medium', color: 'text-emerald-300 bg-emerald-500/15' },
                    ],
                  },
                ].map((column) => (
                  <div
                    key={column.col}
                    className="rounded-xl bg-[#0a0e22]/80 border border-white/10 p-2.5 space-y-2"
                  >
                    <div className="flex items-center gap-1.5 px-1">
                      <span className={`h-2 w-2 rounded-full ${column.dot}`} />
                      <span className="text-[11px] font-semibold text-slate-200">{column.col}</span>
                    </div>
                    {column.cards.map((card) => (
                      <div
                        key={card.title}
                        className="rounded-lg bg-white/[0.04] border border-white/10 p-2 space-y-1.5"
                      >
                        <p className="text-[11px] font-medium text-white leading-tight">
                          {card.title}
                        </p>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${card.color}`}
                        >
                          {card.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-300 mb-3">
              <Layers className="h-3.5 w-3.5" />
              Built For Execution
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              Everything your team needs to ship on time
            </h2>
            <p className="mt-3 text-slate-400 text-sm sm:text-base">
              Designed from the ground up with real database persistence, strict permissions, and
              frictionless daily workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description, accent }) => (
              <div
                key={title}
                className="glass-card rounded-2xl p-6 hover:-translate-y-1 hover:border-violet-400/35 transition-all duration-300"
              >
                <div
                  className={`h-11 w-11 rounded-xl bg-gradient-to-br border flex items-center justify-center mb-4 ${accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-violet-300 mb-3">
              <Zap className="h-3.5 w-3.5" />
              How It Works
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-white">
              From onboarding to delivery in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="glass-card rounded-2xl p-6 relative overflow-hidden group"
              >
                <span className="text-5xl font-extrabold bg-gradient-to-br from-violet-400/30 to-cyan-400/10 bg-clip-text text-transparent">
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 glass-card rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border-violet-500/25">
            <div>
              <h3 className="text-2xl font-bold text-white">
                Ready to organize your team&apos;s workflow?
              </h3>
              <p className="text-slate-300 text-sm mt-1">
                Create your workspace account now and start tracking tasks in seconds.
              </p>
            </div>
            <Link
              to={isAuthenticated ? '/dashboard' : '/signup'}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition-all"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-white/10 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-xs text-slate-400">
            &copy; {new Date().getFullYear()} TaskFlow SaaS. Built with the MERN Stack.
          </p>
          <div className="flex items-center gap-5 text-xs text-slate-400">
            <Link to="/login" className="hover:text-white transition-colors">
              Login
            </Link>
            <Link to="/signup" className="hover:text-white transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
