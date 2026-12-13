import React, { useState } from 'react';
import { BookOpen, Upload, Download, Trash2, Plus, FileText } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES, SEMESTERS } from '../../data/seedData';
import { uploadCampusFile } from '../../services/blobStore';

export default function AcademicsModule() {
  const { db, user, upsertItem, removeItem, publishNotification, addToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [title, setTitle] = useState('');
  const [type, setType] = useState('Syllabus');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState('Sem 5');
  const [subjectCode, setSubjectCode] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !subjectCode.trim()) {
      addToast('Title and subject code are required.', 'error');
      return;
    }
    setUploading(true);
    try {
      let uploaded = { name: `${subjectCode.trim()}.pdf`, url: '' };
      if (file) {
        uploaded = await uploadCampusFile(file, 'academics');
      }
      await upsertItem('academicResources', {
        title: title.trim(),
        type,
        branch,
        semester,
        subjectCode: subjectCode.trim().toUpperCase(),
        fileName: uploaded.name,
        fileUrl: uploaded.url,
        uploadedAt: new Date().toISOString(),
      });
      await publishNotification({
        title: `New VTU ${type} Uploaded (${branch} ${semester})`,
        message: `${title.trim()} [${subjectCode.trim().toUpperCase()}] is now available in Academic Resources.`,
        targetRole: 'student',
        type: 'academics',
      });
      setTitle('');
      setSubjectCode('');
      setFile(null);
      addToast('Academic resource published!');
    } catch {
      addToast('Failed to upload resource.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const filtered = db.academicResources.filter(
    (r) =>
      (branchFilter === 'ALL' || r.branch === branchFilter) &&
      (typeFilter === 'ALL' || r.type === typeFilter)
  );

  return (
    <div className="space-y-6">
      {isAdmin && (
        <form onSubmit={handleUpload} className="glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base flex items-center gap-2">
            <Plus className="h-4 w-4 text-brand-500" /> Upload VTU Syllabus & Study Notes
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Resource Title (e.g. ML Module 1 Notes)"
              className="input-field sm:col-span-2"
            />
            <select value={type} onChange={(e) => setType(e.target.value)} className="input-field">
              <option value="Syllabus">VTU Syllabus</option>
              <option value="Notes">Study Notes</option>
              <option value="Question Bank">Question Bank</option>
            </select>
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
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              placeholder="Subject Code (e.g. 21CS51)"
              className="input-field"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="btn-secondary cursor-pointer">
              <Upload className="h-4 w-4" />
              {file ? file.name : 'Attach PDF / Document'}
              <input
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <button type="submit" disabled={uploading} className="btn-primary">
              {uploading ? 'Publishing...' : 'Publish Resource'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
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
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="input-field w-44"
        >
          <option value="ALL">All Types</option>
          <option value="Syllabus">VTU Syllabus</option>
          <option value="Notes">Study Notes</option>
          <option value="Question Bank">Question Bank</option>
        </select>
      </div>

      {/* Resource List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((res) => (
          <div key={res.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-md bg-brand-500/15 text-brand-500 text-xs font-semibold">
                  {res.type}
                </span>
                <span className="font-mono text-xs text-slate-500">
                  {res.branch} • {res.semester}
                </span>
              </div>
              <h4 className="font-display font-bold text-sm">{res.title}</h4>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" /> {res.subjectCode} • {res.fileName}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
              {res.fileUrl ? (
                <a
                  href={res.fileUrl}
                  download={res.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </a>
              ) : (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" /> VTU Archive Entry
                </span>
              )}
              {isAdmin && (
                <button
                  onClick={() => removeItem('academicResources', res.id)}
                  className="text-rose-500 hover:text-rose-400 p-1.5"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
