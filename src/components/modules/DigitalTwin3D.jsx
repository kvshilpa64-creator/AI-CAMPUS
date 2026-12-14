import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Layers,
  Maximize2,
  Minimize2,
  Users,
  Building2,
  AlertTriangle,
  Zap,
  Wifi,
  Activity,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  CalendarClock,
  MessageSquareWarning,
  Cpu,
  BookOpen,
  CheckCircle2,
  XCircle,
  Siren,
  Route,
  Crosshair,
  Search,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  TWIN_LAYERS,
  TWIN_ROOMS,
  getLayerMeta,
  getLinkedCampusData,
} from '../../data/campusTwinArchitecture';
import { CampusTwinScene } from '../../services/campusTwinScene';
import { fetchAiRecoveryPlan } from '../../services/simulationEngine';

const STATUS_BADGE = {
  Operational: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Recovered: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
  'Backup Power': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Degraded: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  Offline: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

const VIEW_PRESETS = [
  { id: 'iso', label: 'ISO' },
  { id: 'top', label: 'Top' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
];

export default function DigitalTwin3D({ embeddedMode = false }) {
  const {
    db,
    auditoriumCapacity,
    setAuditoriumCapacity,
    simFaults,
    setSimFaults,
    upsActive,
    setUpsActive,
    executeFacultyRecovery,
    executeLabRecovery,
    simulationState,
    emergencySim,
    emergencyState,
    emergencyPickMode,
    setEmergencyPickMode,
    triggerEmergency,
    updateEmergencyConfig,
    clearEmergency,
    addToast,
  } = useApp();

  const containerRef = useRef(null);
  const sceneRef = useRef(null);

  const [selectedLayerId, setSelectedLayerId] = useState('all');
  const [selectedRoomId, setSelectedRoomId] = useState('CR-101');
  const [explodedDistance, setExplodedDistance] = useState(1.6);
  const [viewPreset, setViewPreset] = useState('iso');
  const [showPower, setShowPower] = useState(true);
  const [showData, setShowData] = useState(true);
  const [showPulses, setShowPulses] = useState(true);
  const [hoverInfo, setHoverInfo] = useState(null);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [aiPlan, setAiPlan] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const searchMatches = useMemo(() => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return [];
    return TWIN_ROOMS.filter((room) => {
      const layer = getLayerMeta(room.layerId);
      const haystack = [
        room.code,
        room.name,
        room.category,
        room.department,
        room.semester,
        room.faculty,
        layer.planeNumber,
        layer.title,
        ...(room.subjects || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [subjectSearch]);

  const activeFloorMeta = useMemo(
    () => (selectedLayerId === 'all' ? null : getLayerMeta(selectedLayerId)),
    [selectedLayerId]
  );

  const activeFloorRooms = useMemo(
    () =>
      selectedLayerId === 'all'
        ? TWIN_ROOMS
        : TWIN_ROOMS.filter((r) => r.layerId === selectedLayerId),
    [selectedLayerId]
  );

  // Build room status map directly from Campus Crew's live simulationState & complaints
  const roomStatusMap = useMemo(() => {
    const map = {};
    for (const room of TWIN_ROOMS) {
      const linked = getLinkedCampusData(room, {
        simulationResources: simulationState.resources,
        timetables: db.timetables,
        complaints: db.complaints,
        scenarios: simulationState.scenarios,
      });
      map[room.id] = {
        simStatus: linked.simStatus,
        impactReason: linked.impactReason,
        openComplaintsCount: linked.openComplaints.length,
        affectedClassesCount: linked.scheduledClasses.length,
      };
    }
    return map;
  }, [simulationState.resources, simulationState.scenarios, db.timetables, db.complaints]);

  const roomStatusRef = useRef(roomStatusMap);
  roomStatusRef.current = roomStatusMap;

  const emergencyPickRef = useRef(emergencyPickMode);
  emergencyPickRef.current = emergencyPickMode;

  const emergencyActiveRef = useRef(Boolean(emergencyState));
  emergencyActiveRef.current = Boolean(emergencyState);

  // Initialize Source 1 Three.js Architectural Scene once on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const twin = new CampusTwinScene(containerRef.current, {
      onHoverRoom: (room, pos) => {
        if (!room) {
          setHoverInfo(null);
          return;
        }
        const status = roomStatusRef.current[room.id] || {};
        setHoverInfo({
          room,
          x: pos.x,
          y: pos.y,
          simStatus: status.simStatus || 'Operational',
          openComplaintsCount: status.openComplaintsCount || 0,
        });
      },
      onSelectRoom: (room, layer) => {
        setSelectedRoomId(room.id);
        if (layer?.id) {
          setSelectedLayerId(layer.id);
        }
        if (emergencyPickRef.current) {
          triggerEmergency({ originId: room.id, evacuationStartId: room.id });
        } else if (emergencyActiveRef.current) {
          updateEmergencyConfig({ evacuationStartId: room.id });
        }
      },
    });

    sceneRef.current = twin;
    twin.setRoomStatusMap(roomStatusRef.current);
    twin.setAuditoriumCapacity(auditoriumCapacity);
    twin.setEmergencyOverlay(emergencyState, emergencySim.selectedRouteIndex);
    twin.selectRoom(emergencyState?.originNode?.id || 'CR-101');

    return () => {
      twin.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Keep 3D scene synchronized with live Campus Crew simulation & complaints
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.setRoomStatusMap(roomStatusMap);
    }
  }, [roomStatusMap]);

  // Keep 3D Auditorium seating synced with Campus Crew auditoriumCapacity slider
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.setAuditoriumCapacity(auditoriumCapacity);
    }
  }, [auditoriumCapacity]);

  // Keep 3D scene synchronized with Emergency Response overlay & selected evacuation route
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.setEmergencyOverlay(emergencyState, emergencySim.selectedRouteIndex);
    }
  }, [emergencyState, emergencySim.selectedRouteIndex]);

  // Clear stale AI recovery plan when simulation faults change
  useEffect(() => {
    setAiPlan(null);
  }, [simFaults, upsActive]);

  const selectedRoom = useMemo(
    () => TWIN_ROOMS.find((r) => r.id === selectedRoomId) || TWIN_ROOMS[0],
    [selectedRoomId]
  );

  const selectedLayer = useMemo(
    () => getLayerMeta(selectedRoom?.layerId),
    [selectedRoom]
  );

  const linkedData = useMemo(
    () =>
      getLinkedCampusData(selectedRoom, {
        simulationResources: simulationState.resources,
        timetables: db.timetables,
        complaints: db.complaints,
        scenarios: simulationState.scenarios,
      }),
    [selectedRoom, simulationState.resources, simulationState.scenarios, db.timetables, db.complaints]
  );

  const impactedRoomsList = useMemo(
    () =>
      TWIN_ROOMS.filter((r) => {
        const st = roomStatusMap[r.id]?.simStatus;
        return st && st !== 'Operational';
      }),
    [roomStatusMap]
  );

  const handleLayerChange = (layerId) => {
    setSelectedLayerId(layerId);
    sceneRef.current?.setLayer(layerId);
  };

  const handleExplodedChange = (dist) => {
    setExplodedDistance(dist);
    sceneRef.current?.setExplodedDistance(dist);
  };

  const handleViewPreset = (preset) => {
    setViewPreset(preset);
    sceneRef.current?.setViewPreset(preset);
  };

  const handleResetView = () => {
    setSelectedLayerId('all');
    setExplodedDistance(1.6);
    setViewPreset('iso');
    sceneRef.current?.resetView();
  };

  const handleSelectRoomFromList = (roomId) => {
    const target = TWIN_ROOMS.find((r) => r.id === roomId);
    if (!target) return;
    setSelectedRoomId(roomId);
    setSelectedLayerId(target.layerId);
    sceneRef.current?.selectRoom(roomId, null, true);
  };

  const togglePowerLayer = () => {
    const next = !showPower;
    setShowPower(next);
    sceneRef.current?.setUtilityLayers({ showPower: next });
  };

  const toggleDataLayer = () => {
    const next = !showData;
    setShowData(next);
    sceneRef.current?.setUtilityLayers({ showData: next });
  };

  const togglePulsesLayer = () => {
    const next = !showPulses;
    setShowPulses(next);
    sceneRef.current?.setUtilityLayers({ showPulses: next });
  };

  // Uses Campus Crew's existing simFaults / setUpsActive state in AppContext
  const handleToggleResourceFault = (resourceId) => {
    if (resourceId === 'res_ups') {
      setUpsActive((prev) => !prev);
      return;
    }
    setSimFaults((prev) =>
      prev.includes(resourceId) ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
    );
  };

  // Uses Campus Crew's existing simulationEngine recovery planner
  const handleFetchRecoveryPlan = async () => {
    setLoadingAi(true);
    const impacted = simulationState.resources.filter((r) => r.simStatus !== 'Operational');
    const result = await fetchAiRecoveryPlan(simFaults, impacted);
    if (result?.recommendations) {
      setAiPlan(result.recommendations);
      addToast('Gemini AI recovery plan generated for 3D twin!');
    } else {
      setAiPlan(simulationState.recommendations);
      addToast('Loaded Campus Crew deterministic recovery plan.', 'info');
    }
    setLoadingAi(false);
  };

  const activeRecommendations = aiPlan || simulationState.recommendations;

  return (
    <div className="space-y-4">
      {/* Top Architectural Controls Bar */}
      <div className="glass-card rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display font-bold text-sm sm:text-base">
                  3D Architectural Campus Twin
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-[11px] font-mono font-semibold text-amber-500">
                  {selectedLayerId === 'all'
                    ? 'ALL LEVELS (00–03)'
                    : `${getLayerMeta(selectedLayerId).planeNumber} • ${getLayerMeta(selectedLayerId).accentCode}`}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                Explodable 4-level CAD model synced with live Campus Crew resources, timetables & failure cascade
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => handleExplodedChange(0)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                explodedDistance === 0
                  ? 'bg-brand-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Minimize2 className="h-3.5 w-3.5" /> Assemble
            </button>
            <button
              onClick={() => handleExplodedChange(2.2)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                explodedDistance > 0
                  ? 'bg-brand-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" /> Explode Floors
            </button>
            <button
              onClick={handleResetView}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              title="Reset camera & layers"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Level Selector Pills + Utility Toggles + Explode Spacing */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => handleLayerChange('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                selectedLayerId === 'all'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-300 border border-transparent'
              }`}
            >
              All Levels
            </button>
            {TWIN_LAYERS.map((layer) => (
              <button
                key={layer.id}
                onClick={() => handleLayerChange(layer.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                  selectedLayerId === layer.id
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 dark:text-slate-300 border border-transparent'
                }`}
              >
                {layer.planeNumber}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px]">
              <span className="text-slate-500 font-mono">Explode</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.2}
                value={explodedDistance}
                onChange={(e) => handleExplodedChange(parseFloat(e.target.value))}
                className="w-20 sm:w-24 accent-amber-500"
              />
              <span className="font-mono font-semibold text-amber-400 w-9 text-right">
                {explodedDistance.toFixed(1)}m
              </span>
            </div>

            <button
              onClick={togglePowerLayer}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-all ${
                showPower
                  ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent'
              }`}
            >
              <Zap className="h-3 w-3" /> Power
            </button>
            <button
              onClick={toggleDataLayer}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-all ${
                showData
                  ? 'bg-purple-500/15 text-purple-300 border-purple-400/40'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent'
              }`}
            >
              <Wifi className="h-3 w-3" /> Data
            </button>
            <button
              onClick={togglePulsesLayer}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-all ${
                showPulses
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-100 dark:bg-slate-800/60 text-slate-500 border-transparent'
              }`}
            >
              <Activity className="h-3 w-3" /> Pulses
            </button>
          </div>
        </div>

        {/* Subject Search & Floor Information Panel */}
        <div className="pt-2.5 border-t border-slate-200/70 dark:border-slate-800/80 grid md:grid-cols-12 gap-3 items-start">
          {/* Subject & Room Search */}
          <div className="md:col-span-5 relative">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder="Search CSE subject, room, or faculty (e.g. Python, Cloud)..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs focus:outline-none focus:border-amber-500/60"
              />
            </div>
            {subjectSearch.trim() && (
              <div className="mt-1.5 max-h-44 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg p-1.5 space-y-1">
                {searchMatches.length === 0 ? (
                  <div className="text-[11px] text-slate-500 px-2 py-1.5">
                    No matching 3D room or CSE subject found.
                  </div>
                ) : (
                  searchMatches.map((rm) => {
                    const lyr = getLayerMeta(rm.layerId);
                    return (
                      <button
                        key={rm.id}
                        onClick={() => {
                          handleSelectRoomFromList(rm.id);
                          setSubjectSearch('');
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-amber-500/10 transition-colors text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span className="truncate">
                            {rm.code} • {rm.name}
                          </span>
                          <span className="text-[10px] font-mono text-amber-500 shrink-0">
                            {lyr.planeNumber}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {(rm.subjects || []).join(' • ')} {rm.faculty ? `— ${rm.faculty}` : ''}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Floor Information Panel */}
          <div className="md:col-span-7 px-3 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/80 text-[11px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-slate-800 dark:text-slate-100">
                {activeFloorMeta
                  ? `${activeFloorMeta.planeNumber}: ${activeFloorMeta.title}`
                  : 'All Campus Levels (LEVEL 00 – LEVEL 03)'}
              </div>
              <span className="text-[10px] font-mono text-amber-500">
                {activeFloorRooms.length} Zone(s)
              </span>
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
              {activeFloorMeta
                ? activeFloorMeta.subtitle
                : 'L0: Programming Fundamentals • L1: Core CS • L2: Advanced Computing • L3: Research & Emerging Tech'}
            </div>
            {activeFloorMeta && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {activeFloorRooms.map((rm) => (
                  <button
                    key={rm.id}
                    onClick={() => handleSelectRoomFromList(rm.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition-all ${
                      selectedRoomId === rm.id
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/50'
                        : 'bg-white/70 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500/40'
                    }`}
                  >
                    {rm.code}: {(rm.subjects || [])[0]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Active Emergency Overlay Strip */}
      {emergencyState && (
        <div className="rounded-2xl p-3.5 border bg-rose-500/10 border-rose-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Siren className="h-4 w-4 text-rose-400 shrink-0 animate-pulse" />
            <div>
              <div className="font-semibold text-rose-300">
                Emergency Simulation Active: {emergencyState.scenarioType} ({emergencyState.severity}) • Origin:{' '}
                {emergencyState.originNode.shortLabel}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {emergencyState.allRoutesBlocked
                  ? 'All exits to assembly points are currently blocked — clear a corridor/stairwell/exit to restore an evacuation path.'
                  : `Evacuation path from ${emergencyState.evacuationStartNode?.shortLabel} → ${
                      (emergencyState.routes[emergencySim.selectedRouteIndex] || emergencyState.primaryRoute)?.assemblyPoint
                        .label
                    } (${
                      (emergencyState.routes[emergencySim.selectedRouteIndex] || emergencyState.primaryRoute)?.totalMeters
                    }m, ~${
                      (emergencyState.routes[emergencySim.selectedRouteIndex] || emergencyState.primaryRoute)
                        ?.estimatedSeconds
                    }s)`}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setEmergencyPickMode((p) => !p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition-all ${
                emergencyPickMode
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900/70 text-slate-200 border-slate-700 hover:border-amber-400'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />{' '}
              {emergencyPickMode ? 'Click Any 3D Room...' : 'Pick Origin in 3D'}
            </button>
            <button
              onClick={clearEmergency}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            >
              Clear Emergency
            </button>
          </div>
        </div>
      )}

      {/* Active Failure / Recovery Highlight Strip */}
      {!emergencyState && impactedRoomsList.length > 0 && (
        <div
          className={`rounded-2xl p-3.5 border flex flex-wrap items-center justify-between gap-2 ${
            simulationState.summary.activeFailuresCount > 0
              ? 'bg-rose-500/10 border-rose-500/30'
              : 'bg-emerald-500/10 border-emerald-500/30'
          }`}
        >
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              simulationState.summary.activeFailuresCount > 0
                ? 'text-rose-400'
                : 'text-emerald-400'
            }`}
          >
            {simulationState.summary.activeFailuresCount > 0 ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>
              {simulationState.summary.activeFailuresCount > 0
                ? `Active Simulation Impact: ${impactedRoomsList.length} 3D architectural zone(s) highlighted`
                : `Recovery Complete: ${impactedRoomsList.length} 3D zone(s) restored to operational state`}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {impactedRoomsList.map((room) => {
              const st = roomStatusMap[room.id]?.simStatus;
              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoomFromList(room.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold border transition-all ${
                    STATUS_BADGE[st] || STATUS_BADGE.Offline
                  }`}
                >
                  {room.code} • {st}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Responsive 3D Viewport + Live Inspector Grid */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* 3D Architectural Viewport */}
        <div className="lg:col-span-8 glass-card rounded-2xl overflow-hidden relative h-[400px] sm:h-[540px] lg:h-[620px] bg-[#0e0f12] border border-slate-800">
          <div ref={containerRef} className="w-full h-full" />

          {/* Top-Left Camera View Presets */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1 bg-[#14151c]/90 backdrop-blur-md p-1 rounded-xl border border-slate-800">
            {VIEW_PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => handleViewPreset(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                  viewPreset === p.id
                    ? 'bg-amber-500/25 text-amber-300 border border-amber-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Top-Right Quick Room Picker (Mobile & Desktop friendly) */}
          <div className="absolute top-3 right-3">
            <select
              value={selectedRoomId || ''}
              onChange={(e) => handleSelectRoomFromList(e.target.value)}
              aria-label="Jump to 3D campus room"
              className="bg-[#14151c]/90 backdrop-blur-md text-slate-200 text-[11px] font-mono rounded-xl border border-slate-800 px-2.5 py-1.5 focus:outline-none focus:border-amber-500/60 max-w-[180px] sm:max-w-[230px]"
            >
              {TWIN_LAYERS.map((layer) => (
                <optgroup key={layer.id} label={`${layer.planeNumber} — ${layer.title}`}>
                  {TWIN_ROOMS.filter((r) => r.layerId === layer.id).map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.code} — {room.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Hover Tooltip */}
          {hoverInfo && (
            <div
              className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl bg-[#14151c]/95 border border-amber-500/40 shadow-xl text-xs max-w-[240px]"
              style={{
                left: Math.min(hoverInfo.x + 14, (containerRef.current?.clientWidth || 400) - 240),
                top: Math.max(hoverInfo.y - 12, 48),
              }}
            >
              <div className="font-mono font-bold text-amber-300">
                {hoverInfo.room.code} • {hoverInfo.simStatus}
              </div>
              <div className="text-slate-100 font-medium text-[11px] mt-0.5">
                {hoverInfo.room.name}
              </div>
              {hoverInfo.room.subjects?.length > 0 && (
                <div className="text-[10px] text-emerald-300 mt-0.5 truncate">
                  Subjects: {hoverInfo.room.subjects.join(', ')}
                </div>
              )}
              <div className="text-[10px] text-purple-300 mt-0.5">
                {hoverInfo.openComplaintsCount > 0
                  ? `${hoverInfo.openComplaintsCount} open complaint(s) • Click to inspect`
                  : 'Click to inspect room & Campus Crew status'}
              </div>
            </div>
          )}

          {/* Bottom Viewport Legend */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-xl bg-[#14151c]/90 backdrop-blur border border-slate-800 text-[10px] sm:text-[11px] text-slate-300">
              {emergencyPickMode
                ? 'Click any room in 3D to set Emergency Origin'
                : 'Drag to orbit • Pinch/Scroll to zoom • Tap any room or floor'}
            </div>
            {emergencyState ? (
              <div className="flex flex-wrap items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#14151c]/90 backdrop-blur border border-slate-800 text-[10px] sm:text-[11px] text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Emergency
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-orange-400" /> Potentially Affected
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Safe / Evac Route
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-slate-400" /> Blocked
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#14151c]/90 backdrop-blur border border-slate-800 text-[10px] sm:text-[11px] text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Operational / Recovered
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-orange-400" /> Affected
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Failed
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls, Room Inspector & Campus Crew Recovery Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected Architectural Room Inspector */}
          {selectedRoom && (
            <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-mono uppercase font-semibold">
                  <Building2 className="h-4 w-4" /> {selectedRoom.code} • {selectedLayer.planeNumber}
                </div>
                <div className="flex items-center gap-1.5">
                  {selectedRoom.category && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                      {selectedRoom.category}
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      STATUS_BADGE[linkedData.simStatus] || STATUS_BADGE.Operational
                    }`}
                  >
                    {linkedData.simStatus}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold text-base leading-snug">
                  {selectedRoom.name}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedRoom.department} • {selectedLayer.planeNumber} ({selectedLayer.title})
                </p>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedRoom.description}
              </p>

              {/* Academic Metadata: Category, Semester, Faculty, Floor */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70">
                  <div className="text-slate-500 flex items-center gap-1">
                    <GraduationCap className="h-3 w-3" /> Semester
                  </div>
                  <div className="font-semibold mt-0.5">{selectedRoom.semester || 'All Semesters'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70">
                  <div className="text-slate-500 flex items-center gap-1">
                    <Users className="h-3 w-3" /> Faculty
                  </div>
                  <div className="font-semibold truncate mt-0.5" title={selectedRoom.faculty}>
                    {selectedRoom.faculty || 'CSE Faculty Roster'}
                  </div>
                </div>
              </div>

              {/* Updated CSE Subjects Mapped to this 3D Room */}
              {selectedRoom.subjects?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-brand-500" /> Subjects Mapped to this Zone
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(new Set(selectedRoom.subjects)).map((subj) => (
                      <span
                        key={subj}
                        className="px-2 py-0.5 rounded-md bg-brand-500/15 border border-brand-500/30 text-[10px] font-semibold text-brand-500 dark:text-brand-300"
                      >
                        {subj}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Architectural Telemetry Grid */}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70">
                  <div className="text-slate-500">Power Bus</div>
                  <div className="font-mono font-semibold truncate mt-0.5" title={selectedRoom.powerBusConnection}>
                    {selectedRoom.powerBusConnection}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70">
                  <div className="text-slate-500">Nominal Load</div>
                  <div className="font-mono font-semibold mt-0.5">
                    {selectedRoom.standardLoadKW} kW • {selectedRoom.criticality}
                  </div>
                </div>
              </div>

              {/* Emergency Actions directly from 3D Room Inspector */}
              <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="flex items-center gap-1.5 text-rose-400">
                    <Siren className="h-3.5 w-3.5" /> Emergency Drill Controls
                  </span>
                  {emergencyState && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-900 text-slate-200">
                      Zone: {emergencyState.nodeStates[selectedRoom.id] || 'SAFE'}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() =>
                      triggerEmergency({
                        originId: selectedRoom.id,
                        evacuationStartId: selectedRoom.id,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold bg-rose-600 hover:bg-rose-700 text-white flex items-center gap-1"
                  >
                    <Siren className="h-3 w-3" /> Set Emergency Origin
                  </button>
                  {emergencyState && (
                    <button
                      onClick={() => updateEmergencyConfig({ evacuationStartId: selectedRoom.id })}
                      className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1"
                    >
                      <Route className="h-3 w-3" /> Route from Here
                    </button>
                  )}
                </div>
              </div>

              {/* Faculty Absence Impact on this 3D Classroom */}
              {linkedData.disruptedLectures?.length > 0 && (
                <div
                  className={`p-3 rounded-xl border space-y-2 ${
                    linkedData.disruptedLectures.every((l) => l.recovered)
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-orange-500/10 border-orange-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span
                      className={
                        linkedData.disruptedLectures.every((l) => l.recovered)
                          ? 'text-emerald-400'
                          : 'text-orange-400'
                      }
                    >
                      Faculty Absence • Classroom Status:{' '}
                      {linkedData.disruptedLectures.every((l) => l.recovered)
                        ? 'Recovered'
                        : 'Disrupted'}
                    </span>
                    {!linkedData.disruptedLectures.every((l) => l.recovered) && (
                      <button
                        onClick={executeFacultyRecovery}
                        className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]"
                      >
                        Recover Now
                      </button>
                    )}
                  </div>
                  {linkedData.disruptedLectures.map((lec) => (
                    <div key={lec.id} className="text-[11px] space-y-0.5">
                      <div className="font-semibold">
                        {lec.subject} ({lec.branch} {lec.semester})
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {lec.day} {lec.period} • Absent: {lec.originalLecturerName}
                        {lec.assignedLecturerName
                          ? ` → Substitute: ${lec.assignedLecturerName}`
                          : ' (Awaiting Substitute)'}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Laboratory Failure Impact on this 3D Lab */}
              {linkedData.labFailureDetails && (
                <div
                  className={`p-3 rounded-xl border space-y-2 ${
                    linkedData.labFailureDetails.recovered
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-rose-500/10 border-rose-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span
                      className={
                        linkedData.labFailureDetails.recovered
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                      }
                    >
                      {linkedData.labFailureDetails.recovered
                        ? `Lab Recovered (${linkedData.labFailureDetails.failureType} Resolved)`
                        : `Lab Failed: ${linkedData.labFailureDetails.failureType}`}
                    </span>
                    {!linkedData.labFailureDetails.recovered && (
                      <button
                        onClick={() => executeLabRecovery({ restoreOriginalLab: true })}
                        className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px]"
                      >
                        Execute Lab Recovery
                      </button>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Floor: {selectedLayer.planeNumber} • Equipment affected:{' '}
                    {linkedData.labFailureDetails.equipmentAffected.join(', ')}
                  </div>
                  {linkedData.labFailureDetails.plannedActions.map((act) => (
                    <div key={act.id} className="text-[10px] text-slate-300">
                      • {act.subject} ({act.branch} {act.semester}) → {act.newLabName}
                    </div>
                  ))}
                </div>
              )}

              {/* Equipment Chips */}
              {selectedRoom.equipment?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5" /> Architectural Equipment
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoom.equipment.map((eq) => (
                      <span
                        key={eq}
                        className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-[10px] font-mono text-slate-700 dark:text-slate-300"
                      >
                        {eq}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Campus Crew Resource Nodes & Fault Toggle */}
              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold text-slate-500 uppercase font-mono">
                  Linked Campus Crew Nodes
                </div>
                {linkedData.linkedResources.map((res) => {
                  const isFaulted =
                    res.id === 'res_ups' ? !upsActive : simFaults.includes(res.id);
                  return (
                    <div
                      key={res.id}
                      className="p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold flex items-center gap-1.5 truncate">
                          {res.simStatus === 'Operational' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                          )}
                          <span className="truncate">{res.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {res.impactReason}
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleResourceFault(res.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold shrink-0 transition-all ${
                          isFaulted
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {isFaulted ? 'Restore' : 'Simulate Fault'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Scheduled Timetable Classes in Linked Room */}
              {linkedData.scheduledClasses.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-brand-500" /> Scheduled Classes ({linkedData.scheduledClasses.length})
                  </div>
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {linkedData.scheduledClasses.map((cls) => (
                      <div
                        key={cls.id}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100/70 dark:bg-slate-800/50 text-[11px]"
                      >
                        <div className="font-semibold truncate">{cls.subject}</div>
                        <div className="text-[10px] text-slate-500">
                          {cls.day} {cls.period} • {cls.branch} {cls.semester} • {cls.lecturerName}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Open Campus Crew Complaints matching this zone */}
              {linkedData.openComplaints.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-semibold text-amber-500 flex items-center gap-1">
                    <MessageSquareWarning className="h-3.5 w-3.5" /> Open Campus Complaints ({linkedData.openComplaints.length})
                  </div>
                  {linkedData.openComplaints.map((cmp) => (
                    <div
                      key={cmp.id}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px]"
                    >
                      <div className="font-semibold">{cmp.subject}</div>
                      <div className="text-[10px] text-slate-400">{cmp.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Auditorium Seating Configurator (Live-synced to SEM-204 in 3D) */}
          {!embeddedMode && (
            <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-amber-500" /> Auditorium Seating (SEM-204)
                </h3>
                <span className="font-mono font-bold text-sm text-amber-500">
                  {auditoriumCapacity} Seats
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={1200}
                step={50}
                value={auditoriumCapacity}
                onChange={(e) => setAuditoriumCapacity(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>200 (Seminar)</span>
                <span>650 (Standard)</span>
                <span>1200 (Convocation)</span>
              </div>
            </div>
          )}

          {/* Campus Crew Recovery Plan (Powered by existing simulationEngine) */}
          {!embeddedMode && (
            <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display font-bold text-sm flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-brand-500" /> Recovery Recommendations
                </h4>
                <button
                  onClick={handleFetchRecoveryPlan}
                  disabled={loadingAi}
                  className="btn-primary text-[11px] py-1.5 px-2.5"
                >
                  <Sparkles className="h-3.5 w-3.5" /> {loadingAi ? 'Analyzing...' : 'AI Plan'}
                </button>
              </div>
              <div className="space-y-2 max-h-52 overflow-y-auto">
                {activeRecommendations.map((rec, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-brand-500/15 text-brand-500 font-mono font-bold">
                        {rec.priority} • {rec.target}
                      </span>
                      <span className="text-slate-500">Est. {rec.estimatedRecoveryMins} min</span>
                    </div>
                    <p className="text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                      {rec.action}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
