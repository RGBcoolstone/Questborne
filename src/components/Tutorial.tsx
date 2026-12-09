import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Tab } from '../lib/unlock';
import { GANDALF_PORTRAIT } from './Gandalf';

type Step = {
  id: string;
  tab: Tab;
  selector: string;
  title: string;
  eyebrow: string;
  body: string;
  tip: string;
};

const STEPS: Step[] = [
  { id: 'navigation', tab: 'setup', selector: '[data-tour="academy-navigation"]', eyebrow: 'THE ACADEMY', title: 'Your map through the Academy', body: 'These are your main destinations. Learn creates courses, Progress shows how you are doing, Adventure opens the world map, and the other halls unlock more ways to train.', tip: 'You can move between sections at any time. I will guide you through the important ones.' },
  { id: 'builder', tab: 'setup', selector: '[data-tour="course-builder"]', eyebrow: 'YOUR FIRST QUEST', title: 'Turn notes into a learning path', body: 'This is where every adventure begins. Paste lecture notes or upload a PDF, tell me what is confusing, then build a course with lessons, practice questions and a boss exam.', tip: 'Start with a short, clear set of notes. You can explore this form later without generating a course now.' },
  { id: 'progress', tab: 'dashboard', selector: '[data-tour="dashboard-progress"]', eyebrow: 'YOUR PROGRESS', title: 'Watch your mastery grow', body: 'Your level, XP and progress bar show how far you have travelled. The dashboard also tracks exam performance, completed lessons, weak topics and achievements.', tip: 'XP should reflect real learning. Focus on understanding, not farming points.' },
  { id: 'map', tab: 'adventure', selector: '[data-tour="adventure-map"]', eyebrow: 'EXPLORE', title: 'The world is your learning map', body: 'Each landmark represents a place in your academy journey. Select landmarks to inspect them, follow the route and discover which challenges are available.', tip: 'Try selecting a landmark on the map. Then return here and continue the tour.' },
  { id: 'quests', tab: 'quests', selector: '[data-tour="quest-board"]', eyebrow: 'DAILY & WEEKLY MISSIONS', title: 'Small missions, steady progress', body: 'Your quest board turns learning into achievable goals. Complete lessons, answer questions and take on weekly objectives to earn XP and keep your momentum.', tip: 'The objectives refresh on their own schedule. Rewards are tied to learning activity.' },
  { id: 'tutor', tab: 'tutor', selector: '[data-tour="study-tutor"]', eyebrow: 'ASK FOR WISDOM', title: 'Your study tutor is here', body: 'Ask questions in plain language. The tutor can explain a difficult idea, work through examples and help you identify gaps using your active course as context.', tip: 'Try asking for a simpler explanation or a practical example whenever you get stuck.' },
  { id: 'companion', tab: 'tutor', selector: '[data-tour="gandalf-companion"]', eyebrow: 'YOUR COMPANION', title: 'And of course… you have me', body: 'I am Gandalf, your guide around the Academy and your study companion. Open my companion panel whenever you need directions or want to study with me.', tip: 'You can replay this guided tour from the Academy navigation whenever you need a refresher.' },
];

type Rect = { top: number; left: number; width: number; height: number };

export default function Tutorial({ onClose, onNavigate }: { onClose: () => void; onNavigate: (tab: Tab) => void }) {
  const [index, setIndex] = useState(0);
  const navigateRef = useRef(onNavigate);
  useEffect(() => { navigateRef.current = onNavigate; }, [onNavigate]);
  const [rect, setRect] = useState<Rect | null>(null);
  const [missing, setMissing] = useState(false);
  const step = STEPS[index];

  useEffect(() => {
    navigateRef.current(step.tab);
    setRect(null);
    setMissing(false);
    let frame = 0;
    let timer = 0;
    let attempts = 0;
    let cancelled = false;
    let element: HTMLElement | null = null;

    const measure = () => {
      element = document.querySelector<HTMLElement>(step.selector);
      if (!element) {
        setRect(null);
        setMissing(true);
        return;
      }
      const r = element.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      setMissing(false);
    };

    const locate = () => {
      if (cancelled) return;
      element = document.querySelector<HTMLElement>(step.selector);
      if (!element && attempts++ < 24) {
        frame = window.requestAnimationFrame(locate);
        return;
      }
      if (!element) {
        setMissing(true);
        return;
      }
      element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      timer = window.setTimeout(measure, 320);
    };

    frame = window.requestAnimationFrame(locate);
    const update = () => measure();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [index, step.selector, step.tab]);

  const move = (next: number) => {
    if (next < 0 || next >= STEPS.length) return;
    setIndex(next);
  };

  const panelStyle: CSSProperties = { maxHeight: 'min(44vh, 330px)' };
  const pad = 9;
  const top = rect ? Math.max(0, rect.top - pad) : 0;
  const left = rect ? Math.max(0, rect.left - pad) : 0;
  const right = rect ? Math.min(window.innerWidth, rect.left + rect.width + pad) : 0;
  const bottom = rect ? Math.min(window.innerHeight, rect.top + rect.height + pad) : 0;

  return (
    <div className="gandalf-tour" role="dialog" aria-modal="true" aria-labelledby="gandalf-tour-title">
      {rect ? (
        <>
          <div className="gandalf-tour-shade" style={{ top: 0, left: 0, right: 0, height: top }} />
          <div className="gandalf-tour-shade" style={{ top, left: 0, width: left, height: bottom - top }} />
          <div className="gandalf-tour-shade" style={{ top, left: right, right: 0, height: bottom - top }} />
          <div className="gandalf-tour-shade" style={{ top: bottom, left: 0, right: 0, bottom: 0 }} />
          <div className="gandalf-tour-spotlight" style={{ top, left, width: right - left, height: bottom - top }} />
        </>
      ) : <div className="gandalf-tour-shade gandalf-tour-full" />}
      <section className="gandalf-tour-card" style={panelStyle}>
        <div className="gandalf-tour-head">
          <div className="gandalf-tour-face"><img src={GANDALF_PORTRAIT} alt="Gandalf" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black tracking-[.2em] text-amber-300">GANDALF · ACADEMY GUIDE</p>
            <p className="text-sm font-bold text-white">A guided journey, scholar</p>
          </div>
          <button type="button" className="gandalf-tour-close" onClick={onClose} aria-label="Close guided tour">×</button>
        </div>
        <div className="gandalf-tour-progress" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
          {STEPS.map((item, i) => <span key={item.id} className={i <= index ? 'is-done' : ''} />)}
        </div>
        <p className="mt-3 text-[10px] font-black tracking-[.2em] text-amber-300">{step.eyebrow}</p>
        <h2 id="gandalf-tour-title" className="mt-1 font-display text-xl font-extrabold text-white sm:text-2xl">{step.title}</h2>
        <p className="mt-2 text-sm leading-6 text-white/80">{step.body}</p>
        <div className="mt-3 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-xs leading-5 text-amber-50/90"><b className="text-amber-300">Gandalf's advice:</b> {step.tip}</div>
        {missing && <p className="mt-2 text-[11px] text-amber-200/80">This section is not available in the current view yet. Continue and I will take you to the next stop.</p>}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={onClose} className="text-xs font-semibold text-white/55 underline underline-offset-4">End tour</button>
          <div className="flex gap-2">
            <button type="button" onClick={() => move(index - 1)} disabled={index === 0} className="gandalf-tour-back">Back</button>
            {index < STEPS.length - 1
              ? <button type="button" onClick={() => move(index + 1)} className="gandalf-tour-next">Next stop <span aria-hidden="true">→</span></button>
              : <button type="button" onClick={onClose} className="gandalf-tour-next">Begin your quest <span aria-hidden="true">✦</span></button>}
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-white/40">Stop {index + 1} of {STEPS.length} · The spotlight follows the feature</p>
      </section>
    </div>
  );
}
