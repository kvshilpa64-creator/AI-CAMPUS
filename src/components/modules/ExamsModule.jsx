import React, { useState } from 'react';
import { FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES, SEMESTERS } from '../../data/seedData';

export default function ExamsModule() {
  const { db, user, upsertItem, removeItem, publishNotification, addToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [query, setQuery] = useState(user?.usn || '');
  const [usn, setUsn] = useState('');
  const [studentName, setStudentName] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('Sem 5');
  const [subject, setSubject] = useState('');
  const [examDate, setExamDate] = useState('');
  const [session, setSession] = useState('09:30 AM - 12:30 PM');
  const [hall, setHall] = useState('Main Block — LH-201');
  const [seatNumber, setSeatNumber] = useState('');

  const handleAddSeat = async (e) => {
    e.preventDefault();
    if (!usn.trim() || !studentName.trim() || !subject.trim() || !seatNumber.trim()) {
      addToast('Please fill USN, student name, subject, and seat number.', 'error');
      return;
    }
    await upsertItem('examSeats', {
      usn: usn.trim().toUpperCase(),
      studentName: studentName.trim(),
      branch,
      semester,
      subject: subject.trim(),
      examDate,
      session,
      hall: hall.trim(),
      seatNumber: seatNumber.trim().toUpperCase(),
    });
    await publishNotification({
      title: `Exam Seat Allotted: ${usn.trim().toUpperCase()}`,
      message: `${subject.trim()} on ${examDate} — Hall ${hall}, Seat ${seatNumber.trim().toUpperCase()}.`,
      targetRole: 'student',
      type: 'exam',
    });
    setUsn('');
    setStudentName('');
    setSubject('');
    setSeatNumber('');
    addToast('Exam seat allotment saved!');
  };

  const filtered = db.examSeats.filter((s) => {
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return (
      s.usn.toLowerCase().includes(q) ||
      s.studentName.toLowerCase().includes(q) ||
      s.subject.toLowerCase().includes(q) ||
      s.hall.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {isAdmin && (
        <form onSubmit={handleAddSeat} className="glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <Plus className="h-4 w-4 text-brand-500" /> Add Exam Seat Allotment
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={usn}
              onChange={(e) => setUsn(e.target.value)}
              placeholder="USN (e.g. 4BD22CS001)"
              className="input-field"
            />
            <input
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Student Name"
              className="input-field"
            />
            <select value={branch} onChange={(e) => setBranch(e.target.value)} className="input-field">
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="input-field"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject & Code"
              className="input-field lg:col-span-2"
            />
            <input
              type="date"
              required
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="input-field"
            />
            <input
              type="text"
              value={session}
              onChange={(e) => setSession(e.target.value)}
              placeholder="Session"
              className="input-field"
            />
            <input
              type="text"
              required
              value={hall}
              onChange={(e) => setHall(e.target.value)}
              placeholder="Exam Hall"
              className="input-field lg:col-span-2"
            />
            <input
              type="text"
              required
              value={seatNumber}
              onChange={(e) => setSeatNumber(e.target.value)}
              placeholder="Seat No (e.g. A-14)"
              className="input-field"
            />
            <button type="submit" className="btn-primary">
              Save Allotment
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by USN (e.g. 4BD22CS001), name, or hall..."
          className="input-field pl-10"
        />
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100/80 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">USN & Student</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Date & Session</th>
                <th className="px-4 py-3">Exam Hall</th>
                <th className="px-4 py-3">Seat No</th>
                {isAdmin && <th className="px-4 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                  <td className="px-4 py-3">
                    <div className="font-mono font-bold text-brand-500">{s.usn}</div>
                    <div className="text-xs text-slate-500">
                      {s.studentName} ({s.branch} {s.semester})
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">{s.subject}</td>
                  <td className="px-4 py-3 text-xs">
                    <div>{s.examDate}</div>
                    <div className="text-slate-500">{s.session}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">{s.hall}</td>
                  <td className="px-4 py-3">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-mono font-bold text-xs">
                      {s.seatNumber}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => removeItem('examSeats', s.id)}
                        className="text-rose-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                    <FileSpreadsheet className="h-6 w-6 mx-auto mb-2 opacity-50" />
                    No exam seat allotment matched your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
