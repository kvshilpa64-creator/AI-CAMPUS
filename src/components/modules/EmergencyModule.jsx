import React, { useMemo, useState } from 'react';
import {
  Siren,
  Flame,
  ShieldAlert,
  Route,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Ban,
  Megaphone,
  RotateCcw,
  Crosshair,
  Building2,
  Navigation,
  Clock,
  Info,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TWIN_LAYERS } from '../../data/campusTwinArchitecture';
import {
  EMERGENCY_SCENARIOS,
  getSelectableOriginNodes,
  getToggleableRouteNodes,
  getAssemblyPointNodes,
} from '../../services/emergencyEngine';
import DigitalTwin3D from './DigitalTwin3D';

export default function EmergencyModule() {
  const {
    user,
    db,
    emergencySim,
    emergencyState,
    emergencyPickMode,
    setEmergencyPickMode,
    triggerEmergency,
    updateEmergencyConfig,
    toggleBlockedPathNode,
    clearEmergency,
    broadcastEmergencyAlert,
  } = useApp();

  const [floorFilter, setFloorFilter] = useState('all');

  const isAdmin = user?.role === 'admin';
  const originNodes = useMemo(() => getSelectableOriginNodes(), []);
  const toggleableNodes = useMemo(() => getToggleableRouteNodes(), []);
  const assemblyNodes = useMemo(() => getAssemblyPointNodes(), []);

  const filteredOriginNodes = useMemo(() => {
    if (floorFilter === 'all') return originNodes;
    return originNodes.filter((n) => n.layerId === floorFilter);
  }, [originNodes, floorFilter]);

  const currentScenarioMeta = EMERGENCY_SCENARIOS[0];

  const activeRoute =
    emergencyState?.routes?.[emergencySim.selectedRouteIndex] ||
    emergencyState?.primaryRoute ||
    null;

  const affectedCampusResources = useMemo(() => {
    if (!emergencyState) return [];
    const idSet = new Set(emergencyState.affectedResourceIds || []);
    return db.campusResources.filter((r) => idSet.has(r.id));
  }, [emergencyState, db.campusResources]);

  return (
    <div className="space-y-6">
      {/* Header + Disclaimer */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0">
              <Siren className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-rose-500 font-semibold">
                Fire Emergency Response & Evacuation Simulator
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
                3D Campus Fire Emergency & Evacuation Routing
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Simulate Fire Emergency drills directly on the 4-level UBDT Architectural Digital Twin with dynamic blocked-corridor rerouting.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!emergencyState ? (
              <button
                onClick={() => triggerEmergency({ scenarioType: 'Fire' })}
                className="btn-primary bg-rose-600 hover:bg-rose-700 text-xs"
              >
                <Flame className="h-4 w-4" /> Start Fire Emergency Simulation
              </button>
            ) : (
              <>
                {isAdmin && (
                  <button
                    onClick={broadcastEmergencyAlert}
                    className="btn-primary bg-amber-600 hover:bg-amber-700 text-xs"
                  >
                    <Megaphone className="h-4 w-4" /> Broadcast Drill Notice
                  </button>
                )}
                <button onClick={clearEmergency} className="btn-secondary text-xs">
                  <RotateCcw className="h-4 w-4" /> Clear Simulation
                </button>
              </>
            )}
          </div>
        </div>

        {/* Simulation Modeling Disclaimer */}
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-700 dark:text-amber-300">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{currentScenarioMeta.disclaimer}</span>
        </div>
      </div>

      {/* Scenario Configuration + Blocked Corridors/Stairs/Exits */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left: Scenario Controls */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display font-bold text-sm flex items-center gap-2">
              <Flame className="h-4 w-4 text-rose-500" /> Fire Emergency Setup
            </h3>
            <button
              onClick={() => {
                if (!emergencySim.active) triggerEmergency({});
                setEmergencyPickMode((p) => !p);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-all ${
                emergencyPickMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-500'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />{' '}
              {emergencyPickMode ? 'Click Room in 3D Below' : 'Pick Origin in 3D'}
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Building / Floor Filter
              </label>
              <select
                value={floorFilter}
                onChange={(e) => setFloorFilter(e.target.value)}
                className="input-field text-xs"
              >
                <option value="all">All Levels (Ground – Level 03)</option>
                {TWIN_LAYERS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.planeNumber} — {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Severity Level
              </label>
              <select
                value={emergencySim.severity}
                onChange={(e) =>
                  triggerEmergency({ severity: e.target.value })
                }
                className="input-field text-xs"
              >
                {currentScenarioMeta.severities.map((sev) => (
                  <option key={sev} value={sev}>
                    {sev}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Exact Emergency Room or Outdoor Location (RED)
            </label>
            <select
              value={emergencySim.originId}
              onChange={(e) =>
                triggerEmergency({
                  originId: e.target.value,
                  evacuationStartId: e.target.value,
                })
              }
              className="input-field text-xs"
            >
              {filteredOriginNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.layerId.toUpperCase()} • {n.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Evacuation Starting Room / Position
            </label>
            <select
              value={emergencySim.evacuationStartId}
              onChange={(e) =>
                triggerEmergency({ evacuationStartId: e.target.value })
              }
              className="input-field text-xs"
            >
              {originNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.layerId.toUpperCase()} • {n.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Propagation Radius (Hops):{' '}
                <span className="text-orange-400 font-mono">{emergencySim.propagationHops}</span>
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={1}
                value={emergencySim.propagationHops}
                onChange={(e) =>
                  triggerEmergency({ propagationHops: Number(e.target.value) })
                }
                className="w-full accent-orange-500"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>1 (Adjacent)</span>
                <span>2 (Wing)</span>
                <span>3 (Extended)</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Emergency Description
              </label>
              <input
                type="text"
                value={emergencySim.description}
                onChange={(e) => updateEmergencyConfig({ description: e.target.value })}
                placeholder="Describe drill scenario..."
                className="input-field text-xs"
              />
            </div>
          </div>

          <button
            onClick={() => triggerEmergency({})}
            className="btn-primary w-full bg-rose-600 hover:bg-rose-700 text-xs justify-center"
          >
            <Siren className="h-4 w-4" />{' '}
            {emergencyState ? 'Apply & Recalculate Evacuation Routes' : 'Activate Emergency Scenario'}
          </button>
        </div>

        {/* Right: Unavailable Corridors / Stairwells / Exits Toggle Matrix */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-sm flex items-center gap-2">
                <Ban className="h-4 w-4 text-slate-400" /> Corridor, Stairwell & Exit Availability
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Mark any corridor, stairwell, or exit unavailable (GREY) to force immediate alternative evacuation route calculation.
              </p>
            </div>
            {emergencySim.manualBlockedIds.length > 0 && (
              <button
                onClick={() => updateEmergencyConfig({ manualBlockedIds: [] })}
                className="text-[11px] text-brand-500 font-semibold hover:underline"
              >
                Unblock All Manual ({emergencySim.manualBlockedIds.length})
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-[290px] overflow-y-auto pr-1">
            {toggleableNodes.map((node) => {
              const isManualBlocked = emergencySim.manualBlockedIds.includes(node.id);
              const isAutoBlocked =
                emergencyState?.autoBlockedIds?.includes(node.id) && !isManualBlocked;
              const isBlocked = isManualBlocked || isAutoBlocked;
              const isAffected =
                !isBlocked && emergencyState?.affectedNodeIds?.includes(node.id);
              const isInActiveRoute = activeRoute?.nodeIds?.includes(node.id);

              return (
                <button
                  key={node.id}
                  onClick={() => toggleBlockedPathNode(node.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all text-[11px] ${
                    isBlocked
                      ? 'bg-slate-600/25 border-slate-400/60 text-slate-300'
                      : isInActiveRoute
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : isAffected
                      ? 'bg-orange-500/12 border-orange-500/35 text-orange-300'
                      : 'bg-slate-100/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono font-bold text-[10px]">
                    <span className="truncate">{node.shortLabel}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded ${
                        isBlocked
                          ? 'bg-slate-700 text-slate-200'
                          : isInActiveRoute
                          ? 'bg-emerald-600 text-white'
                          : isAffected
                          ? 'bg-orange-600 text-white'
                          : 'bg-emerald-500/15 text-emerald-500'
                      }`}
                    >
                      {isAutoBlocked
                        ? 'AUTO-BLOCKED'
                        : isManualBlocked
                        ? 'BLOCKED'
                        : isInActiveRoute
                        ? 'ROUTE'
                        : isAffected
                        ? 'CAUTION'
                        : 'OPEN'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {node.type.toUpperCase()} • {node.layerId.toUpperCase()}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live 3D Architectural Digital Twin + Evacuation Routes & Impact */}
      <DigitalTwin3D embeddedMode />

      {/* Evacuation Routes & Campus Impact Summary */}
      {emergencyState ? (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Evacuation Routes List & Turn-by-Turn */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Route className="h-4 w-4 text-emerald-500" /> Computed Evacuation Routes to Assembly Points
              </h3>
              <span className="text-[11px] font-mono text-slate-500">
                Start: {emergencyState.evacuationStartNode?.shortLabel}
              </span>
            </div>

            {emergencyState.allRoutesBlocked ? (
              <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">No Clear Exit Path Available</div>
                  <p className="mt-1">
                    All corridors, stairwells, or exits leading from{' '}
                    <strong>{emergencyState.evacuationStartNode?.shortLabel}</strong> to designated assembly points are currently marked unavailable. Unblock a stairwell or exit above to calculate an alternative route.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {emergencyState.routes.map((route, idx) => {
                    const isSelected =
                      (emergencySim.selectedRouteIndex || 0) === idx;
                    return (
                      <button
                        key={route.id}
                        onClick={() => updateEmergencyConfig({ selectedRouteIndex: idx })}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'bg-emerald-500/15 border-emerald-500/60 shadow-sm'
                            : 'bg-slate-100/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-emerald-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-bold">
                          <span className="text-emerald-400">
                            {idx === 0 ? 'PRIMARY' : `ALT ${idx}`}
                          </span>
                          <span className="flex items-center gap-1 text-slate-400">
                            <Clock className="h-3 w-3" /> ~{route.estimatedSeconds}s
                          </span>
                        </div>
                        <div className="font-semibold text-xs mt-1 truncate">
                          {route.assemblyPoint.shortLabel}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Via {route.exitUsed?.shortLabel || 'Exit'} • {route.totalMeters}m
                        </div>
                        <div
                          className={`text-[10px] font-semibold mt-1 ${
                            route.affectedHopsCount === 0
                              ? 'text-emerald-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {route.safetyRating}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {activeRoute && (
                  <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                        <Navigation className="h-3.5 w-3.5" /> Active 3D Route Steps →{' '}
                        {activeRoute.assemblyPoint.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {activeRoute.totalMeters}m • {activeRoute.stairUsed}
                      </span>
                    </div>
                    <ol className="space-y-1.5 text-xs">
                      {activeRoute.instructions.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="h-5 w-5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span className="text-slate-700 dark:text-slate-200">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Affected Rooms, Exits, Assembly Points & Infrastructure */}
          <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-orange-500" /> Affected Areas & Campus Status
            </h3>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
                <div className="text-[10px] font-mono uppercase text-rose-400">Emergency Origin</div>
                <div className="font-bold mt-0.5 truncate">{emergencyState.originNode.shortLabel}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {emergencyState.originNode.layerId.toUpperCase()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/30">
                <div className="text-[10px] font-mono uppercase text-orange-400">Potentially Affected</div>
                <div className="font-bold mt-0.5">
                  {emergencyState.affectedRooms.length} Room(s) / {emergencyState.affectedNodeIds.length} Zone(s)
                </div>
                <div className="text-[10px] text-slate-400">
                  {emergencyState.blockedNodeIds.length} Blocked Path(s)
                </div>
              </div>
            </div>

            {/* Available vs Blocked Exits */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500">
                Campus Exits & Assembly Points
              </div>
              <div className="flex flex-wrap gap-1.5">
                {emergencyState.availableExits.map((ex) => (
                  <span
                    key={ex.id}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-400 flex items-center gap-1"
                  >
                    <CheckCircle2 className="h-3 w-3" /> {ex.shortLabel} (Open)
                  </span>
                ))}
                {emergencyState.blockedExits.map((ex) => (
                  <span
                    key={ex.id}
                    className="px-2 py-1 rounded-lg bg-slate-600/30 border border-slate-500/40 text-[10px] font-mono text-slate-300 flex items-center gap-1"
                  >
                    <Ban className="h-3 w-3" /> {ex.shortLabel} (Blocked)
                  </span>
                ))}
                {assemblyNodes.map((asm) => (
                  <span
                    key={asm.id}
                    className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-mono text-emerald-300 flex items-center gap-1"
                  >
                    <MapPin className="h-3 w-3" /> {asm.shortLabel}
                  </span>
                ))}
              </div>
            </div>

            {/* Affected Campus Crew Rooms & Infrastructure */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Building2 className="h-3.5 w-3.5" /> Affected Campus Rooms & Infrastructure
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {emergencyState.affectedRooms.map((room) => {
                  const st = emergencyState.nodeStates[room.id];
                  return (
                    <div
                      key={room.id}
                      className="px-3 py-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium">{room.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                          st === 'ORIGIN'
                            ? 'bg-rose-500/20 text-rose-400'
                            : st === 'BLOCKED'
                            ? 'bg-slate-600 text-slate-200'
                            : 'bg-orange-500/20 text-orange-400'
                        }`}
                      >
                        {st === 'ORIGIN' ? 'EMERGENCY' : st === 'BLOCKED' ? 'INACCESSIBLE' : 'AFFECTED'}
                      </span>
                    </div>
                  );
                })}
                {affectedCampusResources.map((res) => (
                  <div
                    key={res.id}
                    className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] flex items-center justify-between gap-2"
                  >
                    <span className="truncate">Linked Asset: {res.name}</span>
                    <span className="text-[10px] font-mono text-amber-400">{res.type}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-2xl p-6 text-center space-y-2">
          <div className="text-sm font-semibold">
            Click "Start Fire Emergency Simulation" (or click "Pick Origin in 3D") to begin a campus evacuation drill.
          </div>
          <p className="text-xs text-slate-500">
            Active emergency zones, blocked corridors, staircases, safe exits, and animated 3D evacuation paths to assembly points will render directly inside the Campus Crew Digital Twin above.
          </p>
        </div>
      )}
    </div>
  );
}
