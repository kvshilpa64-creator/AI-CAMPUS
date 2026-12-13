import React, { useState } from 'react';
import { Clock, Building2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES, DAYS, PERIODS, SEMESTERS } from '../../data/seedData';
import { getStudentFreePeriods, isRoomFree } from '../../services/aiScheduler';

export function StudentFreePeriodsModule() {
  const { db } = useApp();
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('Sem 5');
  const [dayFilter, setDayFilter] = useState('ALL');

  const freeSlots = getStudentFreePeriods(db.timetables, branch, semester).filter(
    (s) => dayFilter === 'ALL' || s.day === dayFilter
  );

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-base">Check Student Batch Free Periods</h3>
          <p className="text-xs text-slate-500">
            Find open periods across any department for extra classes, mentoring, or rescheduled sessions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field w-32">
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="input-field w-32"
          >
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={dayFilter}
            onChange={(e) => setDayFilter(e.target.value)}
            className="input-field w-36"
          >
            <option value="ALL">All Days</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {freeSlots.map((slot, idx) => (
          <div
            key={idx}
            className="glass-card rounded-xl p-4 flex items-center justify-between border-l-4 border-l-emerald-500"
          >
            <div>
              <div className="font-semibold text-sm">{slot.day}</div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Clock className="h-3.5 w-3.5 text-emerald-500" /> {slot.period}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
              Free
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AvailableRoomsModule() {
  const { db, simulationState } = useApp();
  const [day, setDay] = useState('Monday');
  const [period, setPeriod] = useState(PERIODS[0]);

  const rooms = simulationState.resources.filter(
    (r) => r.type === 'classroom' || r.type === 'lab' || r.type === 'auditorium'
  );

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-base">
            Available Classrooms, Labs & Auditorium
          </h3>
          <p className="text-xs text-slate-500">
            Checks both live timetable occupancy and Digital Twin infrastructure status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select value={day} onChange={(e) => setDay(e.target.value)} className="input-field w-36">
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="input-field w-44"
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((room) => {
          const freeInTimetable = isRoomFree(db.timetables, room.id, day, period);
          const infraOk = room.simStatus !== 'Offline';
          const available = freeInTimetable && infraOk;

          return (
            <div key={room.id} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-sm">{room.name}</h4>
                    <p className="text-xs text-slate-500 capitalize">
                      {room.type} • {room.capacity} {room.unit}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-xs">
                <span className="text-slate-500">Infra: {room.simStatus}</span>
                {available ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500 font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" />{' '}
                    {!infraOk ? 'Infra Offline' : 'Occupied'}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
