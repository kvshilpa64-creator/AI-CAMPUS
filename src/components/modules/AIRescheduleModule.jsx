import React, { useState } from 'react';
import {
  CalendarClock,
  Sparkles,
  CheckCircle2,
  XCircle,
  Send,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DAYS, PERIODS } from '../../data/seedData';
import { generateRescheduleProposals } from '../../services/aiScheduler';

export default function AIRescheduleModule() {
  const {
    db,
    user,
    upsertItem,
    publishNotification,
    approveRescheduleProposal,
    rejectRescheduleProposal,
    addToast,
  } = useApp();

  const isAdmin = user?.role === 'admin';
  const isLecturer = user?.role === 'lecturer';

  // Lecturer Unavailability Form
  const [day, setDay] = useState('Monday');
  const [date, setDate] = useState('2026-12-14');
  const [selectedPeriods, setSelectedPeriods] = useState([PERIODS[0]]);
  const [reason, setReason] = useState('');
  const [generatingId, setGeneratingId] = useState(null);
  const [lastEngineSource, setLastEngineSource] = useState('');

  const togglePeriod = (p) => {
    setSelectedPeriods((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const handleSubmitUnavailability = async (e) => {
    e.preventDefault();
    if (!reason.trim() || selectedPeriods.length === 0) {
      addToast('Please select at least one period and provide a reason.', 'error');
      return;
    }

    const req = await upsertItem('lecturerAvailability', {
      lecturerId: user.id,
      lecturerName: user.name,
      day,
      date,
      periods: selectedPeriods,
      branches: user.departments || [user.department],
      reason: reason.trim(),
      status: 'Pending AI Review',
      createdAt: new Date().toISOString(),
    });

    await publishNotification({
      title: `Faculty Unavailability: ${user.name}`,
      message: `${user.name} unavailable on ${day} (${date}) for ${selectedPeriods.length} period(s). Ready for AI Rescheduling.`,
      targetRole: 'admin',
      type: 'timetable',
    });

    setReason('');
    addToast('Unavailability request submitted! Admin notified for AI rescheduling.');
    return req;
  };

  const handleRunAI = async (req) => {
    setGeneratingId(req.id);
    try {
      const result = await generateRescheduleProposals({
        request: req,
        timetables: db.timetables,
        users: db.users,
        campusResources: db.campusResources,
      });

      setLastEngineSource(result.source);

      if (result.proposals.length === 0) {
        addToast(result.message, 'info');
      } else {
        for (const prop of result.proposals) {
          await upsertItem('rescheduledClasses', prop);
        }
        await upsertItem('lecturerAvailability', { ...req, status: 'Proposals Generated' });
        addToast(`${result.message} (${result.source})`);
      }
    } catch (err) {
      addToast('Failed to generate AI schedule.', 'error');
    } finally {
      setGeneratingId(null);
    }
  };

  const visibleRequests = isAdmin
    ? db.lecturerAvailability
    : db.lecturerAvailability.filter((r) => r.lecturerId === user?.id);

  const pendingProposals = db.rescheduledClasses.filter(
    (p) => p.approvalStatus === 'Pending Approval'
  );
  const historyProposals = db.rescheduledClasses.filter(
    (p) => p.approvalStatus !== 'Pending Approval'
  );

  return (
    <div className="space-y-6">
      {/* Lecturer Submission Form */}
      {isLecturer && (
        <form onSubmit={handleSubmitUnavailability} className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-brand-500" /> Submit Absence / Unavailability
                Request
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Covers all departments you teach ({(user.departments || [user.department]).join(', ')}).
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Day of Week</label>
              <select value={day} onChange={(e) => setDay(e.target.value)} className="input-field">
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Reason *</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. VTU Valuation Duty / Conference"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Unavailable Periods (Select one or more)
            </label>
            <div className="flex flex-wrap gap-2">
              {PERIODS.map((p) => {
                const active = selectedPeriods.includes(p);
                return (
                  <button
                    type="button"
                    key={p}
                    onClick={() => togglePeriod(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="btn-primary">
            <Send className="h-4 w-4" /> Submit Unavailability Request
          </button>
        </form>
      )}

      {/* Requests List */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-base">
            Lecturer Unavailability Requests
          </h3>
          {lastEngineSource && (
            <span className="px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-500 text-xs font-mono">
              Engine: {lastEngineSource}
            </span>
          )}
        </div>

        <div className="space-y-3">
          {visibleRequests.map((req) => (
            <div
              key={req.id}
              className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm">{req.lecturerName}</span>
                  <span className="px-2 py-0.5 rounded bg-brand-500/15 text-brand-500 text-[11px] font-semibold">
                    {(req.branches || []).join(', ')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 text-[11px] font-semibold">
                    {req.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {req.day} ({req.date}) • Periods: {req.periods.join(', ')}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">Reason: {req.reason}</p>
              </div>

              {isAdmin && (
                <button
                  onClick={() => handleRunAI(req)}
                  disabled={generatingId === req.id}
                  className="btn-primary text-xs"
                >
                  <Sparkles className="h-4 w-4" />
                  {generatingId === req.id ? 'Analyzing Conflicts...' : 'Generate AI Reschedule Plan'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Pending Admin Approval Proposals */}
      {isAdmin && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h3 className="font-display font-bold text-base">
              AI Rescheduling Proposals — Awaiting Admin Approval ({pendingProposals.length})
            </h3>
          </div>

          {pendingProposals.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-100/50 dark:bg-slate-900/40 text-center text-xs text-slate-500">
              Click "Generate AI Reschedule Plan" on any unavailability request above to compute
              conflict-free alternatives.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingProposals.map((prop) => (
                <div
                  key={prop.id}
                  className="p-4 rounded-xl border border-brand-500/30 bg-brand-500/5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono uppercase text-brand-500">
                        {prop.strategy === 'substitute_lecturer'
                          ? 'Cross-Dept Substitute Assigned'
                          : 'Moved to Student Free Period'}
                      </span>
                      <h4 className="font-display font-bold text-sm mt-0.5">
                        {prop.originalSlot?.subject} ({prop.originalSlot?.branch}{' '}
                        {prop.originalSlot?.semester})
                      </h4>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Zero Conflicts Verified
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                      <p className="font-semibold text-rose-500">Original Slot (Impacted)</p>
                      <p className="mt-1">
                        {prop.originalSlot?.day} • {prop.originalSlot?.period}
                      </p>
                      <p className="text-slate-500">
                        {prop.originalSlot?.lecturerName} • {prop.originalSlot?.roomName}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                      <p className="font-semibold text-emerald-500">Proposed Alternative</p>
                      <p className="mt-1">
                        {prop.newDay} • {prop.newPeriod}
                      </p>
                      <p className="text-slate-500">
                        {prop.newLecturerName} • {prop.newRoomName}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                    {prop.reasoning}
                  </p>

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => rejectRescheduleProposal(prop)}
                      className="btn-secondary text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5 text-rose-500" /> Reject
                    </button>
                    <button
                      onClick={() => approveRescheduleProposal(prop)}
                      className="btn-primary text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve, Publish & Notify
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Published Reschedule History */}
      {historyProposals.length > 0 && (
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base">Rescheduling Audit Log</h3>
          <div className="space-y-2">
            {historyProposals.map((h) => (
              <div
                key={h.id}
                className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-semibold">{h.originalSlot?.subject}</span> (
                  {h.originalSlot?.branch}) → {h.newDay} {h.newPeriod} ({h.newLecturerName})
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold ${
                    h.approvalStatus.includes('Approved')
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {h.approvalStatus}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
