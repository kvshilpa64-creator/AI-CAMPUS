import React, { useState } from 'react';
import { Library, Search, Plus, Minus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BRANCHES } from '../../data/seedData';

export default function LibraryModule() {
  const { db, user, upsertItem, removeItem, addToast } = useApp();
  const isAdmin = user?.role === 'admin';

  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [shelf, setShelf] = useState('Rack A-01');
  const [totalCopies, setTotalCopies] = useState(10);

  const handleAddBook = async (e) => {
    e.preventDefault();
    if (!title.trim() || !author.trim()) {
      addToast('Book title and author are required.', 'error');
      return;
    }
    const copies = Number(totalCopies) || 1;
    await upsertItem('libraryBooks', {
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim() || 'VTU-REF',
      department,
      shelf: shelf.trim(),
      totalCopies: copies,
      availableCopies: copies,
    });
    setTitle('');
    setAuthor('');
    setIsbn('');
    addToast('Book added to Central Library catalog!');
  };

  const adjustAvailability = async (book, delta) => {
    const next = Math.max(0, Math.min(book.totalCopies, book.availableCopies + delta));
    await upsertItem('libraryBooks', { ...book, availableCopies: next });
  };

  const filtered = db.libraryBooks.filter((b) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) ||
      b.department.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {isAdmin && (
        <form onSubmit={handleAddBook} className="glass-card rounded-2xl p-5 space-y-4">
          <h3 className="font-display font-bold text-base">Add Library Book</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Book Title"
              className="input-field sm:col-span-2"
            />
            <input
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author(s)"
              className="input-field"
            />
            <input
              type="text"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              placeholder="ISBN"
              className="input-field"
            />
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="input-field"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={shelf}
                onChange={(e) => setShelf(e.target.value)}
                placeholder="Shelf"
                className="input-field"
              />
              <input
                type="number"
                min={1}
                value={totalCopies}
                onChange={(e) => setTotalCopies(e.target.value)}
                placeholder="Copies"
                className="input-field"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">
            <Plus className="h-4 w-4" /> Add to Catalog
          </button>
        </form>
      )}

      <div className="relative max-w-md">
        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search library books by title, author, or department..."
          className="input-field pl-10"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((book) => (
          <div key={book.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-500 text-xs font-semibold">
                  {book.department} • {book.shelf}
                </span>
                <h4 className="font-display font-bold text-base mt-2">{book.title}</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {book.author} • ISBN: {book.isbn}
                </p>
              </div>
              <Library className="h-5 w-5 text-brand-500 shrink-0" />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    book.availableCopies > 0
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {book.availableCopies > 0
                    ? `${book.availableCopies} / ${book.totalCopies} Available`
                    : 'All Copies Issued'}
                </span>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => adjustAvailability(book, -1)}
                    className="btn-secondary p-1.5"
                    title="Issue 1 copy"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => adjustAvailability(book, 1)}
                    className="btn-secondary p-1.5"
                    title="Return 1 copy"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => removeItem('libraryBooks', book.id)}
                    className="text-rose-500 hover:text-rose-400 p-1.5 ml-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
