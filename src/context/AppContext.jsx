import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import {
  loadAllCollections,
  saveRecord,
  deleteRecord,
  resetLocalDemoDatabase,
} from '../services/dataService';
import { runCascadingSimulation } from '../services/simulationEngine';
import { evaluateEmergencyScenario, getEmergencyNode } from '../services/emergencyEngine';
import { INITIAL_SEED } from '../data/seedData';

const AppContext = createContext(null);

const SESSION_KEY = 'campus_crew_session_user';
const THEME_KEY = 'campus_crew_theme';

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'dark');
  const [db, setDb] = useState(() => structuredClone(INITIAL_SEED));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(SESSION_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Digital Twin & Simulation shared state
  const [auditoriumCapacity, setAuditoriumCapacity] = useState(650);
  const [simFaults, setSimFaults] = useState([]);
  const [upsActive, setUpsActive] = useState(true);
  const [facultySimCount, setFacultySimCount] = useState(0);
  const [facultyAbsenceSim, setFacultyAbsenceSim] = useState({
    active: false,
    facultyIds: [],
    recovered: false,
    appliedReassignments: [],
  });
  const [labFailureSim, setLabFailureSim] = useState({
    active: false,
    labId: 'room_lab_cs1',
    failureType: 'Electrical Failure',
    recovered: false,
    appliedReallocations: [],
  });
  const [simTimetableBackups, setSimTimetableBackups] = useState({});
  const [emergencySim, setEmergencySim] = useState({
    active: false,
    scenarioType: 'Fire',
    originId: 'CR-103',
    evacuationStartId: 'CR-103',
    severity: 'High',
    description: '',
    propagationHops: 2,
    manualBlockedIds: [],
    selectedRouteIndex: 0,
  });
  const [emergencyPickMode, setEmergencyPickMode] = useState(false);

  // Apply dark/light theme class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  // Load all collections on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const loaded = await loadAllCollections();
      if (active) {
        setDb(loaded);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Listen to Firebase Auth state if configured
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const matched = db.users.find((u) => u.email.toLowerCase() === fbUser.email?.toLowerCase());
        if (matched) {
          setUser(matched);
          localStorage.setItem(SESSION_KEY, JSON.stringify(matched));
        }
      }
    });
    return () => unsub();
  }, [db.users]);

  const addToast = (message, type = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  const login = async (email, password) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !password) {
      throw new Error('Please enter both email and password.');
    }

    if (isFirebaseConfigured && auth) {
      await signInWithEmailAndPassword(auth, normalized, password);
    }

    const found = db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!found) {
      throw new Error('Invalid email or password. Try one of the UBDT demo accounts below.');
    }
    if (found.active === false) {
      throw new Error('Your account has been deactivated by the Administrator.');
    }
    setUser(found);
    localStorage.setItem(SESSION_KEY, JSON.stringify(found));
    addToast(`Welcome back, ${found.name} (${found.role.toUpperCase()})`);
    return found;
  };

  const register = async ({ name, email, password, role, department, semester, usn }) => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      throw new Error('Name, valid email, and password (min 6 chars) are required.');
    }
    const normalized = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }

    let uid = `usr_${Date.now()}`;
    if (isFirebaseConfigured && auth) {
      const cred = await createUserWithEmailAndPassword(auth, normalized, password);
      uid = cred.user.uid;
    }

    const newUser = {
      id: uid,
      name: name.trim(),
      email: normalized,
      password,
      role: role || 'student',
      department: department || 'CSE',
      departments: role === 'lecturer' ? [department || 'CSE'] : [department || 'CSE'],
      semester: role === 'student' ? semester || 'Sem 5' : undefined,
      usn: role === 'student' ? usn?.trim().toUpperCase() || '4BD23CS099' : undefined,
      active: true,
    };

    const saved = await saveRecord('users', newUser);
    setDb((prev) => ({ ...prev, users: [saved, ...prev.users] }));
    setUser(saved);
    localStorage.setItem(SESSION_KEY, JSON.stringify(saved));
    addToast('Account created and signed in!');
    return saved;
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
    addToast('Signed out cleanly.', 'info');
  };

  const upsertItem = async (collectionName, record) => {
    const saved = await saveRecord(collectionName, record);
    setDb((prev) => {
      const list = prev[collectionName] || [];
      const idx = list.findIndex((x) => x.id === saved.id);
      const updated = idx >= 0 ? list.map((x, i) => (i === idx ? saved : x)) : [saved, ...list];
      return { ...prev, [collectionName]: updated };
    });
    return saved;
  };

  const removeItem = async (collectionName, id) => {
    await deleteRecord(collectionName, id);
    setDb((prev) => ({
      ...prev,
      [collectionName]: (prev[collectionName] || []).filter((x) => x.id !== id),
    }));
  };

  const publishNotification = async ({ title, message, targetRole = 'all', type = 'info' }) => {
    return upsertItem('notifications', {
      title,
      message,
      targetRole,
      type,
      readBy: [],
      createdAt: new Date().toISOString(),
    });
  };

  const markNotificationRead = async (notifId) => {
    if (!user) return;
    const notif = db.notifications.find((n) => n.id === notifId);
    if (!notif) return;
    const readBy = Array.from(new Set([...(notif.readBy || []), user.id]));
    await upsertItem('notifications', { ...notif, readBy });
  };

  const approveRescheduleProposal = async (proposal) => {
    // 1. Update proposal status
    const updatedProposal = await upsertItem('rescheduledClasses', {
      ...proposal,
      approvalStatus: 'Approved & Published',
      approvedBy: user?.name || 'Admin',
      approvedAt: new Date().toISOString(),
    });

    // 2. Update the actual timetable slot
    const targetSlot = db.timetables.find((t) => t.id === proposal.originalSlotId);
    if (targetSlot) {
      await upsertItem('timetables', {
        ...targetSlot,
        day: proposal.newDay,
        period: proposal.newPeriod,
        lecturerId: proposal.newLecturerId,
        lecturerName: proposal.newLecturerName,
        roomId: proposal.newRoomId,
        roomName: proposal.newRoomName,
        status: 'rescheduled',
        rescheduleNote: proposal.reasoning,
      });
    }

    // 3. Update lecturer availability request status
    const req = db.lecturerAvailability.find((r) => r.id === proposal.requestId);
    if (req) {
      await upsertItem('lecturerAvailability', { ...req, status: 'Approved & Rescheduled' });
    }

    // 4. Notify affected students and lecturers
    await publishNotification({
      title: `Timetable Revised: ${proposal.originalSlot?.subject || 'Class'}`,
      message: `${proposal.originalSlot?.branch} ${proposal.originalSlot?.semester} moved to ${proposal.newDay} (${proposal.newPeriod}) in ${proposal.newRoomName} with ${proposal.newLecturerName}.`,
      targetRole: 'all',
      type: 'timetable',
    });

    addToast('Rescheduled class approved, published, and notifications sent!');
    return updatedProposal;
  };

  const rejectRescheduleProposal = async (proposal) => {
    await upsertItem('rescheduledClasses', {
      ...proposal,
      approvalStatus: 'Rejected',
    });
    addToast('Proposal rejected.', 'info');
  };

  // Live simulation state synced across Simulation page AND 3D Digital Twin
  const simulationState = useMemo(() => {
    const effectiveResources = db.campusResources.map((r) =>
      r.id === 'res_auditorium' ? { ...r, capacity: auditoriumCapacity } : r
    );
    return runCascadingSimulation({
      campusResources: effectiveResources,
      timetables: db.timetables,
      users: db.users,
      faultedIds: simFaults,
      upsActive,
      facultyAbsenceSim,
      labFailureSim,
    });
  }, [
    db.campusResources,
    db.timetables,
    db.users,
    simFaults,
    upsActive,
    auditoriumCapacity,
    facultyAbsenceSim,
    labFailureSim,
  ]);

  // Live Emergency Response & Evacuation Simulation state synced with 3D Digital Twin
  const emergencyState = useMemo(() => {
    if (!emergencySim.active) return null;
    return evaluateEmergencyScenario({
      scenarioType: emergencySim.scenarioType,
      originId: emergencySim.originId,
      severity: emergencySim.severity,
      description: emergencySim.description,
      propagationHops: emergencySim.propagationHops,
      manualBlockedIds: emergencySim.manualBlockedIds,
      evacuationStartId: emergencySim.evacuationStartId,
    });
  }, [emergencySim]);

  const triggerEmergency = (config = {}) => {
    const nextOrigin = config.originId || emergencySim.originId || 'CR-103';
    const nextType = 'Fire';
    const nextSeverity = config.severity || emergencySim.severity || 'High';
    setEmergencySim((prev) => ({
      ...prev,
      ...config,
      active: true,
      scenarioType: nextType,
      originId: nextOrigin,
      evacuationStartId: config.evacuationStartId || nextOrigin,
      severity: nextSeverity,
      selectedRouteIndex: 0,
    }));
    setEmergencyPickMode(false);
    const node = getEmergencyNode(nextOrigin);
    addToast(
      `${nextType} Emergency simulation active at ${node?.shortLabel || nextOrigin} (${nextSeverity}).`,
      'info'
    );
  };

  const updateEmergencyConfig = (patch) => {
    setEmergencySim((prev) => ({
      ...prev,
      ...patch,
      selectedRouteIndex:
        typeof patch.selectedRouteIndex === 'number' ? patch.selectedRouteIndex : 0,
    }));
  };

  const toggleBlockedPathNode = (nodeId) => {
    if (!nodeId) return;
    setEmergencySim((prev) => {
      const exists = prev.manualBlockedIds.includes(nodeId);
      const nextBlocked = exists
        ? prev.manualBlockedIds.filter((id) => id !== nodeId)
        : [...prev.manualBlockedIds, nodeId];
      return {
        ...prev,
        active: true,
        manualBlockedIds: nextBlocked,
        selectedRouteIndex: 0,
      };
    });
  };

  const clearEmergency = () => {
    setEmergencyPickMode(false);
    setEmergencySim((prev) => ({
      ...prev,
      active: false,
      manualBlockedIds: [],
      selectedRouteIndex: 0,
    }));
    addToast('Emergency simulation cleared. 3D Digital Twin returned to normal status.', 'info');
  };

  const broadcastEmergencyAlert = async () => {
    if (!emergencyState) return;
    const primary = emergencyState.primaryRoute;
    const routeSummary = primary
      ? `Primary evacuation route: ${primary.nodeIds.join(' -> ')} (${primary.totalMeters}m, ~${primary.estimatedSeconds}s) to ${primary.assemblyPoint.label}.`
      : 'WARNING: All exit routes are currently blocked — hold in place and clear blocked corridors.';
    await publishNotification({
      title: `SIMULATED ${emergencyState.scenarioType.toUpperCase()} DRILL: ${emergencyState.originNode.shortLabel}`,
      message: `${emergencyState.description} ${routeSummary} [Simulation Drill Only]`,
      targetRole: 'all',
      type: 'emergency',
    });
    addToast('Simulated emergency evacuation drill notice broadcast to all Campus Crew users!');
  };

  const triggerFacultyAbsence = (facultyIds) => {
    const selected = Array.from(new Set(facultyIds)).slice(0, 2);
    if (selected.length === 0) {
      addToast('Select at least one faculty member to simulate absence.', 'info');
      return;
    }
    setFacultySimCount(selected.length);
    setFacultyAbsenceSim({
      active: true,
      facultyIds: selected,
      recovered: false,
      appliedReassignments: [],
    });
    const names = db.users
      .filter((u) => selected.includes(u.id))
      .map((u) => u.name)
      .join(' & ');
    addToast(`Faculty Absence triggered for ${names}.`, 'info');
  };

  const executeFacultyRecovery = async () => {
    const planned = simulationState.scenarios?.facultyAbsence?.plannedActions || [];
    const backups = { ...simTimetableBackups };

    for (const action of planned) {
      const targetSlot = db.timetables.find((t) => t.id === action.slotId);
      if (!targetSlot) continue;
      if (!backups[targetSlot.id]) {
        backups[targetSlot.id] = structuredClone(targetSlot);
      }
      await upsertItem('timetables', {
        ...targetSlot,
        day: action.newDay,
        period: action.newPeriod,
        lecturerId: action.newLecturerId,
        lecturerName: action.newLecturerName,
        roomId: action.newRoomId,
        roomName: action.newRoomName,
        status: 'rescheduled',
        rescheduleNote: action.reasoning,
      });
    }

    setSimTimetableBackups(backups);
    setFacultyAbsenceSim((prev) => ({
      ...prev,
      recovered: true,
      appliedReassignments: planned,
    }));

    if (planned.length > 0) {
      await publishNotification({
        title: 'Faculty Absence Recovery Applied',
        message: `${planned.length} affected lecture(s) reassigned conflict-free (${planned
          .map((p) => `${p.subject} → ${p.newLecturerName} (${p.newDay} ${p.newPeriod})`)
          .join('; ')}).`,
        targetRole: 'all',
        type: 'timetable',
      });
    }

    addToast(
      planned.length > 0
        ? `Recovered ${planned.length} disrupted lecture(s) and updated timetable!`
        : 'Faculty absence marked recovered with zero remaining timetable conflicts.'
    );
  };

  const triggerLabFailure = (labId, failureType = 'Electrical Failure') => {
    if (!labId) return;
    setSimFaults((prev) => (prev.includes(labId) ? prev : [...prev, labId]));
    setLabFailureSim({
      active: true,
      labId,
      failureType,
      recovered: false,
      appliedReallocations: [],
    });
    const lab = db.campusResources.find((r) => r.id === labId);
    addToast(`${failureType} triggered in ${lab?.name || labId}.`, 'info');
  };

  const executeLabRecovery = async ({ restoreOriginalLab = true } = {}) => {
    const planned = simulationState.scenarios?.labFailure?.plannedActions || [];
    const targetLabId = labFailureSim.labId;
    const targetLab = db.campusResources.find((r) => r.id === targetLabId);
    const backups = { ...simTimetableBackups };

    for (const action of planned) {
      const targetSlot = db.timetables.find((t) => t.id === action.slotId);
      if (!targetSlot) continue;
      if (!backups[targetSlot.id]) {
        backups[targetSlot.id] = structuredClone(targetSlot);
      }
      await upsertItem('timetables', {
        ...targetSlot,
        day: action.newDay,
        period: action.newPeriod,
        roomId: action.newLabId,
        roomName: action.newLabName,
        status: 'rescheduled',
        rescheduleNote: action.reasoning,
      });
    }

    setSimTimetableBackups(backups);

    if (restoreOriginalLab && targetLabId) {
      setSimFaults((prev) => prev.filter((id) => id !== targetLabId));
    }

    setLabFailureSim((prev) => ({
      ...prev,
      recovered: true,
      appliedReallocations: planned,
    }));

    await publishNotification({
      title: `Laboratory Recovery Completed: ${targetLab?.name || targetLabId}`,
      message:
        planned.length > 0
          ? `${planned.length} practical session(s) reallocated (${planned
              .map((p) => `${p.subject} → ${p.newLabName}`)
              .join(', ')}). Original lab repaired & restored.`
          : `${targetLab?.name || targetLabId} (${labFailureSim.failureType}) repaired and restored to operational status.`,
      targetRole: 'all',
      type: 'timetable',
    });

    addToast(
      `Laboratory recovery complete: ${
        planned.length > 0
          ? `${planned.length} practical session(s) reallocated`
          : 'lab repaired'
      } and 3D Digital Twin updated!`
    );
  };

  const restoreAllSimulations = async () => {
    const backupEntries = Object.values(simTimetableBackups);
    for (const origSlot of backupEntries) {
      await upsertItem('timetables', origSlot);
    }
    setSimTimetableBackups({});
    setSimFaults([]);
    setUpsActive(true);
    setFacultySimCount(0);
    setFacultyAbsenceSim({
      active: false,
      facultyIds: [],
      recovered: false,
      appliedReassignments: [],
    });
    setLabFailureSim({
      active: false,
      labId: 'room_lab_cs1',
      failureType: 'Electrical Failure',
      recovered: false,
      appliedReallocations: [],
    });
    setEmergencyPickMode(false);
    setEmergencySim((prev) => ({
      ...prev,
      active: false,
      manualBlockedIds: [],
      selectedRouteIndex: 0,
    }));
    addToast('All simulations reset and campus timetable/3D twin restored.', 'info');
  };

  const resetDemoData = () => {
    const fresh = resetLocalDemoDatabase();
    setDb(fresh);
    setSimTimetableBackups({});
    setSimFaults([]);
    setUpsActive(true);
    setFacultySimCount(0);
    setFacultyAbsenceSim({
      active: false,
      facultyIds: [],
      recovered: false,
      appliedReassignments: [],
    });
    setLabFailureSim({
      active: false,
      labId: 'room_lab_cs1',
      failureType: 'Electrical Failure',
      recovered: false,
      appliedReallocations: [],
    });
    setEmergencyPickMode(false);
    setEmergencySim((prev) => ({
      ...prev,
      active: false,
      manualBlockedIds: [],
      selectedRouteIndex: 0,
    }));
    addToast('Demo database reset to UBDT initial state.', 'info');
  };

  const value = {
    theme,
    toggleTheme,
    db,
    loading,
    user,
    login,
    register,
    logout,
    upsertItem,
    removeItem,
    publishNotification,
    markNotificationRead,
    approveRescheduleProposal,
    rejectRescheduleProposal,
    resetDemoData,
    toasts,
    addToast,
    isFirebaseConfigured,
    auditoriumCapacity,
    setAuditoriumCapacity,
    simFaults,
    setSimFaults,
    upsActive,
    setUpsActive,
    facultySimCount,
    setFacultySimCount,
    facultyAbsenceSim,
    labFailureSim,
    triggerFacultyAbsence,
    executeFacultyRecovery,
    triggerLabFailure,
    executeLabRecovery,
    restoreAllSimulations,
    simulationState,
    emergencySim,
    emergencyState,
    emergencyPickMode,
    setEmergencyPickMode,
    triggerEmergency,
    updateEmergencyConfig,
    toggleBlockedPathNode,
    clearEmergency,
    broadcastEmergencyAlert,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
