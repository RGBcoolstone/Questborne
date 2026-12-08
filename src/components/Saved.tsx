import { useMemo, useState } from 'react';
import type { SavedCourse } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

type Filter = 'all' | 'in-progress' | 'completed' | 'not-started';

export default function Saved({ items, onOpen, onUpdate, onDuplicate, onImport, onDelete }: {
  items: SavedCourse[];
  onOpen: (c: SavedCourse) => void;
  onUpdate: (c: SavedCourse) => void;
  onDuplicate: (c: SavedCourse) => void;
  onImport: (c: SavedCourse) => void;
  onDelete: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [editing, setEditing] = useState<SavedCourse | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);

  const folders = useMemo(() => [...new Set(items.map((item) => item.folder?.trim()).filter((folder): folder is string => !!folder))].sort((a, b) => a.localeCompare(b)), [items]);

  const filtered = useMemo(() => items.filter((item) => {
    const titleMatches = item.course.title.toLowerCase().includes(query.trim().toLowerCase());
    const total = item.course.lessons.length;
    const completed = Math.min(total, Math.max(0, item.lastLesson ?? 0));
    const statusMatches =
      filter === 'all' ||
      (filter === 'completed' && total > 0 && completed >= total) ||
      (filter === 'in-progress' && completed > 0 && completed < total) ||
      (filter === 'not-started' && completed === 0);
    const folderMatches = folderFilter === 'all' || (folderFilter === 'unfiled' ? !item.folder : item.folder === folderFilter);
    return titleMatches && statusMatches && folderMatches;
  }), [items, query, filter, folderFilter]);

  const startEdit = (item: SavedCourse) => {
    setEditing({ ...item, course: { ...item.course, lessons: item.course.lessons.map((lesson) => ({ ...lesson, quiz: [...lesson.quiz] })) } });
    setLessonIndex(0);
  };

  const updateLesson = (field: 'title' | 'explain' | 'example' | 'analogy', value: string) => {
    if (!editing) return;
    const lessons = editing.course.lessons.map((lesson, index) => index === lessonIndex ? { ...lesson, [field]: value } : lesson);
    setEditing({ ...editing, course: { ...editing.course, lessons } });
  };

  const shareCourse = async (item: SavedCourse) => {
    try {
      const payload = JSON.stringify({ format: 'questborne-share', version: 1, course: item.course });
      const bytes = new TextEncoder().encode(payload);
      let binary = '';
      bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
      const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
      const url = `${window.location.origin}${window.location.pathname}#qb-share=${encoded}`;
      if (url.length > 18000) {
        window.alert('This course is too large for a share link. Use Export instead to share its backup file.');
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: item.course.title, text: `Study this Questborne course: ${item.course.title}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        window.alert('Share link copied. Anyone with the link can import this course.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      window.alert('Could not create or share this link. Try Export instead.');
    }
  };

  const exportCourse = (item: SavedCourse) => {
    const payload = { format: 'questborne-course', version: 1, exportedAt: new Date().toISOString(), savedCourse: item };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = item.course.title.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '.questborne.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const importCourse = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('File is larger than 5 MB.');
      const parsed = JSON.parse(await file.text());
      const saved = parsed?.savedCourse ?? parsed;
      const course = saved?.course ?? saved;
      if (parsed?.format && parsed.format !== 'questborne-course') throw new Error('This is not a Questborne course export.');
      if (!course || typeof course.title !== 'string' || !Array.isArray(course.lessons) || !Array.isArray(course.exam)) throw new Error('The file does not contain a valid course.');
      if (!course.lessons.every((lesson: any) => lesson && typeof lesson.title === 'string' && Array.isArray(lesson.quiz))) throw new Error('Course lessons are invalid.');
      if (!course.exam.every((question: any) => question && typeof question.q === 'string' && Array.isArray(question.options) && Number.isInteger(question.answer))) throw new Error('Boss exam questions are invalid.');
      const imported: SavedCourse = {
        id: `import-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        course,
        date: new Date().toLocaleDateString('en-GB'),
        kb: Math.max(1, Math.round(JSON.stringify(course).length / 1024)),
        lastLesson: 0,
        folder: typeof saved.folder === 'string' ? saved.folder : undefined,
      };
      onImport(imported);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Could not import this course file.');
    }
  };

  const saveEdit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || !editing.course.title.trim()) return;
    onUpdate({ ...editing, course: { ...editing.course, title: editing.course.title.trim() } });
    setEditing(null);
  };

  return (
    <>
      <PageHead title="Course library" sub="Your saved courses, ready to pick up right where you left off." />
      <GuideTip>Search, filter by progress or folder, organise courses, rename them, and edit lesson notes. Changes are saved to your account.</GuideTip>
      {editing && (
        <form className="card mb-5 space-y-4" onSubmit={saveEdit}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-bold">Edit course</h3>
            <button type="button" className="btn-alt" onClick={() => setEditing(null)}>Cancel</button>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Course name</span>
            <input className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold" value={editing.course.title} onChange={(e) => setEditing({ ...editing, course: { ...editing.course, title: e.target.value } })} required maxLength={100} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Lesson to edit</span>
            <select className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold" value={lessonIndex} onChange={(e) => setLessonIndex(Number(e.target.value))}>
              {editing.course.lessons.map((lesson, index) => <option key={index} value={index}>{index + 1}. {lesson.title}</option>)}
            </select>
          </label>
          {editing.course.lessons[lessonIndex] && (
            <div className="space-y-3 rounded-lg border border-white/10 bg-night p-4">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Lesson title</span>
                <input className="w-full rounded-lg border border-white/15 bg-deep px-3 py-2 text-white outline-none focus:border-gold" value={editing.course.lessons[lessonIndex].title} onChange={(e) => updateLesson('title', e.target.value)} required maxLength={140} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Explanation</span>
                <textarea className="min-h-32 w-full rounded-lg border border-white/15 bg-deep px-3 py-2 text-white outline-none focus:border-gold" value={editing.course.lessons[lessonIndex].explain} onChange={(e) => updateLesson('explain', e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Example</span>
                <textarea className="min-h-24 w-full rounded-lg border border-white/15 bg-deep px-3 py-2 text-white outline-none focus:border-gold" value={editing.course.lessons[lessonIndex].example} onChange={(e) => updateLesson('example', e.target.value)} />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Analogy</span>
                <textarea className="min-h-24 w-full rounded-lg border border-white/15 bg-deep px-3 py-2 text-white outline-none focus:border-gold" value={editing.course.lessons[lessonIndex].analogy} onChange={(e) => updateLesson('analogy', e.target.value)} />
              </label>
            </div>
          )}
          <button className="btn" type="submit">Save course changes</button>
          <p className="text-xs text-mute">Quiz questions and boss exam answers are left unchanged.</p>
        </form>
      )}
      <div className="card">
        {items.length > 0 && (
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Search courses</span>
              <input className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type a course title..." aria-label="Search saved courses" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Progress</span>
              <select className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold" value={filter} onChange={(event) => setFilter(event.target.value as Filter)} aria-label="Filter courses by progress">
                <option value="all">All courses</option>
                <option value="not-started">Not started</option>
                <option value="in-progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Folder</span>
              <select className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold" value={folderFilter} onChange={(event) => setFolderFilter(event.target.value)} aria-label="Filter courses by folder">
                <option value="all">All folders</option>
                <option value="unfiled">Unfiled</option>
                {folders.map((folder) => <option key={folder} value={folder}>{folder}</option>)}
              </select>
            </label>
          </div>
        )}
        {folders.length > 0 && (
          <div className="mb-4 rounded-lg border border-white/10 bg-night p-3">
            <p className="mb-2 text-sm font-semibold">Manage folders</p>
            <div className="flex flex-wrap gap-2">
              {folders.map((folder) => (
                <div key={folder} className="flex items-center gap-2 rounded-full border border-white/10 bg-deep px-3 py-1.5 text-xs">
                  <span>{folder}</span>
                  <button type="button" className="text-gold hover:underline" onClick={() => {
                    const nextName = window.prompt('Rename folder', folder)?.trim().slice(0, 40);
                    if (!nextName || nextName === folder) return;
                    if (folders.some((name) => name.toLowerCase() === nextName.toLowerCase())) {
                      window.alert('A folder with that name already exists.');
                      return;
                    }
                    items.filter((item) => item.folder === folder).forEach((item) => onUpdate({ ...item, folder: nextName }));
                    if (folderFilter === folder) setFolderFilter(nextName);
                  }}>Rename</button>
                  <button type="button" className="text-red-300 hover:underline" onClick={() => {
                    if (!window.confirm('Remove folder "' + folder + '"? Courses will remain in your library as unfiled.')) return;
                    items.filter((item) => item.folder === folder).forEach((item) => onUpdate({ ...item, folder: undefined }));
                    if (folderFilter === folder) setFolderFilter('all');
                  }}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}
        {items.length > 0 && <p className="mb-3 text-sm text-mute">Showing {filtered.length} of {items.length} saved {items.length === 1 ? 'course' : 'courses'}</p>}
        {filtered.length ? filtered.map((x) => {
          const total = x.course.lessons.length;
          const completed = Math.min(total, Math.max(0, x.lastLesson ?? 0));
          const percent = total ? Math.round((completed / total) * 100) : 0;
          const resumeLabel = completed >= total ? 'Resume boss exam' : `Resume lesson ${completed + 1}`;
          return (
            <div key={x.id} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
              <b>{x.course.title}</b>
              <p className="text-sm text-mute">{total} lessons · ≈{x.kb} KB · saved {x.date}</p>
              <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-mute">
                <span>Folder</span>
                <select className="rounded-md border border-white/15 bg-deep px-2 py-1 text-white" value={x.folder ?? ''} onChange={(event) => { const value = event.target.value; if (value === '__new__') { const name = window.prompt('Name your folder'); if (name?.trim()) onUpdate({ ...x, folder: name.trim().slice(0, 40) }); } else onUpdate({ ...x, folder: value || undefined }); }} aria-label={`Folder for ${x.course.title}`}>
                  <option value="">Unfiled</option>
                  {folders.map((folder) => <option key={folder} value={folder}>{folder}</option>)}
                  <option value="__new__">＋ Create new folder…</option>
                </select>
                {x.folder && <span>{x.folder}</span>}
              </label>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${x.course.title} progress`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-1 text-xs text-mute">{completed} of {total} lessons completed · {percent}%</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <button className="btn" onClick={() => onOpen(x)}>{resumeLabel}</button>
                <button className="btn-alt" onClick={() => startEdit(x)}>Edit</button>
                <button className="btn-alt" onClick={() => onDuplicate(x)}>Duplicate</button>
                <button className="btn-alt" onClick={() => shareCourse(x)}>Share link</button>
                <button className="btn-alt" onClick={() => exportCourse(x)}>Export</button>
                <button className="btn-alt" onClick={() => onDelete(x.id)}>Delete</button>
              </div>
            </div>
          );
        }) : items.length ? (
          <div className="rounded-lg border border-white/10 bg-night p-6 text-center">
            <p className="font-semibold">No matching courses</p>
            <p className="mt-1 text-sm text-mute">Try another search or change the progress filter.</p>
            <button className="btn-alt mt-3" onClick={() => { setQuery(''); setFilter('all'); setFolderFilter('all'); }}>Clear filters</button>
          </div>
        ) : <p className="text-mute">Your library is empty. Save a course from any lesson to keep it here.</p>}
        <p className="mt-4 text-sm text-mute">Saved courses are stored with your Questborne account and can be resumed on your next visit.</p>
      </div>
    </>
  );
}
