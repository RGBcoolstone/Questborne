import type { SavedCourse } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

export default function Saved({ items, onOpen, onDelete }: { items: SavedCourse[]; onOpen: (c: SavedCourse) => void; onDelete: (id: string) => void }) {
  return (
    <>
      <PageHead title="Course library" sub="Your saved courses, ready to pick up right where you left off." />
      <GuideTip>Save any course from “More tools” inside a lesson. Your resume position is updated as you move through lessons.</GuideTip>
      <div className="card">
        {items.length ? items.map((x) => {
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
        }) : <p className="text-mute">Your library is empty. Save a course from any lesson to keep it here.</p>}
        <p className="text-sm text-mute">Saved courses are stored with your Questborne account and can be resumed on your next visit.</p>
      </div>
    </>
  );
}
