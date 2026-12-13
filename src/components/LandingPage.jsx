import React from 'react';
import {
  Building2,
  Cpu,
  ShieldCheck,
  Sparkles,
  Sun,
  Moon,
  ArrowRight,
  Layers,
  Zap,
  CalendarClock,
  GraduationCap,
  Users,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LandingPage({ onOpenAuth, onQuickDemo }) {
  const { theme, toggleTheme, db } = useApp();

  const stats = [
    { label: 'Active Events', value: db.events.length, icon: Sparkles },
    { label: 'VTU Study Resources', value: db.academicResources.length, icon: BookOpen },
    { label: 'Campus Nodes Monitored', value: db.campusResources.length, icon: Building2 },
    { label: 'Multi-Dept Faculty', value: db.users.filter((u) => u.role === 'lecturer').length, icon: Users },
  ];

  const capabilities = [
    {
      icon: CalendarClock,
      title: 'AI Timetable Rescheduling',
      desc: 'Gemini-powered & conflict-checked rescheduling across multi-branch lecturers, classrooms, labs, and student free periods.',
      accent: 'from-brand-500 to-cyan-500',
    },
    {
      icon: Layers,
      title: '3D Campus Digital Twin',
      desc: 'Interactive Three.js architectural twin with 360° orbit, Assemble/Explode floor controls, and configurable Auditorium seating.',
      accent: 'from-amber-500 to-orange-500',
    },
    {
      icon: Zap,
      title: 'Cascading Failure Simulation',
      desc: 'Simulate BESCOM grid outages, 250kVA UPS/Gen response, and lab disruptions with live dependency graphs & recovery plans.',
      accent: 'from-rose-500 to-pink-500',
    },
    {
      icon: ShieldCheck,
      title: 'Role-Based Campus Portals',
      desc: 'Dedicated workflows for Admins, Multi-Department Lecturers, and Students with real-time notifications and file persistence.',
      accent: 'from-emerald-500 to-teal-500',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Architectural Grid Background */}
      <div className="fixed inset-0 pointer-events-none opacity-35 dark:opacity-20">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(99,102,241,0.22) 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Top Navigation */}
      <header className="relative z-20 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-brand-600/25">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight">CAMPUS CREW</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none">
                UBDT College of Engineering • Davangere
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </button>
            <button onClick={() => onOpenAuth('login')} className="btn-primary">
              Portal Sign In <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6 animate-slide-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold">
                <GraduationCap className="h-4 w-4" />
                Est. 1951 • Constituent College of VTU Belagavi, Davangere
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
                AI-Powered Smart Campus &{' '}
                <span className="bg-gradient-to-r from-brand-500 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                  3D Digital Twin
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Unified academic operations, conflict-free AI timetable rescheduling, interactive
                Three.js campus architecture, and cascading infrastructure resilience for{' '}
                <strong className="text-slate-900 dark:text-white">
                  UBDT College of Engineering, Davangere
                </strong>
                .
              </p>

              {/* Quick Portal Launchers */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  onClick={() => onQuickDemo('admin')}
                  className="btn-primary px-5 py-3 text-sm"
                >
                  Enter Admin Console <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onQuickDemo('lecturer')}
                  className="btn-secondary px-5 py-3 text-sm border border-slate-200 dark:border-slate-700"
                >
                  Lecturer Portal
                </button>
                <button
                  onClick={() => onQuickDemo('student')}
                  className="btn-secondary px-5 py-3 text-sm border border-slate-200 dark:border-slate-700"
                >
                  Student Portal
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Or{' '}
                <button
                  onClick={() => onOpenAuth('login')}
                  className="text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                >
                  sign in / register with email & password
                </button>{' '}
                to test role-based access control.
              </p>
            </div>

            {/* Right Live Telemetry Card */}
            <div className="lg:col-span-5 animate-fade-in">
              <div className="glass-card rounded-3xl p-6 space-y-5 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-wider text-brand-500">
                      UBDT Campus Live Telemetry
                    </p>
                    <h2 className="font-display font-bold text-xl mt-0.5">
                      Digital Twin & Grid Readiness
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Nominal
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {stats.map((s) => (
                    <div
                      key={s.label}
                      className="rounded-2xl bg-slate-100/80 dark:bg-slate-800/60 p-4 border border-slate-200/60 dark:border-slate-700/50"
                    >
                      <s.icon className="h-4 w-4 text-brand-500 mb-2" />
                      <div className="font-display text-2xl font-bold">{s.value}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{s.label}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-brand-950 text-white p-4 flex items-center justify-between border border-brand-500/30">
                  <div>
                    <p className="text-xs text-brand-300 font-mono">AI ENGINE + 3D TWIN</p>
                    <p className="text-sm font-semibold mt-0.5">
                      Exploded Floor View & Cascading Simulator Ready
                    </p>
                  </div>
                  <button
                    onClick={() => onQuickDemo('admin', 'digital-twin')}
                    className="px-3 py-2 rounded-xl bg-brand-500 hover:bg-brand-400 text-xs font-semibold transition-colors shrink-0"
                  >
                    Launch 3D
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map((cap) => (
              <div
                key={cap.title}
                className="glass-card rounded-2xl p-6 hover:-translate-y-1 transition-all duration-300"
              >
                <div
                  className={`h-11 w-11 rounded-xl bg-gradient-to-br ${cap.accent} flex items-center justify-center text-white mb-4 shadow-md`}
                >
                  <cap.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display font-bold text-base mb-2">{cap.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {cap.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
