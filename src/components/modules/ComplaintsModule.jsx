import React, { useState } from 'react';
import { MessageSquareWarning, Send, CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ComplaintsModule() {
  const { db, user, upsertItem, publishNotification, addToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [category, setCategory] = useState('Infrastructure');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [remarkDrafts, setRemarkDrafts] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      addToast('Subject and description are required.', 'error');
      return;
    }
    await upsertItem('complaints', {
      studentId: user.id,
      studentName: user.name,
      usn: user.usn || 'STUDENT',
      category,
      subject: subject.trim(),
      description: description.trim(),
      status: 'Open',
      adminRemark: '',
      createdAt: new Date().toISOString(),
    });
    await publishNotification({
      title: `New Student Complaint: ${category}`,
      message: `${user.name} (${user.usn || ''}) reported: ${subject.trim()}`,
      targetRole: 'admin',
      type: 'complaint',
    });
    setSubject('');
    setDescription('');
    addToast('Complaint submitted to Campus Administration!');
  };

  const handleAdminUpdate = async (cmp, newStatus) => {
    const remark = remarkDrafts[cmp.id] ?? cmp.adminRemark;
    await upsertItem('complaints', {
      ...cmp,
      status: newStatus,
      adminRemark: remark,
    });
    await publishNotification({
      title: `Complaint ${newStatus}: ${cmp.subject}`,
      message: remark || `Your complaint status has been updated to ${newStatus}.`,
      targetRole: 'student',
      type: 'complaint',
    });
    addToast(`Complaint marked as ${newStatus}`);
  };

  const visibleComplaints = isAdmin
    ? db.complaints
    : db.complaints.filter((c) => c.studentId === user?.id);

  return (
    <div className="space-y-6">
      {!isAdmin && (
        <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <MessageSquareWarning className="h-4 w-4 text-brand-500" /> Submit Campus Complaint /
            Grievance
          </h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            >
              <option value="Infrastructure">Infrastructure & Classroom</option>
              <option value="Laboratory">Laboratory Equipment</option>
              <option value="Hostel & Canteen">Hostel & Canteen</option>
              <option value="Academic">Academic / Timetable</option>
              <option value="IT & Wi-Fi">IT & Campus Wi-Fi</option>
            </select>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief subject (e.g. Lab 2 PC #14 not booting)"
              className="input-field sm:col-span-2"
            />
          </div>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue and location..."
            className="input-field"
          />
          <button type="submit" className="btn-primary">
            <Send className="h-4 w-4" /> Submit Complaint
          </button>
        </form>
      )}

      <div className="space-y-4">
        {visibleComplaints.map((cmp) => (
          <div key={cmp.id} className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-xs font-semibold">
                    {cmp.category}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {cmp.studentName} ({cmp.usn})
                  </span>
                </div>
                <h4 className="font-display font-bold text-base mt-1.5">{cmp.subject}</h4>
              </div>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  cmp.status === 'Resolved'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : cmp.status === 'In Progress'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {cmp.status === 'Resolved' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
                {cmp.status}
              </span>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300">{cmp.description}</p>

            {cmp.adminRemark && !isAdmin && (
              <div className="p-3 rounded-xl bg-brand-500/10 border border-brand-500/20 text-xs">
                <span className="font-semibold text-brand-500">Admin Remark: </span>
                {cmp.adminRemark}
              </div>
            )}

            {isAdmin && (
              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={remarkDrafts[cmp.id] ?? cmp.adminRemark ?? ''}
                  onChange={(e) =>
                    setRemarkDrafts((p) => ({ ...p, [cmp.id]: e.target.value }))
                  }
                  placeholder="Add resolution remark..."
                  className="input-field flex-1 min-w-[220px]"
                />
                <button
                  onClick={() => handleAdminUpdate(cmp, 'In Progress')}
                  className="btn-secondary text-xs"
                >
                  Mark In Progress
                </button>
                <button
                  onClick={() => handleAdminUpdate(cmp, 'Resolved')}
                  className="btn-primary text-xs"
                >
                  Resolve & Notify
                </button>
              </div>
            )}
          </div>
        ))}
        {visibleComplaints.length === 0 && (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-500">
            No complaints found.
          </div>
        )}
      </div>
    </div>
  );
}
