import React, { useMemo, useState } from 'react';
import {
  Users,
  Cpu,
  RotateCcw,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  ArrowRight,
  Play,
  ClipboardList,
  Wrench,
  CalendarClock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TWIN_LAYERS, TWIN_ROOMS } from '../../data/campusTwinArchitecture';
import { fetchAiRecoveryPlan, isLabResource } from '../../services/simulationEngine';

const STATUS_BADGE = {
  Operational: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  Recovered: 'bg-emerald-500/20 text-emerald-400 border-emerald-400/50',
  'Backup Power': 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  Degraded: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  Offline: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
};

const NODE_STYLE = {
  failed: 'bg-rose-500/15 border-rose-500 text-rose-400',
  affected: 'bg-orange-500/15 border-orange-500 text-orange-400',
  recovered: 'bg-emerald-500/15 border-emerald-500 text-emerald-400',
  operational: 'bg-emerald-500/15 border-emerald-500/60 text-emerald-400',
};

const FAILURE_TYPES = ['Electrical Failure', 'Equipment Failure'];

function getLabArchitectureMeta(labId) {
  const room = TWIN_ROOMS.find((r) => (r.linkedResourceIds || []).includes(labId));
  if (!room) {
    return {
      floorLabel: 'LEVEL 01',
      building: 'Engineering Block',
      equipment: ['Lab Workstations', 'Power Distribution Panel'],
    };
  }
  const layer = TWIN_LAYERS.find((l) => l.id === room.layerId);
  return {
    floorLabel: layer ? `${layer.planeNumber} — ${layer.title}` : room.layerId,
    building: room.department,
    equipment: room.equipment || [],
    roomCode: room.code,
  };
}

function CascadingChainGraph({ title, nodes }) {
  if (!nodes || nodes.length === 0) return null;
  return (
    <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-display font-bold">{title}</span>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="flex items-center gap-1 text-rose-400">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Failed
          </span>
          <span className="flex items-center gap-1 text-orange-400">
            <span className="h-2 w-2 rounded-full bg-orange-500" /> Indirectly Affected
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Operational / Recovered
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2 overflow-x-auto pb-1">
        {nodes.map((node, idx) => (
          <React.Fragment key={node.id}>
            <div
              className={`flex-1 min-w-[150px] p-3 rounded-xl border transition-all ${
                NODE_STYLE[node.state] || NODE_STYLE.operational
              }`}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider opacity-80">
                {node.state === 'failed'
                  ? 'FAILED'
                  : node.state === 'affected'
                  ? 'AFFECTED'
                  : 'RECOVERED'}
              </div>
              <div className="font-display font-bold text-xs mt-0.5">{node.label}</div>
              <div className="text-[11px] opacity-90 mt-1 leading-snug">{node.detail}</div>
            </div>
            {idx < nodes.length - 1 && (
              <div className="flex items-center justify-center shrink-0 py-0.5 lg:py-0">
                <ArrowRight className="h-4 w-4 text-slate-400 rotate-90 lg:rotate-0" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export default function SimulationModule() {
  const {
    db,
    simFaults,
    facultyAbsenceSim,
    labFailureSim,
    triggerFacultyAbsence,
    executeFacultyRecovery,
    triggerLabFailure,
    executeLabRecovery,
    restoreAllSimulations,
    simulationState,
    upsertItem,
    addToast,
  } = useApp();

  const lecturers = useMemo(
    () => db.users.filter((u) => u.role === 'lecturer' && u.active !== false),
    [db.users]
  );

  const labs = useMemo(
    () => db.campusResources.filter((r) => isLabResource(r)),
    [db.campusResources]
  );

  const [selectedFacultyIds, setSelectedFacultyIds] = useState(() =>
    lecturers.length ? [lecturers[0].id] : []
  );
  const [selectedLabId, setSelectedLabId] = useState(
    () => labs[0]?.id || 'room_lab_cs1'
  );
  const [selectedFailureType, setSelectedFailureType] = useState('Electrical Failure');
  const [activePlanModal, setActivePlanModal] = useState(null); // 'faculty' | 'lab' | null
  const [aiPlan, setAiPlan] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const toggleFacultySelection = (id) => {
    setSelectedFacultyIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 2) {
        return [prev[1], id];
      }
      return [...prev, id];
    });
  };

  // Preview affected subjects & classes for Card 1 before triggering
  const previewFacultySlots = useMemo(() => {
    const activeIds = facultyAbsenceSim.active
      ? facultyAbsenceSim.facultyIds
      : selectedFacultyIds;
    return db.timetables.filter(
      (t) => activeIds.includes(t.lecturerId) && t.status !== 'cancelled'
    );
  }, [db.timetables, facultyAbsenceSim, selectedFacultyIds]);

  // Preview affected lab sessions & metadata for Card 2
  const activeLabId = labFailureSim.active ? labFailureSim.labId : selectedLabId;
  const activeLab = useMemo(
    () => labs.find((l) => l.id === activeLabId) || labs[0],
    [labs, activeLabId]
  );
  const activeLabMeta = useMemo(
    () => getLabArchitectureMeta(activeLabId),
    [activeLabId]
  );
  const previewLabSlots = useMemo(
    () =>
      db.timetables.filter(
        (t) => t.roomId === activeLabId && t.status !== 'cancelled'
      ),
    [db.timetables, activeLabId]
  );

  const handleSaveSimulation = async () => {
    await upsertItem('simulations', {
      timestamp: new Date().toISOString(),
      faultedIds: simFaults,
      facultyAbsence: facultyAbsenceSim,
      labFailure: labFailureSim,
      summary: simulationState.summary,
    });
    addToast('Simulation snapshot saved to database!');
  };

  const handleGenerateAiRecovery = async () => {
    setLoadingAi(true);
    const impacted = simulationState.resources.filter((r) => r.simStatus !== 'Operational');
    const result = await fetchAiRecoveryPlan(
      {
        faults: simFaults,
        facultyAbsence: facultyAbsenceSim.active ? facultyAbsenceSim.facultyIds : [],
        labFailure: labFailureSim.active ? labFailureSim : null,
      },
      impacted
    );
    if (result?.recommendations) {
      setAiPlan(result.recommendations);
      addToast('Gemini AI recovery plan generated!');
    } else {
      setAiPlan(simulationState.recommendations);
      addToast('Generated deterministic Campus Crew recovery plan.', 'info');
    }
    setLoadingAi(false);
  };

  const handleRestoreAll = async () => {
    setAiPlan(null);
    setActivePlanModal(null);
    await restoreAllSimulations();
  };

  const { summary, resources, affectedClasses, recommendations, scenarios } = simulationState;
  const facScenario = scenarios.facultyAbsence;
  const labScenario = scenarios.labFailure;
  const activeRecommendations = aiPlan || recommendations;

  return (
    <div className="space-y-6">
      {/* Header & Restore All Controls */}
      <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-rose-500" /> Cascading Failure & Resilience Simulator
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Simulate Faculty Absence or Laboratory Failure using live Campus Crew timetables, substitute constraints, and the 3D Digital Twin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleSaveSimulation} className="btn-secondary text-xs">
            <Save className="h-3.5 w-3.5" /> Save Snapshot
          </button>
          <button onClick={handleRestoreAll} className="btn-primary text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Restore All
          </button>
        </div>
      </div>

      {/* KPI Impact Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Operational Nodes</div>
          <div className="font-display text-2xl font-bold text-emerald-500 mt-1">
            {summary.operational} / {summary.totalResources}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Degraded / Offline</div>
          <div className="font-display text-2xl font-bold text-rose-500 mt-1">
            {summary.degraded + summary.offline}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Impacted Classes</div>
          <div className="font-display text-2xl font-bold mt-1">
            {summary.affectedClassesCount}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-500">Active Failures</div>
          <div className="font-display text-2xl font-bold text-amber-500 mt-1">
            {summary.activeFailuresCount}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4 col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Recovery Progress</span>
            <span className="font-mono font-bold text-emerald-500">
              {summary.recoveryProgressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-3 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${summary.recoveryProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* ONLY TWO INTERACTIVE FAILURE SCENARIO CARDS */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* CARD 1: FACULTY ABSENCE */}
        <div className="glass-card rounded-2xl p-5 space-y-4 border-t-4 border-t-amber-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-500 font-bold">
                Scenario 1
              </span>
              <h4 className="font-display font-bold text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-500" /> Faculty Absence
              </h4>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                !facScenario.active
                  ? STATUS_BADGE.Operational
                  : facScenario.recovered
                  ? STATUS_BADGE.Recovered
                  : STATUS_BADGE.Degraded
              }`}
            >
              {!facScenario.active
                ? 'Ready'
                : facScenario.recovered
                ? 'Recovered'
                : `Severity: ${facScenario.severity}`}
            </span>
          </div>

          {/* Select 1 or 2 Absent Faculty Members */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">Select 1 or 2 Absent Faculty Members</span>
              <span className="text-[11px] font-mono text-slate-500">
                {selectedFacultyIds.length}/2 selected
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {lecturers.map((lec) => {
                const isSelected = selectedFacultyIds.includes(lec.id);
                const slotCount = db.timetables.filter(
                  (t) => t.lecturerId === lec.id && t.status !== 'cancelled'
                ).length;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => toggleFacultySelection(lec.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500 text-slate-900 dark:text-white'
                        : 'bg-slate-100/70 dark:bg-slate-800/60 border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs truncate">{lec.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 shrink-0">
                        {slotCount} slots
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {(lec.departments || [lec.department]).join(', ')} •{' '}
                      {(lec.subjects || []).slice(0, 2).join(', ')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Affected Subjects & Classes Preview */}
          <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
                {facScenario.recovered
                  ? 'Recovered Lecture Reassignments'
                  : 'Affected Subjects & Classes'}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {facScenario.recovered
                  ? `${facScenario.plannedActions.length} reassigned`
                  : `${previewFacultySlots.length} scheduled lecture(s)`}
              </span>
            </div>

            {facScenario.recovered ? (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {facScenario.plannedActions.map((act) => (
                  <div
                    key={act.id}
                    className="text-[11px] p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
                  >
                    <div className="font-semibold text-emerald-400">
                      {act.subject} ({act.branch} {act.semester})
                    </div>
                    <div className="text-slate-500 dark:text-slate-300">
                      {act.originalLecturerName} → {act.newLecturerName} • {act.newDay}{' '}
                      {act.newPeriod} • {act.newRoomName}
                    </div>
                  </div>
                ))}
              </div>
            ) : previewFacultySlots.length > 0 ? (
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {previewFacultySlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="text-[11px] p-2 rounded-lg bg-white/70 dark:bg-slate-800/70 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{slot.subject}</div>
                      <div className="text-[10px] text-slate-500">
                        {slot.branch} {slot.semester} • {slot.day} {slot.period} • {slot.roomName}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-amber-500 shrink-0">
                      {slot.lecturerName}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No scheduled timetable slots found for selected faculty.
              </p>
            )}
          </div>

          {/* Card 1 Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => triggerFacultyAbsence(selectedFacultyIds)}
              className="btn-danger text-xs flex-1"
            >
              <Play className="h-3.5 w-3.5" /> Trigger Failure
            </button>
            <button
              onClick={() =>
                setActivePlanModal((prev) => (prev === 'faculty' ? null : 'faculty'))
              }
              className="btn-secondary text-xs flex-1"
            >
              <ClipboardList className="h-3.5 w-3.5" /> View Recovery Plan
            </button>
          </div>
        </div>

        {/* CARD 2: LABORATORY FAILURE */}
        <div className="glass-card rounded-2xl p-5 space-y-4 border-t-4 border-t-rose-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-rose-500 font-bold">
                Scenario 2
              </span>
              <h4 className="font-display font-bold text-base flex items-center gap-2">
                <Cpu className="h-4 w-4 text-rose-500" /> Laboratory Failure
              </h4>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                !labScenario.active
                  ? STATUS_BADGE.Operational
                  : labScenario.recovered
                  ? STATUS_BADGE.Recovered
                  : STATUS_BADGE.Offline
              }`}
            >
              {!labScenario.active
                ? 'Ready'
                : labScenario.recovered
                ? 'Recovered'
                : `Severity: ${labScenario.severity}`}
            </span>
          </div>

          {/* Select Affected Laboratory & Failure Type */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold block">Affected Laboratory</label>
              <select
                value={selectedLabId}
                onChange={(e) => setSelectedLabId(e.target.value)}
                className="input-field text-xs py-2"
              >
                {labs.map((lab) => (
                  <option key={lab.id} value={lab.id}>
                    {lab.name} ({lab.capacity} {lab.unit})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold block">Failure Type</label>
              <select
                value={selectedFailureType}
                onChange={(e) => setSelectedFailureType(e.target.value)}
                className="input-field text-xs py-2"
              >
                {FAILURE_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Lab Building, Floor, Equipment & Impacted Sessions Preview */}
          <div className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">
                {activeLab?.name} • {activeLabMeta.floorLabel}
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Capacity: {activeLab?.capacity} {activeLab?.unit}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeLabMeta.equipment.map((eq) => (
                <span
                  key={eq}
                  className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-[10px] font-mono"
                >
                  {eq}
                </span>
              ))}
            </div>

            {labScenario.recovered ? (
              <div className="space-y-1.5">
                {labScenario.plannedActions.map((act) => (
                  <div
                    key={act.id}
                    className="text-[11px] p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20"
                  >
                    <div className="font-semibold text-emerald-400">
                      {act.subject} ({act.branch} {act.semester}) → {act.newLabName}
                    </div>
                    <div className="text-slate-500 dark:text-slate-300">
                      {act.newDay} {act.newPeriod} • Original lab repaired & restored
                    </div>
                  </div>
                ))}
              </div>
            ) : previewLabSlots.length > 0 ? (
              <div className="space-y-1">
                {previewLabSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="text-[11px] p-2 rounded-lg bg-white/70 dark:bg-slate-800/70 flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold truncate">
                      {slot.subject} ({slot.branch} {slot.semester})
                    </span>
                    <span className="text-[10px] font-mono text-rose-400 shrink-0">
                      {slot.day} {slot.period}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-slate-500">
                Lab hardware & project workstations impacted if failure is triggered.
              </p>
            )}
          </div>

          {/* Card 2 Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => triggerLabFailure(selectedLabId, selectedFailureType)}
              className="btn-danger text-xs flex-1"
            >
              <Play className="h-3.5 w-3.5" /> Trigger Failure
            </button>
            <button
              onClick={() => setActivePlanModal((prev) => (prev === 'lab' ? null : 'lab'))}
              className="btn-secondary text-xs flex-1"
            >
              <ClipboardList className="h-3.5 w-3.5" /> View Recovery Plan
            </button>
          </div>
        </div>
      </div>

      {/* CASCADING FAILURE VISUALIZATION (CONNECTED NODES & ARROWS) */}
      {(facScenario.active || labScenario.active) && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display font-bold text-base">
                Dynamic Cascading Failure Propagation
              </h4>
              <p className="text-xs text-slate-500">
                Real-time dependency chain showing failed, indirectly affected, and recovered nodes.
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-emerald-500">
              Recovery Progress: {summary.recoveryProgressPct}%
            </span>
          </div>

          {facScenario.active && (
            <div className="space-y-3">
              <CascadingChainGraph
                title={`Scenario 1: Faculty Absence (${facScenario.absentFaculty
                  .map((f) => f.name)
                  .join(' & ')})`}
                nodes={facScenario.cascadingChain}
              />
              <div className="grid md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/50 space-y-1.5">
                  <div className="font-semibold">Cascading Effects</div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {facScenario.cascadingEffects.map((ef, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-amber-500 mt-0.5">•</span>
                        <span>{ef}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Faculty Absence Recovery</span>
                    {!facScenario.recovered && (
                      <button
                        onClick={executeFacultyRecovery}
                        className="btn-primary text-[11px] py-1.5 px-3"
                      >
                        <Wrench className="h-3.5 w-3.5" /> Execute Recovery
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Subjects: {facScenario.affectedSubjects.join(', ') || 'None'} • Classes:{' '}
                    {facScenario.affectedGroups.join(', ') || 'None'}
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {facScenario.plannedActions.map((act) => (
                      <div
                        key={act.id}
                        className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-[11px]"
                      >
                        <div className="font-semibold">
                          {act.subject} → {act.newLecturerName} ({act.newDay} {act.newPeriod})
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {act.reasoning} (Workload: {act.workloadBefore} → {act.workloadAfter})
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {labScenario.active && (
            <div className="space-y-3">
              <CascadingChainGraph
                title={`Scenario 2: Laboratory Failure (${labScenario.lab?.name || 'Laboratory'} — ${labScenario.failureType})`}
                nodes={labScenario.cascadingChain}
              />
              <div className="grid md:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/50 space-y-1.5">
                  <div className="font-semibold">Cascading Effects</div>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {labScenario.cascadingEffects.map((ef, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-rose-500 mt-0.5">•</span>
                        <span>{ef}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-100/60 dark:bg-slate-800/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Laboratory Reallocation & Repair</span>
                    {!labScenario.recovered && (
                      <button
                        onClick={() => executeLabRecovery({ restoreOriginalLab: true })}
                        className="btn-primary text-[11px] py-1.5 px-3"
                      >
                        <Wrench className="h-3.5 w-3.5" /> Execute Recovery
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Floor: {activeLabMeta.floorLabel} • Cause: {labScenario.failureType}
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {labScenario.plannedActions.map((act) => (
                      <div
                        key={act.id}
                        className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-[11px]"
                      >
                        <div className="font-semibold">
                          {act.subject} → {act.newLabName} (Cap: {act.newLabCapacity} ≥{' '}
                          {act.requiredCapacity})
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{act.reasoning}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW RECOVERY PLAN DETAIL PANEL (when View Recovery Plan clicked) */}
      {activePlanModal && (
        <div className="glass-card rounded-2xl p-5 border-2 border-brand-500/40 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display font-bold text-base">
                {activePlanModal === 'faculty'
                  ? 'Scenario 1: Faculty Absence Recovery Plan'
                  : 'Scenario 2: Laboratory Failure Recovery Plan'}
              </h4>
              <p className="text-xs text-slate-500">
                Connected directly to Campus Crew timetable constraints, faculty workload, and laboratory capacity records.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activePlanModal === 'faculty' && facScenario.active && !facScenario.recovered && (
                <button onClick={executeFacultyRecovery} className="btn-primary text-xs">
                  <Wrench className="h-3.5 w-3.5" /> Apply Recovery & Update Timetable
                </button>
              )}
              {activePlanModal === 'lab' && labScenario.active && !labScenario.recovered && (
                <button
                  onClick={() => executeLabRecovery({ restoreOriginalLab: true })}
                  className="btn-primary text-xs"
                >
                  <Wrench className="h-3.5 w-3.5" /> Reallocate Labs & Repair Original
                </button>
              )}
              <button
                onClick={() => setActivePlanModal(null)}
                className="btn-secondary text-xs"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 space-y-2">
              <div className="font-bold">Recovery Workflow Steps</div>
              <ol className="space-y-1.5 list-decimal list-inside text-slate-600 dark:text-slate-300">
                {(activePlanModal === 'faculty'
                  ? facScenario.recoverySteps
                  : labScenario.recoverySteps
                ).map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 space-y-2">
              <div className="font-bold">Conflict-Free Action Queue</div>
              {(activePlanModal === 'faculty'
                ? facScenario.active
                  ? facScenario.plannedActions
                  : []
                : labScenario.active
                ? labScenario.plannedActions
                : []
              ).length > 0 ? (
                <div className="space-y-2">
                  {(activePlanModal === 'faculty'
                    ? facScenario.plannedActions
                    : labScenario.plannedActions
                  ).map((act) => (
                    <div
                      key={act.id}
                      className="p-2.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700"
                    >
                      <div className="font-semibold">{act.subject}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{act.reasoning}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">
                  Trigger the scenario first to compute conflict-free assignments for the selected failure.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Resource Dependency Grid & Integrated Recovery Recommendations Engine */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-bold text-base">
              Campus Resource Dependency & Operational Status
            </h4>
            <span className="text-[11px] font-mono text-slate-500">
              Synced with 3D Digital Twin
            </span>
          </div>

          <div className="space-y-2.5">
            {resources.map((res) => (
              <div
                key={res.id}
                className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2 transition-colors"
              >
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    {res.simStatus === 'Operational' || res.simStatus === 'Recovered' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : res.simStatus === 'Backup Power' || res.simStatus === 'Degraded' ? (
                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                    {res.name}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {res.impactReason} • Capacity: {res.capacity} {res.unit}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    STATUS_BADGE[res.simStatus] || STATUS_BADGE.Operational
                  }`}
                >
                  {res.simStatus}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-bold text-base flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-brand-500" /> Recovery Plan Engine
              </h4>
              <button
                onClick={handleGenerateAiRecovery}
                disabled={loadingAi}
                className="btn-primary text-xs py-1.5 px-3"
              >
                <Sparkles className="h-3.5 w-3.5" /> {loadingAi ? 'Analyzing...' : 'AI Plan'}
              </button>
            </div>

            <div className="space-y-3">
              {activeRecommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2 py-0.5 rounded bg-brand-500/15 text-brand-500 font-mono font-bold">
                      {rec.priority} • {rec.target}
                    </span>
                    <span className="text-slate-500">Est. {rec.estimatedRecoveryMins} min</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed pt-1">
                    {rec.action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {affectedClasses.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h4 className="font-display font-bold text-sm text-rose-500">
                Impacted Scheduled Classes ({affectedClasses.length})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {affectedClasses.map((cls) => (
                  <div
                    key={cls.id}
                    className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs"
                  >
                    <div className="font-semibold">
                      {cls.subject} ({cls.branch} {cls.semester})
                    </div>
                    <div className="text-slate-500">
                      {cls.day} {cls.period} • {cls.roomName} • {cls.lecturerName}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {db.simulations.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-2">
              <h4 className="font-display font-bold text-sm">Saved Simulation Snapshots</h4>
              <p className="text-xs text-slate-500">
                {db.simulations.length} snapshot(s) persisted in database.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
