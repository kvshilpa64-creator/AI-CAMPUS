import React, { useState } from 'react';
import {
  Upload,
  CheckCircle2,
  Clock,
  FileText,
  Plus,
  Trash2,
  Sparkles,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES, DAYS, PERIODS, SEMESTERS } from '../../data/seedData';
import { uploadCampusFile } from '../../services/blobStore';

export default function TimetableModule({ mode = 'standard' }) {
  const { db, user, upsertItem, removeItem, replaceCollection, publishNotification, addToast } = useApp();
  const isAdmin = user?.role === 'admin';
  const isLecturer = user?.role === 'lecturer';

  const [selectedBranch, setSelectedBranch] = useState(
    user?.role === 'student' ? user.department || 'CSE' : 'ALL'
  );
  const [selectedSemester, setSelectedSemester] = useState(
    user?.role === 'student' ? user.semester || 'Sem 5' : 'ALL'
  );

  // Version Upload Form (Admin)
  const [verLabel, setVerLabel] = useState('');
  const [verBranch, setVerBranch] = useState('ALL');
  const [verEffective, setVerEffective] = useState('');
  const [verFile, setVerFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Add Slot Form (Admin)
  const [slotBranch, setSlotBranch] = useState('CSE');
  const [slotSem, setSlotSem] = useState('Sem 5');
  const [slotDay, setSlotDay] = useState('Monday');
  const [slotPeriod, setSlotPeriod] = useState(PERIODS[0]);
  const [slotSubject, setSlotSubject] = useState('');
  const [slotLecturerId, setSlotLecturerId] = useState('usr_lec_1');
  const [slotRoomId, setSlotRoomId] = useState('room_lh201');

  const lecturers = db.users.filter((u) => u.role === 'lecturer');
  const rooms = db.campusResources.filter((r) => r.type === 'classroom' || r.type === 'lab');

  const handleUploadVersion = async (e) => {
    e.preventDefault();
    if (!verLabel.trim() || !verFile) {
      addToast('Version label and timetable image/PDF file are required.', 'error');
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadCampusFile(verFile, 'timetables');
      // Deactivate previous versions
      const updatedVersions = db.timetableVersions.map((v) => ({ ...v, isActive: false }));
      const newVer = {
        id: `ttv_${Date.now()}`,
        version: verLabel.trim(),
        branch: verBranch,
        effectiveFrom: verEffective || new Date().toISOString().slice(0, 10),
        fileName: uploaded.name,
        fileUrl: uploaded.url,
        fileType: uploaded.type,
        isActive: true,
        uploadedBy: user?.name || 'Admin',
        uploadedAt: new Date().toISOString(),
      };
      await upsertItem('timetableVersions', newVer);
      for (const old of updatedVersions) {
        await upsertItem('timetableVersions', old);
      }
      await publishNotification({
        title: `New Timetable Version Published: ${newVer.version}`,
        message: `Updated timetable (${newVer.fileName}) is now active for ${newVer.branch}.`,
        targetRole: 'all',
        type: 'timetable',
      });
      setVerLabel('');
      setVerFile(null);
      addToast('New timetable version uploaded and activated!');
    } catch {
      addToast('Failed to upload timetable file.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const activateVersion = async (versionId) => {
    for (const v of db.timetableVersions) {
      await upsertItem('timetableVersions', { ...v, isActive: v.id === versionId });
    }
    addToast('Active timetable version switched.');
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    if (!slotSubject.trim()) {
      addToast('Subject name is required.', 'error');
      return;
    }
    const lec = lecturers.find((l) => l.id === slotLecturerId);
    const room = rooms.find((r) => r.id === slotRoomId);
    await upsertItem('timetables', {
      branch: slotBranch,
      semester: slotSem,
      day: slotDay,
      period: slotPeriod,
      subject: slotSubject.trim(),
      lecturerId: lec?.id || slotLecturerId,
      lecturerName: lec?.name || 'Faculty',
      roomId: room?.id || slotRoomId,
      roomName: room?.name || 'Classroom',
      status: 'scheduled',
    });
    setSlotSubject('');
    addToast('Timetable slot added.');
  };

  // Filter slots:
  // If Lecturer in 'my-timetable' mode, show ALL slots taught by this lecturer across ALL branches
  const visibleSlots = db.timetables.filter((slot) => {
    if (isLecturer && mode === 'lecturer-personal') {
      return slot.lecturerId === user.id;
    }
    const branchOk = selectedBranch === 'ALL' || slot.branch === selectedBranch;
    const semOk = selectedSemester === 'ALL' || slot.semester === selectedSemester;
    return branchOk && semOk;
  });

  const activeVersion = db.timetableVersions.find((v) => v.isActive) || db.timetableVersions[0];

  return (
    <div className="space-y-6">
      {/* Active Version Banner */}
      {activeVersion && (
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-brand-500">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-bold text-sm sm:text-base">
                  Active Timetable: {activeVersion.version}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-semibold">
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                File: {activeVersion.fileName} • Effective from {activeVersion.effectiveFrom}
              </p>
            </div>
          </div>

          {activeVersion.fileUrl && (
            <a
              href={activeVersion.fileUrl}
              download={activeVersion.fileName}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              <Download className="h-4 w-4" /> View / Download File
            </a>
          )}
        </div>
      )}

      {/* Admin: Upload Timetable Version & Add Slot */}
      {isAdmin && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={handleUploadVersion} className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-display font-bold text-base">Upload & Replace Timetable Version</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={verLabel}
                onChange={(e) => setVerLabel(e.target.value)}
                placeholder="Version (e.g. v2.2 Revised)"
                className="input-field"
              />
              <select
                value={verBranch}
                onChange={(e) => setVerBranch(e.target.value)}
                className="input-field"
              >
                <option value="ALL">All Branches</option>
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={verEffective}
                onChange={(e) => setVerEffective(e.target.value)}
                className="input-field"
              />
              <label className="btn-secondary cursor-pointer justify-center">
                <Upload className="h-4 w-4" />
                {verFile ? verFile.name.slice(0, 18) : 'Select PDF / Image'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setVerFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>
            <button type="submit" disabled={uploading} className="btn-primary w-full">
              {uploading ? 'Uploading...' : 'Publish New Active Version'}
            </button>

            <div className="pt-2 space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase">Version History</p>
              {db.timetableVersions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 text-xs"
                >
                  <div>
                    <span className="font-semibold">{v.version}</span>{' '}
                    <span className="text-slate-500">({v.fileName})</span>
                  </div>
                  {v.isActive ? (
                    <span className="text-emerald-500 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => activateVersion(v.id)}
                      className="text-brand-500 font-semibold hover:underline"
                    >
                      Set Active
                    </button>
                  )}
                </div>
              ))}
            </div>
          </form>

          <form onSubmit={handleAddSlot} className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-display font-bold text-base">Add Structured Timetable Slot</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={slotBranch}
                onChange={(e) => setSlotBranch(e.target.value)}
                className="input-field"
              >
                {BRANCHES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={slotSem}
                onChange={(e) => setSlotSem(e.target.value)}
                className="input-field"
              >
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value)}
                className="input-field"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={slotPeriod}
                onChange={(e) => setSlotPeriod(e.target.value)}
                className="input-field"
              >
                {PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                placeholder="Subject & Code (e.g. Cloud Computing 21CS61)"
                className="input-field sm:col-span-2"
              />
              <select
                value={slotLecturerId}
                onChange={(e) => setSlotLecturerId(e.target.value)}
                className="input-field"
              >
                {lecturers.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({(l.departments || [l.department]).join('/')})
                  </option>
                ))}
              </select>
              <select
                value={slotRoomId}
                onChange={(e) => setSlotRoomId(e.target.value)}
                className="input-field"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" /> Add Class Slot
            </button>
          </form>
        </div>
      )}

      {/* Filters */}
      {!(isLecturer && mode === 'lecturer-personal') && (
        <div className="flex flex-wrap gap-3 items-center">
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="input-field w-40"
          >
            <option value="ALL">All Branches</option>
            {BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="input-field w-40"
          >
            <option value="ALL">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Timetable Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between">
          <h3 className="font-display font-bold text-base">
            {isLecturer && mode === 'lecturer-personal'
              ? `Multi-Department Schedule for ${user.name}`
              : 'Live Class Schedule'}
          </h3>
          <span className="text-xs text-slate-500">{visibleSlots.length} session(s)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100/80 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Day & Period</th>
                <th className="px-4 py-3">Branch / Sem</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Lecturer</th>
                <th className="px-4 py-3">Room / Lab</th>
                <th className="px-4 py-3">Status</th>
                {isAdmin && <th className="px-4 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
              {visibleSlots.map((slot) => (
                <tr
                  key={slot.id}
                  className={
                    slot.status === 'rescheduled'
                      ? 'bg-amber-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                  }
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-semibold">{slot.day}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {slot.period}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-500 text-xs font-semibold">
                      {slot.branch} • {slot.semester}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {slot.subject}
                    {slot.rescheduleNote && (
                      <p className="text-[11px] text-amber-500 mt-0.5">{slot.rescheduleNote}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">{slot.lecturerName}</td>
                  <td className="px-4 py-3 text-xs">{slot.roomName}</td>
                  <td className="px-4 py-3">
                    {slot.status === 'rescheduled' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-xs font-semibold">
                        <Sparkles className="h-3 w-3" /> Revised
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-xs font-semibold">
                        Scheduled
                      </span>
                    )}
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => removeItem('timetables', slot.id)}
                        className="text-rose-500 hover:text-rose-400 p-1"
                        title="Delete slot"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
