import React, { useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Sparkles,
  BookOpen,
  FileSpreadsheet,
  Library,
  MessageSquareWarning,
  Users,
  Bell,
  Cpu,
  Layers,
  Zap,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  RotateCcw,
  CalendarClock,
  Building2,
  CheckCheck,
  Siren,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const ROLE_NAV = {
  admin: [
    { id: 'overview', label: 'Admin Overview', icon: LayoutDashboard },
    { id: 'ai-reschedule', label: 'AI Timetable Rescheduler', icon: CalendarClock },
    { id: 'events', label: 'Events & Workshops', icon: Sparkles },
    { id: 'timetables', label: 'Timetable Versions', icon: Calendar },
    { id: 'academics', label: 'VTU Syllabus & Notes', icon: BookOpen },
    { id: 'exams', label: 'Exam Seat Allotment', icon: FileSpreadsheet },
    { id: 'library', label: 'Library Inventory', icon: Library },
    { id: 'complaints', label: 'Student Complaints', icon: MessageSquareWarning },
    { id: 'accounts', label: 'Accounts & Notices', icon: Users },
    { id: 'digital-twin', label: '3D Digital Twin', icon: Layers },
    { id: 'simulation', label: 'Cascading Simulation', icon: Zap },
    { id: 'emergency', label: 'Emergency Response', icon: Siren },
  ],
  lecturer: [
    { id: 'overview', label: 'Lecturer Dashboard', icon: LayoutDashboard },
    { id: 'my-timetable', label: 'Multi-Dept Timetable', icon: Calendar },
    { id: 'unavailability', label: 'Absence & AI Reschedule', icon: CalendarClock },
    { id: 'free-periods', label: 'Student Free Periods', icon: Users },
    { id: 'rooms', label: 'Classrooms & Labs', icon: Building2 },
    { id: 'events', label: 'Campus Events', icon: Sparkles },
    { id: 'digital-twin', label: '3D Digital Twin', icon: Layers },
    { id: 'simulation', label: 'Cascading Simulation', icon: Zap },
    { id: 'emergency', label: 'Emergency Response', icon: Siren },
  ],
  student: [
    { id: 'overview', label: 'Student Dashboard', icon: LayoutDashboard },
    { id: 'timetable', label: 'My Timetable & Changes', icon: Calendar },
    { id: 'events', label: 'Events & Registration', icon: Sparkles },
    { id: 'academics', label: 'VTU Syllabus & Notes', icon: BookOpen },
    { id: 'exams', label: 'Exam Seat Lookup', icon: FileSpreadsheet },
    { id: 'library', label: 'Library Availability', icon: Library },
    { id: 'complaints', label: 'Submit Complaints', icon: MessageSquareWarning },
    { id: 'digital-twin', label: '3D Digital Twin', icon: Layers },
    { id: 'simulation', label: 'Campus Status Sim', icon: Zap },
    { id: 'emergency', label: 'Emergency Response', icon: Siren },
  ],
};

export default function DashboardLayout({ activeTab, setActiveTab, children }) {
  const {
    user,
    logout,
    theme,
    toggleTheme,
    db,
    markNotificationRead,
    isFirebaseConfigured,
    resetDemoData,
    toasts,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const navItems = ROLE_NAV[user?.role] || ROLE_NAV.student;

  const relevantNotifs = db.notifications.filter(
    (n) => n.targetRole === 'all' || n.targetRole === user?.role
  );
  const unreadCount = relevantNotifs.filter(
    (n) => !(n.readBy || []).includes(user?.id)
  ).length;

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-brand-600/25 shrink-0">
          <Cpu className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display font-bold text-base tracking-tight truncate">CAMPUS CREW</h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            UBDTCE • Davangere
          </p>
        </div>
      </div>

      <div className="px-3 py-4 flex-1 overflow-y-auto space-y-1">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
              }`}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
        <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              {user?.name}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-600 dark:text-brand-400 font-mono uppercase text-[10px]">
              {user?.role}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {user?.role === 'lecturer'
              ? `Depts: ${(user.departments || [user.department]).join(', ')}`
              : user?.usn || user?.department}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={resetDemoData}
            title="Reset Demo Data"
            className="btn-secondary flex-1 py-2 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button onClick={logout} className="btn-danger flex-1 py-2 text-xs">
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 xl:w-72 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 backdrop-blur-xl sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full z-10 shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg capitalize">
                {navItems.find((i) => i.id === activeTab)?.label || 'Dashboard'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                isFirebaseConfigured
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isFirebaseConfigured ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              {isFirebaseConfigured ? 'Firebase Synced' : 'Local Persistent Mode'}
            </span>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((p) => !p)}
                className="relative p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-card rounded-2xl shadow-2xl p-4 z-50 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display font-bold text-sm">Campus Notifications</h3>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-200"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {relevantNotifs.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                    ) : (
                      relevantNotifs.map((n) => {
                        const isRead = (n.readBy || []).includes(user?.id);
                        return (
                          <div
                            key={n.id}
                            className={`p-3 rounded-xl border text-xs transition-colors ${
                              isRead
                                ? 'bg-slate-50/50 dark:bg-slate-900/30 border-slate-200/50 dark:border-slate-800/50 opacity-75'
                                : 'bg-brand-500/10 border-brand-500/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                              {!isRead && (
                                <button
                                  onClick={() => markNotificationRead(n.id)}
                                  title="Mark as read"
                                  className="text-brand-500 hover:text-brand-400 shrink-0"
                                >
                                  <CheckCheck className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 mt-1">{n.message}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white flex items-center gap-2 animate-slide-up ${
              t.type === 'error'
                ? 'bg-rose-600'
                : t.type === 'info'
                ? 'bg-slate-800 border border-slate-700'
                : 'bg-emerald-600'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
