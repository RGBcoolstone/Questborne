import type { SavedCourse } from '../types';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

export default function Saved({ items, onOpen, onDelete }: { items: SavedCourse[]; onOpen: (c: SavedCourse) => void; onDelete: (id: string) => void }) {
  return (
    <>
      <PageHead title="Saved for offline" sub="Courses kept on this device as text, so they use almost no data." />
      <GuideTip>Tap “More tools” inside a lesson, then “Save offline”, to keep a course here.</GuideTip>
      <div className="card">
        {items.length ? items.map((x) => (
          <div key={x.id} className="my-3 rounded-lg border-l-4 border-gold bg-night p-4">
            <b>{x.course.title}</b>
            <p className="text-sm text-mute">≈{x.kb} KB · {x.date} · a video lesson can be 48 MB</p>
            <div className="mt-2 flex gap-3">
              <button className="btn" onClick={() => onOpen(x)}>Open</button>
              <button className="btn-alt" onClick={() => onDelete(x.id)}>Delete</button>
            </div>
          </div>
        )) : <p className="text-mute">Nothing saved yet.</p>}
        <p className="text-sm text-mute">Full offline use (installable app with background sync) comes with the real backend.</p>
      </div>
    </>
  );
}
