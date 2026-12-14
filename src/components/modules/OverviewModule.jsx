import React from 'react';
import {
  Sparkles,
  CalendarClock,
  MessageSquareWarning,
  Users,
  BookOpen,
  Layers,
  Zap,
  ArrowRight,
  Megaphone,
  Calendar,
  Siren,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function OverviewModule({ onNavigate }) {
  const { user, db, simulationState } = useApp();
  const role = user?.role || 'student';

  const openComplaints = db.complaints.filter((c) => c.status !== 'Resolved').length;
  const pendingUnavail = db.lecturerAvailability.filter(
    (r) => r.status === 'Pending AI Review'
  ).length;
  const myClasses =
    role === 'lecturer'
      ? db.timetables.filter((t) => t.lecturerId === user.id)
      : db.timetables.filter(
          (t) => t.branch === user?.department && t.semester === user?.semester
        );

  const cards =
    role === 'admin'
      ? [
          {
            label: 'Pending AI Reschedules',
            value: pendingUnavail,
            icon: CalendarClock,
            tab: 'ai-reschedule',
            color: 'text-amber-500',
          },
          {
            label: 'Open Student Complaints',
            value: openComplaints,
            icon: MessageSquareWarning,
            tab: 'complaints',
            color: 'text-rose-500',
          },
          {
            label: 'Active Campus Events',
            value: db.events.length,
            icon: Sparkles,
            tab: 'events',
            color: 'text-brand-500',
          },
          {
            label: 'Total Campus Accounts',
            value: db.users.length,
            icon: Users,
            tab: 'accounts',
            color: 'text-emerald-500',
          },
        ]
      : role === 'lecturer'
      ? [
          {
            label: 'My Assigned Classes',
            value: myClasses.length,
            icon: Calendar,
            tab: 'my-timetable',
            color: 'text-brand-500',
          },
          {
            label: 'Departments Taught',
            value: (user?.departments || [user?.department]).length,
            icon: Users,
            tab: 'my-timetable',
            color: 'text-emerald-500',
          },
          {
            label: 'Absence Requests',
            value: db.lecturerAvailability.filter((r) => r.lecturerId === user.id).length,
            icon: CalendarClock,
            tab: 'unavailability',
            color: 'text-amber-500',
          },
          {
            label: 'Campus Nodes Operational',
            value: `${simulationState.summary.operational}/${simulationState.summary.totalResources}`,
            icon: Zap,
            tab: 'simulation',
            color: 'text-cyan-500',
          },
        ]
      : [
          {
            label: 'My Weekly Classes',
            value: myClasses.length,
            icon: Calendar,
            tab: 'timetable',
            color: 'text-brand-500',
          },
          {
            label: 'Upcoming Events',
            value: db.events.length,
            icon: Sparkles,
            tab: 'events',
            color: 'text-amber-500',
          },
          {
            label: 'VTU Syllabus & Notes',
            value: db.academicResources.length,
            icon: BookOpen,
            tab: 'academics',
            color: 'text-emerald-500',
          },
          {
            label: 'My Complaints',
            value: db.complaints.filter((c) => c.studentId === user?.id).length,
            icon: MessageSquareWarning,
            tab: 'complaints',
            color: 'text-rose-500',
          },
        ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="glass-card rounded-2xl p-6 bg-gradient-to-r from-brand-600/15 via-indigo-600/10 to-cyan-500/10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-wider text-brand-500">
            UBDT College of Engineering • Davangere
          </span>
          <h2 className="font-display text-2xl font-bold mt-1">
            Welcome, {user?.name}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
            {role === 'admin'
              ? 'Full campus command center: manage events, timetable versions, VTU resources, AI reschedules, and infrastructure.'
              : role === 'lecturer'
              ? `Cross-department faculty portal active for ${(user?.departments || [user?.department]).join(', ')}.`
              : `Student portal for ${user?.usn || ''} • ${user?.department} ${user?.semester}.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onNavigate('digital-twin')} className="btn-primary text-xs">
            <Layers className="h-4 w-4" /> Open 3D Digital Twin
          </button>
          <button onClick={() => onNavigate('simulation')} className="btn-secondary text-xs">
            <Zap className="h-4 w-4" /> Failure Simulator
          </button>
          <button
            onClick={() => onNavigate('emergency')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-2 transition-all shadow-sm"
          >
            <Siren className="h-4 w-4" /> Emergency Response
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <button
            key={c.label}
            onClick={() => onNavigate(c.tab)}
            className="glass-card rounded-2xl p-5 text-left hover:-translate-y-0.5 transition-all group"
          >
            <div className="flex items-center justify-between">
              <c.icon className={`h-5 w-5 ${c.color}`} />
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <div className="font-display text-2xl font-bold mt-3">{c.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{c.label}</div>
          </button>
        ))}
      </div>

      {/* Notices & Upcoming Events */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-500" /> Latest Campus Notices
          </h3>
          <div className="space-y-2.5">
            {db.notices.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm">{n.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      n.priority === 'High'
                        ? 'bg-rose-500/20 text-rose-500'
                        : 'bg-brand-500/15 text-brand-500'
                    }`}
                  >
                    {n.priority}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{n.content}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" /> Upcoming Events & Hackathons
            </h3>
            <button
              onClick={() => onNavigate('events')}
              className="text-xs text-brand-500 font-semibold hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5">
            {db.events.slice(0, 3).map((e) => (
              <div
                key={e.id}
                className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] font-mono uppercase text-brand-500">
                    {e.category}
                  </span>
                  <div className="font-semibold text-sm">{e.title}</div>
                  <div className="text-xs text-slate-500">
                    {e.date} • {e.venue}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
