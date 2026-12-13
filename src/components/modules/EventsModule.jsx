import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Calendar,
  MapPin,
  Upload,
  Link as LinkIcon,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadCampusFile } from '../../services/blobStore';

const CATEGORIES = ['All', 'Hackathon', 'Workshop', 'Seminar', 'Tech Fest'];

export default function EventsModule() {
  const { db, user, upsertItem, removeItem, publishNotification, addToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [filter, setFilter] = useState('All');
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Hackathon');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:30 AM');
  const [venue, setVenue] = useState('UBDT Central Auditorium');
  const [description, setDescription] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterName, setPosterName] = useState('');
  const [links, setLinks] = useState([{ label: 'Register Now', url: '' }]);
  const [uploading, setUploading] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Hackathon');
    setDate('');
    setTime('09:30 AM');
    setVenue('UBDT Central Auditorium');
    setDescription('');
    setPosterUrl('');
    setPosterName('');
    setLinks([{ label: 'Register Now', url: '' }]);
    setShowForm(false);
  };

  const startEdit = (evt) => {
    setEditingId(evt.id);
    setTitle(evt.title);
    setCategory(evt.category);
    setDate(evt.date);
    setTime(evt.time || '09:30 AM');
    setVenue(evt.venue);
    setDescription(evt.description);
    setPosterUrl(evt.posterUrl || '');
    setPosterName(evt.posterName || '');
    setLinks(evt.links?.length ? evt.links : [{ label: 'Register Now', url: '' }]);
    setShowForm(true);
  };

  const handlePosterUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadCampusFile(file, 'events');
      setPosterUrl(uploaded.url);
      setPosterName(uploaded.name);
      addToast(`Uploaded poster: ${uploaded.name}`);
    } catch (err) {
      addToast('Failed to upload poster image.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!title.trim() || !date || !venue.trim()) {
      addToast('Title, date, and venue are required.', 'error');
      return;
    }

    const cleanLinks = links.filter((l) => l.label.trim() && l.url.trim());
    const payload = {
      id: editingId || undefined,
      title: title.trim(),
      category,
      date,
      time: time.trim(),
      venue: venue.trim(),
      description: description.trim(),
      posterUrl,
      posterName,
      links: cleanLinks,
      createdAt: new Date().toISOString(),
    };

    await upsertItem('events', payload);
    if (!editingId) {
      await publishNotification({
        title: `New ${category}: ${payload.title}`,
        message: `Scheduled on ${payload.date} at ${payload.venue}. Check Events for registration links.`,
        targetRole: 'all',
        type: 'event',
      });
    }
    addToast(editingId ? 'Event updated!' : 'Event published & notified!');
    resetForm();
  };

  const handleDelete = async (id) => {
    await removeItem('events', id);
    addToast('Event deleted.', 'info');
  };

  const filtered = db.events.filter((e) => filter === 'All' || e.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                filter === cat
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              resetForm();
              setShowForm((p) => !p);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> {showForm ? 'Close Editor' : 'Add Event / Hackathon'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form onSubmit={handleSave} className="glass-card rounded-2xl p-6 space-y-4 animate-slide-up">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg">
              {editingId ? 'Edit Campus Event' : 'Publish New Event / Workshop / Hackathon'}
            </h3>
            <button type="button" onClick={resetForm} className="text-slate-400 hover:text-slate-200">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Event Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. UBDT Smart Campus Hackathon 2026"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Time</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="09:30 AM"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Venue *</label>
              <input
                type="text"
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event details, eligibility, and prizes..."
              className="input-field"
            />
          </div>

          {/* Poster Upload */}
          <div>
            <label className="block text-xs font-semibold mb-1.5">Event Poster / Picture</label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Poster Image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePosterUpload}
                  className="hidden"
                />
              </label>
              {posterName && <span className="text-xs text-emerald-500 font-medium">{posterName}</span>}
              {posterUrl && (
                <img
                  src={posterUrl}
                  alt="Poster preview"
                  className="h-12 w-12 rounded-lg object-cover border border-slate-700"
                />
              )}
            </div>
          </div>

          {/* Multiple External & Registration Links */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold">Registration & External Links</label>
              <button
                type="button"
                onClick={() => setLinks((p) => [...p, { label: '', url: '' }])}
                className="text-xs text-brand-500 font-semibold hover:underline flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Link
              </button>
            </div>
            {links.map((lnk, idx) => (
              <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={lnk.label}
                  onChange={(e) =>
                    setLinks((p) =>
                      p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                    )
                  }
                  placeholder="Link Label (e.g. Unstop Registration)"
                  className="input-field sm:col-span-5"
                />
                <input
                  type="url"
                  value={lnk.url}
                  onChange={(e) =>
                    setLinks((p) =>
                      p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x))
                    )
                  }
                  placeholder="https://..."
                  className="input-field sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() => setLinks((p) => p.filter((_, i) => i !== idx))}
                  className="btn-secondary sm:col-span-1 justify-center px-2"
                >
                  <Trash2 className="h-4 w-4 text-rose-500" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={resetForm} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      )}

      {/* Events Cards */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((evt) => (
          <div key={evt.id} className="glass-card rounded-2xl overflow-hidden flex flex-col">
            {evt.posterUrl ? (
              <img
                src={evt.posterUrl}
                alt={evt.title}
                className="h-44 w-full object-cover border-b border-slate-200 dark:border-slate-800"
              />
            ) : (
              <div className="h-32 bg-gradient-to-br from-brand-600/20 via-indigo-600/15 to-cyan-500/20 border-b border-slate-200/60 dark:border-slate-800/60 p-5 flex items-end justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-brand-600 text-white text-xs font-semibold">
                  {evt.category}
                </span>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  UBDTCE Event
                </span>
              </div>
            )}

            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                {evt.posterUrl && (
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-brand-500/15 text-brand-500 text-xs font-semibold">
                    {evt.category}
                  </span>
                )}
                <h3 className="font-display font-bold text-base leading-snug">{evt.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                  {evt.description}
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-brand-500" /> {evt.date} • {evt.time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-emerald-500" /> {evt.venue}
                  </span>
                </div>

                {evt.links?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {evt.links.map((lnk, i) => (
                      <a
                        key={i}
                        href={lnk.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500/10 hover:bg-brand-500/20 text-brand-600 dark:text-brand-400 text-xs font-semibold transition-colors"
                      >
                        <LinkIcon className="h-3 w-3" />
                        {lnk.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}

                {isAdmin && (
                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => startEdit(evt)}
                      className="btn-secondary flex-1 py-1.5 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(evt.id)}
                      className="btn-danger py-1.5 px-3 text-xs"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
