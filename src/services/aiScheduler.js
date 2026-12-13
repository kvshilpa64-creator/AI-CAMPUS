import { DAYS, PERIODS } from '../data/seedData';

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api';

/**
 * Finds free periods for a given branch & semester.
 */
export function getStudentFreePeriods(timetables, branch, semester) {
  const occupied = new Set(
    timetables
      .filter((t) => t.branch === branch && t.semester === semester && t.status !== 'cancelled')
      .map((t) => `${t.day}__${t.period}`)
  );

  const free = [];
  for (const day of DAYS) {
    for (const period of PERIODS) {
      if (!occupied.has(`${day}__${period}`)) {
        free.push({ day, period, branch, semester });
      }
    }
  }
  return free;
}

/**
 * Checks whether a lecturer is free at (day, period).
 */
export function isLecturerFree(timetables, lecturerId, day, period) {
  return !timetables.some(
    (t) =>
      t.lecturerId === lecturerId &&
      t.day === day &&
      t.period === period &&
      t.status !== 'cancelled'
  );
}

/**
 * Checks whether a room/lab is free at (day, period).
 */
export function isRoomFree(timetables, roomId, day, period) {
  return !timetables.some(
    (t) => t.roomId === roomId && t.day === day && t.period === period && t.status !== 'cancelled'
  );
}

/**
 * Deterministic conflict-free constraint solver + optional Gemini API enhancement.
 */
export async function generateRescheduleProposals({
  request,
  timetables,
  users,
  campusResources,
}) {
  const lecturers = users.filter((u) => u.role === 'lecturer' && u.active !== false);
  const rooms = campusResources.filter(
    (r) => (r.type === 'classroom' || r.type === 'lab') && r.status !== 'Offline'
  );

  // 1. Identify affected classes across ALL branches taught by the lecturer
  const affectedClasses = timetables.filter(
    (slot) =>
      slot.lecturerId === request.lecturerId &&
      slot.day === request.day &&
      request.periods.includes(slot.period)
  );

  if (affectedClasses.length === 0) {
    return {
      source: 'constraint-solver',
      affectedClasses: [],
      proposals: [],
      message: 'No scheduled classes found for this lecturer in the selected day & periods.',
    };
  }

  // Gather free periods for each affected branch/semester
  const freePeriodsMap = {};
  for (const cls of affectedClasses) {
    const key = `${cls.branch}__${cls.semester}`;
    if (!freePeriodsMap[key]) {
      freePeriodsMap[key] = getStudentFreePeriods(timetables, cls.branch, cls.semester);
    }
  }

  // 2. Try secure Gemini backend first
  let aiSuggestions = null;
  let source = 'constraint-solver';

  try {
    const resp = await fetch(`${AI_API_URL}/ai/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        request,
        affectedClasses,
        availableLecturers: lecturers.map((l) => ({
          id: l.id,
          name: l.name,
          departments: l.departments || [l.department],
          subjects: l.subjects || [],
        })),
        availableRooms: rooms.map((r) => ({ id: r.id, name: r.name, type: r.type, capacity: r.capacity })),
        freePeriods: freePeriodsMap,
      }),
    });

    if (resp.ok) {
      const data = await resp.json();
      if (data?.source === 'gemini-api' && Array.isArray(data.suggestions) && data.suggestions.length) {
        aiSuggestions = data.suggestions;
        source = 'gemini-api';
      }
    }
  } catch {
    // Backend not running or offline; proceed seamlessly with local constraint solver
  }

  // 3. Validate AI suggestions OR run deterministic conflict-free solver
  const virtualTimetable = [...timetables];
  const proposals = [];

  for (const cls of affectedClasses) {
    const aiMatch = aiSuggestions?.find((s) => s.originalSlotId === cls.id);

    // Validate AI suggestion against hard constraints
    if (aiMatch) {
      const lecOk = isLecturerFree(virtualTimetable, aiMatch.newLecturerId, aiMatch.newDay, aiMatch.newPeriod);
      const roomOk = isRoomFree(virtualTimetable, aiMatch.newRoomId, aiMatch.newDay, aiMatch.newPeriod);
      if (lecOk && roomOk) {
        virtualTimetable.push({
          ...cls,
          day: aiMatch.newDay,
          period: aiMatch.newPeriod,
          lecturerId: aiMatch.newLecturerId,
          roomId: aiMatch.newRoomId,
        });
        proposals.push({
          id: `prop_${cls.id}_${Date.now()}`,
          requestId: request.id,
          originalSlot: cls,
          ...aiMatch,
          conflictFree: true,
          approvalStatus: 'Pending Approval',
        });
        continue;
      }
    }

    // Deterministic Strategy A: Find a qualified substitute lecturer free at the SAME slot
    const sameSlotSub = lecturers.find(
      (l) =>
        l.id !== cls.lecturerId &&
        (l.departments || [l.department]).includes(cls.branch) &&
        isLecturerFree(virtualTimetable, l.id, cls.day, cls.period)
    );

    if (sameSlotSub) {
      virtualTimetable.push({
        ...cls,
        lecturerId: sameSlotSub.id,
        lecturerName: sameSlotSub.name,
      });
      proposals.push({
        id: `prop_${cls.id}_${Date.now()}`,
        requestId: request.id,
        originalSlot: cls,
        originalSlotId: cls.id,
        strategy: 'substitute_lecturer',
        newDay: cls.day,
        newPeriod: cls.period,
        newLecturerId: sameSlotSub.id,
        newLecturerName: sameSlotSub.name,
        newRoomId: cls.roomId,
        newRoomName: cls.roomName,
        reasoning: `Assigned ${sameSlotSub.name} (cross-department faculty for ${cls.branch}) in the same slot with zero room or student conflict.`,
        conflictFree: true,
        approvalStatus: 'Pending Approval',
      });
      continue;
    }

    // Deterministic Strategy B: Move class to a student free period where original lecturer (on another day) or substitute + room are free
    const studentFree = freePeriodsMap[`${cls.branch}__${cls.semester}`] || [];
    let moved = null;

    for (const slot of studentFree) {
      if (slot.day === request.day) continue; // Lecturer is unavailable on request.day
      const origLecFree = isLecturerFree(virtualTimetable, cls.lecturerId, slot.day, slot.period);
      const freeRoom = rooms.find((r) => isRoomFree(virtualTimetable, r.id, slot.day, slot.period));

      if (origLecFree && freeRoom) {
        moved = {
          day: slot.day,
          period: slot.period,
          lecturerId: cls.lecturerId,
          lecturerName: cls.lecturerName,
          roomId: freeRoom.id,
          roomName: freeRoom.name,
        };
        break;
      }
    }

    if (moved) {
      virtualTimetable.push({
        ...cls,
        day: moved.day,
        period: moved.period,
        roomId: moved.roomId,
        roomName: moved.roomName,
      });
      proposals.push({
        id: `prop_${cls.id}_${Date.now()}`,
        requestId: request.id,
        originalSlot: cls,
        originalSlotId: cls.id,
        strategy: 'reschedule_slot',
        newDay: moved.day,
        newPeriod: moved.period,
        newLecturerId: moved.lecturerId,
        newLecturerName: moved.lecturerName,
        newRoomId: moved.roomId,
        newRoomName: moved.roomName,
        reasoning: `Rescheduled to ${cls.branch} ${cls.semester} free period (${moved.day} ${moved.period}) in ${moved.roomName} with ${moved.lecturerName}.`,
        conflictFree: true,
        approvalStatus: 'Pending Approval',
      });
    }
  }

  return {
    source,
    affectedClasses,
    proposals,
    message:
      proposals.length > 0
        ? `Generated ${proposals.length} conflict-free rescheduling proposal(s).`
        : 'Could not auto-resolve all slots; manual adjustment needed.',
  };
}
