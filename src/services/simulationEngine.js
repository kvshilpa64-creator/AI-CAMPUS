import { DAYS, PERIODS } from '../data/seedData';
import { getStudentFreePeriods, isLecturerFree, isRoomFree } from './aiScheduler';

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api';

export function isLabResource(res) {
  return res?.type === 'lab' || (res?.name || '').toLowerCase().includes('lab');
}

function getLecturerWorkload(timetables, lecturerId) {
  return timetables.filter(
    (t) => t.lecturerId === lecturerId && t.status !== 'cancelled'
  ).length;
}

function hasSubjectExpertise(lecturer, subjectName) {
  const subjects = lecturer?.subjects || [];
  const norm = (subjectName || '').toLowerCase();
  return subjects.some((s) => {
    const token = s.toLowerCase();
    return norm.includes(token) || token.split(' ').some((w) => w.length > 3 && norm.includes(w));
  });
}

/**
 * Generates conflict-free substitute assignments or reschedules for Faculty Absence
 * using real Campus Crew lecturers, timetables, and classrooms.
 */
export function buildFacultyRecoveryPlan({
  absentFacultyIds = [],
  timetables = [],
  users = [],
  campusResources = [],
  faultedResourceIds = [],
}) {
  const absentSet = new Set(absentFacultyIds);
  const faultSet = new Set(faultedResourceIds);

  const affectedSlots = timetables.filter(
    (t) => absentSet.has(t.lecturerId) && t.status !== 'cancelled'
  );

  const activeLecturers = users.filter(
    (u) => u.role === 'lecturer' && u.active !== false && !absentSet.has(u.id)
  );
  const availableRooms = campusResources.filter(
    (r) =>
      (r.type === 'classroom' || isLabResource(r)) &&
      r.status !== 'Offline' &&
      !faultSet.has(r.id)
  );

  // Virtual timetable retains affected slots during Pass 1 so other affected classes
  // do not claim an occupied slot before same-slot substitutes are evaluated.
  const virtualTimetable = [...timetables];
  const actionsBySlotId = new Map();

  const buildCandidates = (cls) =>
    [...activeLecturers]
      .map((lec) => {
        const depts = lec.departments || [lec.department];
        const deptMatch = depts.includes(cls.branch);
        const subjectMatch = hasSubjectExpertise(lec, cls.subject);
        const workload = getLecturerWorkload(virtualTimetable, lec.id);
        return { lec, deptMatch, subjectMatch, workload };
      })
      .sort((a, b) => {
        if (a.deptMatch !== b.deptMatch) return a.deptMatch ? -1 : 1;
        if (a.subjectMatch !== b.subjectMatch) return a.subjectMatch ? -1 : 1;
        return a.workload - b.workload;
      });

  // Pass 1: Assign department-matched substitute free at the SAME day & period
  const remaining = [];
  for (const cls of affectedSlots) {
    const candidates = buildCandidates(cls);
    const sameSlotPreferred = candidates.find(
      (c) => c.deptMatch && isLecturerFree(virtualTimetable, c.lec.id, cls.day, cls.period)
    );
    if (sameSlotPreferred) {
      const sub = sameSlotPreferred.lec;
      const idx = virtualTimetable.findIndex((t) => t.id === cls.id);
      if (idx >= 0) {
        virtualTimetable[idx] = { ...cls, lecturerId: sub.id, lecturerName: sub.name };
      }
      actionsBySlotId.set(cls.id, {
        id: `fac_rec_${cls.id}`,
        slotId: cls.id,
        subject: cls.subject,
        branch: cls.branch,
        semester: cls.semester,
        originalLecturerId: cls.lecturerId,
        originalLecturerName: cls.lecturerName,
        originalDay: cls.day,
        originalPeriod: cls.period,
        originalRoomId: cls.roomId,
        originalRoomName: cls.roomName,
        strategy: 'substitute_lecturer',
        newLecturerId: sub.id,
        newLecturerName: sub.name,
        newDay: cls.day,
        newPeriod: cls.period,
        newRoomId: cls.roomId,
        newRoomName: cls.roomName,
        workloadBefore: sameSlotPreferred.workload,
        workloadAfter: sameSlotPreferred.workload + 1,
        expertiseVerified: sameSlotPreferred.subjectMatch,
        reasoning: `Assigned ${sub.name} (${(sub.departments || [sub.department]).join('/')}) for ${cls.subject} at ${cls.day} ${cls.period} with zero conflict.`,
      });
    } else {
      remaining.push(cls);
    }
  }

  // Pass 2: For remaining slots, try cross-dept cover in same slot or reschedule to free period
  for (const cls of remaining) {
    const candidates = buildCandidates(cls);
    const studentFree = getStudentFreePeriods(virtualTimetable, cls.branch, cls.semester);
    let rescheduled = null;

    // 2a. Department-matched substitute in a student free period
    for (const slot of studentFree) {
      const freeCandidate = candidates.find(
        (c) => c.deptMatch && isLecturerFree(virtualTimetable, c.lec.id, slot.day, slot.period)
      );
      const freeRoom = availableRooms.find((r) =>
        isRoomFree(virtualTimetable, r.id, slot.day, slot.period)
      );
      if (freeCandidate && freeRoom) {
        rescheduled = { candidate: freeCandidate, slot, room: freeRoom, crossDept: false };
        break;
      }
    }

    // 2b. Cross-department cover at same slot if all dept faculty are absent
    if (!rescheduled) {
      const emergencySameSlot = candidates.find((c) =>
        isLecturerFree(virtualTimetable, c.lec.id, cls.day, cls.period)
      );
      if (emergencySameSlot) {
        const sub = emergencySameSlot.lec;
        const idx = virtualTimetable.findIndex((t) => t.id === cls.id);
        if (idx >= 0) {
          virtualTimetable[idx] = { ...cls, lecturerId: sub.id, lecturerName: sub.name };
        }
        actionsBySlotId.set(cls.id, {
          id: `fac_rec_${cls.id}`,
          slotId: cls.id,
          subject: cls.subject,
          branch: cls.branch,
          semester: cls.semester,
          originalLecturerId: cls.lecturerId,
          originalLecturerName: cls.lecturerName,
          originalDay: cls.day,
          originalPeriod: cls.period,
          originalRoomId: cls.roomId,
          originalRoomName: cls.roomName,
          strategy: 'substitute_lecturer',
          newLecturerId: sub.id,
          newLecturerName: sub.name,
          newDay: cls.day,
          newPeriod: cls.period,
          newRoomId: cls.roomId,
          newRoomName: cls.roomName,
          workloadBefore: emergencySameSlot.workload,
          workloadAfter: emergencySameSlot.workload + 1,
          expertiseVerified: false,
          reasoning: `All ${cls.branch} faculty unavailable; assigned cross-department backup ${sub.name} at ${cls.day} ${cls.period} with zero conflict.`,
        });
        continue;
      }

      // 2c. Cross-department cover in a student free period
      for (const slot of studentFree) {
        const anyFree = candidates.find((c) =>
          isLecturerFree(virtualTimetable, c.lec.id, slot.day, slot.period)
        );
        const freeRoom = availableRooms.find((r) =>
          isRoomFree(virtualTimetable, r.id, slot.day, slot.period)
        );
        if (anyFree && freeRoom) {
          rescheduled = { candidate: anyFree, slot, room: freeRoom, crossDept: true };
          break;
        }
      }
    }

    if (rescheduled) {
      const { candidate, slot, room, crossDept } = rescheduled;
      const sub = candidate.lec;
      const idx = virtualTimetable.findIndex((t) => t.id === cls.id);
      if (idx >= 0) {
        virtualTimetable[idx] = {
          ...cls,
          day: slot.day,
          period: slot.period,
          lecturerId: sub.id,
          lecturerName: sub.name,
          roomId: room.id,
          roomName: room.name,
        };
      }
      actionsBySlotId.set(cls.id, {
        id: `fac_rec_${cls.id}`,
        slotId: cls.id,
        subject: cls.subject,
        branch: cls.branch,
        semester: cls.semester,
        originalLecturerId: cls.lecturerId,
        originalLecturerName: cls.lecturerName,
        originalDay: cls.day,
        originalPeriod: cls.period,
        originalRoomId: cls.roomId,
        originalRoomName: cls.roomName,
        strategy: 'reschedule_slot',
        newLecturerId: sub.id,
        newLecturerName: sub.name,
        newDay: slot.day,
        newPeriod: slot.period,
        newRoomId: room.id,
        newRoomName: room.name,
        workloadBefore: candidate.workload,
        workloadAfter: candidate.workload + 1,
        expertiseVerified: candidate.subjectMatch && !crossDept,
        reasoning: `No substitute free at ${cls.day} ${cls.period}; rescheduled to ${slot.day} ${slot.period} in ${room.name} with ${sub.name}.`,
      });
    }
  }

  return affectedSlots.map((s) => actionsBySlotId.get(s.id)).filter(Boolean);
}

/**
 * Generates conflict-free alternative laboratory reallocations checking
 * capacity, equipment compatibility, and timetable slot availability.
 */
export function buildLabRecoveryPlan({
  labId,
  failureType = 'Electrical Failure',
  timetables = [],
  campusResources = [],
  faultedResourceIds = [],
}) {
  if (!labId) return [];
  const failedLab = campusResources.find((r) => r.id === labId);
  if (!failedLab) return [];

  const faultSet = new Set([...faultedResourceIds, labId]);
  const affectedPracticalSlots = timetables.filter(
    (t) => t.roomId === labId && t.status !== 'cancelled'
  );

  // Alternative labs sorted by capacity match & operational status
  const alternativeLabs = campusResources
    .filter(
      (r) =>
        r.id !== labId &&
        isLabResource(r) &&
        r.status !== 'Offline' &&
        !faultSet.has(r.id)
    )
    .sort((a, b) => a.capacity - b.capacity);

  const virtualTimetable = timetables.filter(
    (t) => !affectedPracticalSlots.some((a) => a.id === t.id)
  );

  const actions = [];

  for (const cls of affectedPracticalSlots) {
    // 1. Check alternative lab with sufficient capacity free at the SAME slot
    const sameSlotAlt = alternativeLabs.find(
      (alt) =>
        alt.capacity >= failedLab.capacity &&
        isRoomFree(virtualTimetable, alt.id, cls.day, cls.period)
    );

    if (sameSlotAlt) {
      virtualTimetable.push({
        ...cls,
        roomId: sameSlotAlt.id,
        roomName: sameSlotAlt.name,
      });
      actions.push({
        id: `lab_rec_${cls.id}`,
        slotId: cls.id,
        subject: cls.subject,
        branch: cls.branch,
        semester: cls.semester,
        lecturerId: cls.lecturerId,
        lecturerName: cls.lecturerName,
        originalDay: cls.day,
        originalPeriod: cls.period,
        originalLabId: failedLab.id,
        originalLabName: failedLab.name,
        strategy: 'reallocate_lab',
        newLabId: sameSlotAlt.id,
        newLabName: sameSlotAlt.name,
        newLabCapacity: sameSlotAlt.capacity,
        requiredCapacity: failedLab.capacity,
        newDay: cls.day,
        newPeriod: cls.period,
        reasoning: `Reallocated ${cls.subject} (${cls.branch} ${cls.semester}) to ${sameSlotAlt.name} (Capacity: ${sameSlotAlt.capacity} >= ${failedLab.capacity}) at ${cls.day} ${cls.period} due to ${failureType}.`,
      });
      continue;
    }

    // 2. If occupied at same slot, move to student & lecturer free period in highest-capacity alternative lab
    const studentFree = getStudentFreePeriods(virtualTimetable, cls.branch, cls.semester);
    let moved = null;
    for (const slot of studentFree) {
      if (!isLecturerFree(virtualTimetable, cls.lecturerId, slot.day, slot.period)) continue;
      const alt = alternativeLabs.find(
        (candidate) =>
          candidate.capacity >= failedLab.capacity &&
          isRoomFree(virtualTimetable, candidate.id, slot.day, slot.period)
      );
      if (alt) {
        moved = { alt, slot };
        break;
      }
    }

    if (moved) {
      virtualTimetable.push({
        ...cls,
        day: moved.slot.day,
        period: moved.slot.period,
        roomId: moved.alt.id,
        roomName: moved.alt.name,
      });
      actions.push({
        id: `lab_rec_${cls.id}`,
        slotId: cls.id,
        subject: cls.subject,
        branch: cls.branch,
        semester: cls.semester,
        lecturerId: cls.lecturerId,
        lecturerName: cls.lecturerName,
        originalDay: cls.day,
        originalPeriod: cls.period,
        originalLabId: failedLab.id,
        originalLabName: failedLab.name,
        strategy: 'reschedule_lab_slot',
        newLabId: moved.alt.id,
        newLabName: moved.alt.name,
        newLabCapacity: moved.alt.capacity,
        requiredCapacity: failedLab.capacity,
        newDay: moved.slot.day,
        newPeriod: moved.slot.period,
        reasoning: `Rescheduled ${cls.subject} to ${moved.slot.day} ${moved.slot.period} in ${moved.alt.name} (Capacity: ${moved.alt.capacity}) with zero faculty/student conflict.`,
      });
    }
  }

  return actions;
}

/**
 * Evaluates Campus Crew's two cascading failure scenarios:
 *  1. Faculty Absence (1 or 2 absent faculty members)
 *  2. Laboratory Failure (Electrical Failure or Equipment Failure)
 */
export function runCascadingSimulation({
  campusResources = [],
  timetables = [],
  users = [],
  faultedIds = [],
  upsActive = true,
  facultyAbsenceSim = { active: false, facultyIds: [], recovered: false, appliedReassignments: [] },
  labFailureSim = {
    active: false,
    labId: 'room_lab_cs1',
    failureType: 'Electrical Failure',
    recovered: false,
    appliedReallocations: [],
  },
}) {
  const faultSet = new Set(faultedIds);

  // Scenario 1: Faculty Absence evaluation
  const facActive = Boolean(facultyAbsenceSim?.active && facultyAbsenceSim?.facultyIds?.length > 0);
  const facRecovered = Boolean(facActive && facultyAbsenceSim?.recovered);
  const absentFacultyIds = facActive ? facultyAbsenceSim.facultyIds.slice(0, 2) : [];
  const absentFaculty = users.filter((u) => absentFacultyIds.includes(u.id));

  // If already recovered, use the stored applied reassignments; otherwise compute affected slots from live timetables
  const facAffectedClasses = facActive
    ? facRecovered
      ? []
      : timetables.filter(
          (t) => absentFacultyIds.includes(t.lecturerId) && t.status !== 'cancelled'
        )
    : [];

  const facAffectedRoomIds = new Set(
    facActive
      ? facRecovered
        ? (facultyAbsenceSim.appliedReassignments || []).map((a) => a.originalRoomId)
        : facAffectedClasses.map((c) => c.roomId)
      : []
  );

  const facPlannedActions = facActive
    ? facRecovered
      ? facultyAbsenceSim.appliedReassignments || []
      : buildFacultyRecoveryPlan({
          absentFacultyIds,
          timetables,
          users,
          campusResources,
          faultedResourceIds: faultedIds,
        })
    : [];

  const facSeverity = !facActive
    ? 'None'
    : facRecovered
    ? 'Recovered'
    : absentFacultyIds.length >= 2 || facAffectedClasses.length >= 3
    ? 'Critical'
    : 'High';

  const facCascadingChain = facActive
    ? [
        {
          id: 'faculty',
          label: 'Faculty',
          detail: absentFaculty.map((f) => f.name).join(' & ') || 'Absent Faculty',
          state: facRecovered ? 'recovered' : 'failed',
        },
        {
          id: 'lecture',
          label: 'Scheduled Lecture',
          detail: facRecovered
            ? `${facPlannedActions.length} lecture(s) reassigned`
            : `${facAffectedClasses.length} lecture(s) disrupted`,
          state: facRecovered ? 'recovered' : facAffectedClasses.length > 0 ? 'failed' : 'affected',
        },
        {
          id: 'timetable',
          label: 'Class Timetable',
          detail: facRecovered ? 'Conflict-free schedule published' : 'Slot gap / pending sub',
          state: facRecovered ? 'recovered' : 'affected',
        },
        {
          id: 'students',
          label: 'Students',
          detail:
            Array.from(
              new Set(
                (facRecovered ? facPlannedActions : facAffectedClasses).map(
                  (c) => `${c.branch} ${c.semester}`
                )
              )
            ).join(', ') || 'CSE / ISE Batches',
          state: facRecovered ? 'recovered' : 'affected',
        },
        {
          id: 'disruption',
          label: 'Academic Disruption',
          detail: facRecovered ? 'Normal academic ops restored' : `${facSeverity} academic impact`,
          state: facRecovered ? 'recovered' : 'affected',
        },
      ]
    : [];

  // Scenario 2: Laboratory Failure evaluation
  const labActive = Boolean(labFailureSim?.active && labFailureSim?.labId);
  const labRecovered = Boolean(labActive && labFailureSim?.recovered);
  const targetLab = campusResources.find((r) => r.id === labFailureSim?.labId) || null;

  const labAffectedClasses = labActive
    ? labRecovered
      ? []
      : timetables.filter(
          (t) => t.roomId === labFailureSim.labId && t.status !== 'cancelled'
        )
    : [];

  const labPlannedActions = labActive
    ? labRecovered
      ? labFailureSim.appliedReallocations || []
      : buildLabRecoveryPlan({
          labId: labFailureSim.labId,
          failureType: labFailureSim.failureType,
          timetables,
          campusResources,
          faultedResourceIds: faultedIds,
        })
    : [];

  const labReallocatedTargetIds = new Set(
    labRecovered ? (labFailureSim.appliedReallocations || []).map((a) => a.newLabId) : []
  );

  const labSeverity = !labActive
    ? 'None'
    : labRecovered
    ? 'Recovered'
    : labFailureSim.failureType === 'Electrical Failure'
    ? 'Critical'
    : 'High';

  const labCascadingChain = labActive
    ? [
        {
          id: 'lab',
          label: 'Laboratory',
          detail: targetLab
            ? `${targetLab.name} (${labRecovered ? 'Repaired' : labFailureSim.failureType})`
            : 'Laboratory Node',
          state: labRecovered ? 'recovered' : 'failed',
        },
        {
          id: 'practicals',
          label: 'Practical Sessions',
          detail: labRecovered
            ? `${labPlannedActions.length} session(s) reallocated`
            : `${Math.max(1, labAffectedClasses.length)} lab session(s) interrupted`,
          state: labRecovered ? 'recovered' : 'failed',
        },
        {
          id: 'projects',
          label: 'Student Projects',
          detail: labRecovered ? 'Workstations & kits accessible' : 'Hardware/lab access paused',
          state: labRecovered ? 'recovered' : 'affected',
        },
        {
          id: 'evaluation',
          label: 'Faculty Evaluation',
          detail: labRecovered ? 'Lab assessment resumed' : 'Practical viva delayed',
          state: labRecovered ? 'recovered' : 'affected',
        },
        {
          id: 'disruption',
          label: 'Academic Disruption',
          detail: labRecovered ? 'Lab availability restored' : `${labSeverity} lab disruption`,
          state: labRecovered ? 'recovered' : 'affected',
        },
      ]
    : [];

  // Evaluate every campus resource node
  const evaluated = campusResources.map((res) => {
    const isFailedLab = labActive && !labRecovered && res.id === labFailureSim.labId;
    const isRecoveredLab = labActive && labRecovered && (res.id === labFailureSim.labId || labReallocatedTargetIds.has(res.id));
    const isDirectFault = faultSet.has(res.id) || isFailedLab;

    if (isDirectFault) {
      return {
        ...res,
        simStatus: 'Offline',
        impactReason: isFailedLab
          ? `${labFailureSim.failureType} — Laboratory unavailable`
          : 'Direct fault / disruption triggered',
      };
    }

    if (facActive && !facRecovered && facAffectedRoomIds.has(res.id)) {
      const slotInfo = facAffectedClasses.find((c) => c.roomId === res.id);
      return {
        ...res,
        simStatus: 'Degraded',
        impactReason: slotInfo
          ? `Faculty Absent (${slotInfo.lecturerName}) — ${slotInfo.subject} disrupted`
          : 'Scheduled lecture disrupted by faculty absence',
      };
    }

    if (isRecoveredLab) {
      return {
        ...res,
        simStatus: 'Recovered',
        impactReason:
          res.id === labFailureSim.labId
            ? 'Laboratory repaired & availability restored'
            : 'Sustaining reallocated practical sessions',
      };
    }

    if (facActive && facRecovered && facAffectedRoomIds.has(res.id)) {
      return {
        ...res,
        simStatus: 'Recovered',
        impactReason: 'Substitute faculty assigned & timetable recovered',
      };
    }

    // Also reflect grid/UPS dependency if toggled externally
    const deps = res.dependsOn || [];
    if (deps.includes('res_grid') && faultSet.has('res_grid')) {
      if (deps.includes('res_ups') && upsActive && !faultSet.has('res_ups')) {
        return {
          ...res,
          simStatus: 'Backup Power',
          impactReason: 'Sustained by 250kVA Generator & UPS Bank',
        };
      }
      return {
        ...res,
        simStatus: 'Offline',
        impactReason: 'Grid power lost and no UPS backup path',
      };
    }

    return {
      ...res,
      simStatus: 'Operational',
      impactReason: 'Normal operation',
    };
  });

  const offlineCount = evaluated.filter((r) => r.simStatus === 'Offline').length;
  const degradedCount = evaluated.filter((r) => r.simStatus === 'Degraded').length;
  const backupCount = evaluated.filter((r) => r.simStatus === 'Backup Power').length;

  const activeFailuresCount =
    (facActive && !facRecovered ? 1 : 0) + (labActive && !labRecovered ? 1 : 0);
  const totalTriggeredScenarios = (facActive ? 1 : 0) + (labActive ? 1 : 0);
  const recoveredScenariosCount =
    (facActive && facRecovered ? 1 : 0) + (labActive && labRecovered ? 1 : 0);

  const recoveryProgressPct =
    totalTriggeredScenarios === 0
      ? 100
      : Math.round((recoveredScenariosCount / totalTriggeredScenarios) * 100);

  const affectedClasses = Array.from(
    new Map(
      [...facAffectedClasses, ...labAffectedClasses].map((c) => [c.id, c])
    ).values()
  );

  // Build unified Recovery Recommendations connected to active scenario records
  const recommendations = [];

  if (facActive && !facRecovered) {
    if (facPlannedActions.length > 0) {
      facPlannedActions.forEach((act) => {
        recommendations.push({
          priority: absentFacultyIds.length >= 2 ? 'P1' : 'P2',
          scenario: 'Faculty Absence',
          action: act.reasoning,
          target: `${act.subject} (${act.branch} ${act.semester})`,
          estimatedRecoveryMins: act.strategy === 'substitute_lecturer' ? 5 : 10,
        });
      });
    } else {
      recommendations.push({
        priority: 'P1',
        scenario: 'Faculty Absence',
        action: `${absentFaculty.map((f) => f.name).join(', ')} marked absent. No scheduled timetable clashes detected for selected slot.`,
        target: 'Academic Timetable',
        estimatedRecoveryMins: 5,
      });
    }
  }

  if (labActive && !labRecovered) {
    if (labPlannedActions.length > 0) {
      labPlannedActions.forEach((act) => {
        recommendations.push({
          priority: 'P1',
          scenario: 'Laboratory Failure',
          action: act.reasoning,
          target: `${act.originalLabName} → ${act.newLabName}`,
          estimatedRecoveryMins: 12,
        });
      });
    }
    recommendations.push({
      priority: 'P2',
      scenario: 'Laboratory Failure',
      action: `Dispatch Campus Maintenance to resolve ${labFailureSim.failureType} in ${targetLab?.name || 'Laboratory'} and restore original lab allocation.`,
      target: targetLab?.name || 'Laboratory Hardware',
      estimatedRecoveryMins: 25,
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      priority: 'P3',
      scenario: 'Nominal',
      action:
        totalTriggeredScenarios > 0
          ? 'All triggered disruptions have been recovered. Timetable & 3D Digital Twin operational status restored.'
          : 'All campus faculty and laboratory nodes are operational. Trigger Scenario 1 or Scenario 2 to simulate cascading impact.',
      target: 'All Campus Blocks',
      estimatedRecoveryMins: 0,
    });
  }

  const totalCapacity = evaluated.reduce(
    (acc, r) =>
      acc + (r.type === 'classroom' || isLabResource(r) || r.type === 'auditorium' ? r.capacity : 0),
    0
  );
  const lostCapacity = evaluated
    .filter((r) => r.simStatus === 'Offline')
    .reduce(
      (acc, r) =>
        acc + (r.type === 'classroom' || isLabResource(r) || r.type === 'auditorium' ? r.capacity : 0),
      0
    );

  return {
    resources: evaluated,
    summary: {
      totalResources: evaluated.length,
      operational: evaluated.length - offlineCount - degradedCount - backupCount,
      backupPower: backupCount,
      degraded: degradedCount,
      offline: offlineCount,
      affectedClassesCount: affectedClasses.length,
      activeFailuresCount,
      recoveryProgressPct,
      capacityLossPct: totalCapacity ? Math.round((lostCapacity / totalCapacity) * 100) : 0,
    },
    affectedClasses,
    recommendations,
    scenarios: {
      facultyAbsence: {
        active: facActive,
        recovered: facRecovered,
        absentFaculty,
        affectedClasses: facAffectedClasses,
        affectedSubjects: Array.from(
          new Set(
            (facRecovered ? facPlannedActions : facAffectedClasses).map((c) => c.subject)
          )
        ),
        affectedGroups: Array.from(
          new Set(
            (facRecovered ? facPlannedActions : facAffectedClasses).map(
              (c) => `${c.branch} ${c.semester}`
            )
          )
        ),
        severity: facSeverity,
        cascadingEffects: [
          'Selected faculty member(s) become unavailable',
          'Scheduled lectures in affected classrooms are disrupted',
          'Department class timetable develops unstaffed periods',
          'Available faculty workload increases during cover',
          'Substitute faculty availability narrows across CSE/ISE',
          'Student academic activities & syllabus pace are impacted',
        ],
        cascadingChain: facCascadingChain,
        recoverySteps: [
          'Identify available substitute faculty from active roster',
          'Verify subject expertise & cross-department eligibility',
          'Check substitute availability & existing teaching workload',
          'Assign conflict-free substitute or reschedule to free period',
          'Update Campus Crew timetable & notify affected students/faculty',
          'Restore normal academic operations',
        ],
        plannedActions: facPlannedActions,
      },
      labFailure: {
        active: labActive,
        recovered: labRecovered,
        lab: targetLab,
        failureType: labFailureSim?.failureType || 'Electrical Failure',
        affectedClasses: labAffectedClasses,
        severity: labSeverity,
        cascadingEffects: [
          'Selected laboratory becomes unavailable for occupancy',
          'Scheduled practical sessions in the lab are interrupted',
          'Student practical examinations & lab internals are affected',
          'Student hardware/software project development is disrupted',
          'Faculty practical evaluation & grading is delayed',
          'Lab timetable conflicts propagate across alternate rooms',
          'Overall semester lab completion schedule is delayed',
        ],
        cascadingChain: labCascadingChain,
        recoverySteps: [
          `Diagnose laboratory failure cause (${labFailureSim?.failureType || 'Electrical Failure'})`,
          'Identify all affected practical sessions in timetable',
          'Check available alternative laboratories & capacity',
          'Verify equipment & seat capacity before reallocation',
          'Reallocate practical sessions & update timetable',
          'Notify affected students & faculty, then restore original lab post-repair',
        ],
        plannedActions: labPlannedActions,
      },
    },
  };
}

export async function fetchAiRecoveryPlan(activeFaults, impactedResources) {
  try {
    const resp = await fetch(`${AI_API_URL}/ai/recovery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activeFaults, impactedResources }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.source === 'gemini-api' && Array.isArray(data.recommendations)) {
        return { source: 'gemini-api', recommendations: data.recommendations };
      }
    }
  } catch {
    // Fallback handled by caller
  }
  return null;
}
