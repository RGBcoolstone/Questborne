import { useMemo, useState } from 'react';
import type { SavedCourse } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

type Filter = 'all' | 'in-progress' | 'completed' | 'not-started';

export default function Saved({ items, onOpen, onDelete }: { items: SavedCourse[]; onOpen: (c: SavedCourse) => void; onDelete: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => items.filter((item) => {
    const titleMatches = item.course.title.toLowerCase().includes(query.trim().toLowerCase());
    const total = item.course.lessons.length;
    const completed = Math.min(total, Math.max(0, item.lastLesson ?? 0));
    const statusMatches =
      filter === 'all' ||
      (filter === 'completed' && total > 0 && completed >= total) ||
      (filter === 'in-progress' && completed > 0 && completed < total) ||
      (filter === 'not-started' && completed === 0);
    return titleMatches && statusMatches;
  }), [items, query, filter]);

  return (
    <>
      <PageHead title="Course library" sub="Your saved courses, ready to pick up right where you left off." />
      <GuideTip>Search by course title or filter your library by learning progress. Your resume position updates as you move through lessons.</GuideTip>
      <div className="card">
        {items.length > 0 && (
          <div className="mb-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Search courses</span>
              <input
                className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Type a course title..."
                aria-label="Search saved courses"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">Progress</span>
              <select
                className="w-full rounded-lg border border-white/15 bg-night px-4 py-3 text-white outline-none focus:border-gold"
                value={filter}
                onChange={(event) => setFilter(event.target.value as Filter)}
                aria-label="Filter courses by progress"
              >
                <option value="all">All courses</option>
                <option value="not-started">Not started</option>
                <option value="in-progress">In progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>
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
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={`${x.course.title} progress`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-1 text-xs text-mute">{completed} of {total} lessons completed · {percent}%</p>
              <div className="mt-3 flex gap-3">
                <button className="btn" onClick={() => onOpen(x)}>{resumeLabel}</button>
                <button className="btn-alt" onClick={() => onDelete(x.id)}>Delete</button>
              </div>
            </div>
          );
        }) : items.length ? (
          <div className="rounded-lg border border-white/10 bg-night p-6 text-center">
            <p className="font-semibold">No matching courses</p>
            <p className="mt-1 text-sm text-mute">Try another search or change the progress filter.</p>
            <button className="btn-alt mt-3" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</button>
          </div>
        ) : <p className="text-mute">Your library is empty. Save a course from any lesson to keep it here.</p>}
        <p className="mt-4 text-sm text-mute">Saved courses are stored with your Questborne account and can be resumed on your next visit.</p>
      </div>
    </>
  );
}
