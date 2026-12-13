import React, { useState } from 'react';
import { Users, Megaphone, UserPlus, Power, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES, SEMESTERS } from '../../data/seedData';

export default function AccountsNoticesModule() {
  const { db, user, upsertItem, removeItem, publishNotification, addToast } = useApp();

  // Notice Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePriority, setNoticePriority] = useState('Normal');
  const [noticeAudience, setNoticeAudience] = useState('ALL');

  // Account Form
  const [accName, setAccName] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accRole, setAccRole] = useState('lecturer');
  const [accDepts, setAccDepts] = useState(['CSE']);
  const [accSem, setAccSem] = useState('Sem 5');
  const [accUsn, setAccUsn] = useState('');

  const handlePublishNotice = async (e) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      addToast('Notice title and content are required.', 'error');
      return;
    }
    await upsertItem('notices', {
      title: noticeTitle.trim(),
      content: noticeContent.trim(),
      priority: noticePriority,
      audience: noticeAudience,
      author: user?.name || 'Admin',
      createdAt: new Date().toISOString(),
    });
    await publishNotification({
      title: `Notice: ${noticeTitle.trim()}`,
      message: noticeContent.trim(),
      targetRole: noticeAudience === 'ALL' ? 'all' : noticeAudience.toLowerCase(),
      type: 'notice',
    });
    setNoticeTitle('');
    setNoticeContent('');
    addToast('Notice published and broadcast!');
  };

  const toggleDept = (dept) => {
    setAccDepts((prev) =>
      prev.includes(dept) ? (prev.length > 1 ? prev.filter((d) => d !== dept) : prev) : [...prev, dept]
    );
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    if (!accName.trim() || !accEmail.trim()) {
      addToast('Name and email are required.', 'error');
      return;
    }
    await upsertItem('users', {
      name: accName.trim(),
      email: accEmail.trim().toLowerCase(),
      password: 'password123',
      role: accRole,
      department: accDepts[0],
      departments: accRole === 'lecturer' ? accDepts : [accDepts[0]],
      semester: accRole === 'student' ? accSem : undefined,
      usn: accRole === 'student' ? accUsn.trim().toUpperCase() || '4BD23CS088' : undefined,
      active: true,
    });
    setAccName('');
    setAccEmail('');
    setAccUsn('');
    addToast(`${accRole} account created (default pw: password123)`);
  };

  const toggleUserActive = async (u) => {
    if (u.id === user.id) {
      addToast('Cannot deactivate your own active admin account.', 'error');
      return;
    }
    await upsertItem('users', { ...u, active: u.active === false });
    addToast(`Account ${u.active === false ? 'activated' : 'deactivated'}.`, 'info');
  };

  return (
    <div className="space-y-6">
      {/* Notices Section */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handlePublishNotice} className="glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-500" /> Publish Campus Notice / Announcement
          </h3>
          <input
            type="text"
            required
            value={noticeTitle}
            onChange={(e) => setNoticeTitle(e.target.value)}
            placeholder="Notice Headline"
            className="input-field"
          />
          <textarea
            rows={3}
            required
            value={noticeContent}
            onChange={(e) => setNoticeContent(e.target.value)}
            placeholder="Announcement details..."
            className="input-field"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={noticePriority}
              onChange={(e) => setNoticePriority(e.target.value)}
              className="input-field"
            >
              <option value="Normal">Normal Priority</option>
              <option value="High">High Priority</option>
            </select>
            <select
              value={noticeAudience}
              onChange={(e) => setNoticeAudience(e.target.value)}
              className="input-field"
            >
              <option value="ALL">All Campus</option>
              <option value="Student">Students Only</option>
              <option value="Lecturer">Lecturers Only</option>
            </select>
          </div>
          <button type="submit" className="btn-primary w-full">
            Publish & Send Notifications
          </button>
        </form>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base">Published Notices</h3>
          <div className="max-h-72 overflow-y-auto space-y-2.5">
            {db.notices.map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        n.priority === 'High'
                          ? 'bg-rose-500/20 text-rose-500'
                          : 'bg-brand-500/15 text-brand-500'
                      }`}
                    >
                      {n.priority}
                    </span>
                    <span className="text-xs font-semibold">{n.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.content}</p>
                </div>
                <button
                  onClick={() => removeItem('notices', n.id)}
                  className="text-rose-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Accounts Section */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleCreateAccount} className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-brand-500" /> Add Lecturer / Student Account
          </h3>
          <input
            type="text"
            required
            value={accName}
            onChange={(e) => setAccName(e.target.value)}
            placeholder="Full Name"
            className="input-field"
          />
          <input
            type="email"
            required
            value={accEmail}
            onChange={(e) => setAccEmail(e.target.value)}
            placeholder="Institutional Email (@ubdtce.edu.in)"
            className="input-field"
          />
          <select value={accRole} onChange={(e) => setAccRole(e.target.value)} className="input-field">
            <option value="lecturer">Lecturer (Multi-Department Enabled)</option>
            <option value="student">Student</option>
          </select>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              {accRole === 'lecturer' ? 'Assigned Departments (Multi-select)' : 'Branch'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BRANCHES.map((b) => {
                const selected = accDepts.includes(b);
                return (
                  <button
                    type="button"
                    key={b}
                    onClick={() => (accRole === 'lecturer' ? toggleDept(b) : setAccDepts([b]))}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>

          {accRole === 'student' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={accUsn}
                onChange={(e) => setAccUsn(e.target.value)}
                placeholder="USN"
                className="input-field"
              />
              <select value={accSem} onChange={(e) => setAccSem(e.target.value)} className="input-field">
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button type="submit" className="btn-primary w-full">
            Create Account
          </button>
        </form>

        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-3">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-500" /> Directory ({db.users.length} accounts)
          </h3>
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800/60">
            {db.users.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{u.name}</span>
                    <span className="px-2 py-0.5 rounded bg-brand-500/15 text-brand-500 text-[10px] font-mono uppercase">
                      {u.role}
                    </span>
                    {u.active === false && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500 text-[10px] font-semibold">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {u.email} •{' '}
                    {u.role === 'lecturer'
                      ? `Depts: ${(u.departments || [u.department]).join(', ')}`
                      : u.usn || u.department}
                  </p>
                </div>
                <button
                  onClick={() => toggleUserActive(u)}
                  className="btn-secondary py-1.5 px-2.5 text-xs"
                  title="Toggle Active Status"
                >
                  <Power className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
