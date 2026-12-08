import { useState } from 'react';

const STEPS = [
  { icon: '🧭', title: 'Welcome to Questborne', eyebrow: 'YOUR ACADEMY TOUR', body: 'Questborne turns your study notes into a guided learning adventure. This quick tour shows you where everything lives and how to make the most of it.', tip: 'You can reopen this tour any time using the Take the tour button.' },
  { icon: '📚', title: '1. Build your first course', eyebrow: 'LEARN', body: 'Open Learn. Paste your lecture notes or upload a PDF/text file, tell Questborne what you find difficult, choose an explanation language, then build your course.', tip: 'Use clear, complete notes. The better your source material, the more useful your learning path.' },
  { icon: '📖', title: '2. Work through your lessons', eyebrow: 'LESSONS', body: 'Read each guided lesson, study its examples and analogies, and answer the practice questions. Select Continue when you understand the topic to move forward.', tip: 'Take your time. Completing lessons earns XP and records your course progress.' },
  { icon: '⚔️', title: '3. Challenge the Boss Exam', eyebrow: 'TEST YOUR KNOWLEDGE', body: 'After your lessons, take the Boss Exam. Submit your answers to see your score and the topics that need more attention. Score at least 70% to defeat the boss.', tip: 'You can also try a timed mock exam from your results screen.' },
  { icon: '🤖', title: '4. Ask the AI Tutor', eyebrow: 'GET HELP', body: 'Open AI Tutor whenever a concept is confusing. Ask questions in plain language and get explanations grounded in your course notes. You can ask follow-up questions too.', tip: 'If your notes do not contain the answer, the tutor should tell you rather than pretend.' },
  { icon: '📈', title: '5. Track your progress', eyebrow: 'YOUR DASHBOARD', body: 'Progress shows your XP, level, exam performance, completed lessons, weak topics and achievements. Use it to see what is improving and what deserves another study session.', tip: 'Completing lessons, answering questions and finishing exams help you earn XP.' },
  { icon: '🗂️', title: '6. Keep your courses organised', eyebrow: 'SAVED LIBRARY', body: 'Save a course to your library so you can return to it later. You can resume learning, edit lesson content, organise courses into folders, duplicate, export, import or share a course.', tip: 'A shared course link contains the course content. Only share it with people you trust.' },
  { icon: '🏆', title: '7. Explore quests and rewards', eyebrow: 'LEVEL UP', body: 'Quests give you small learning goals. Earn XP, build streaks, unlock badges and level up as you keep studying. Other sections become available as you progress.', tip: 'Consistency beats cramming. A little focused study every day adds up.' },
];

export default function Tutorial({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/80 p-3 backdrop-blur-md sm:p-6" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="relative my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-gold/60 bg-panel p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="text-xs font-black tracking-[.2em] text-gold">QUESTBORNE GUIDE</span>
          <button type="button" onClick={onClose} className="rounded-lg border border-line px-3 py-2 text-sm text-mute hover:text-white" aria-label="Close tutorial">✕</button>
        </div>
        <div className="mb-5 flex gap-1.5" aria-label={'Step ' + (step + 1) + ' of ' + STEPS.length}>
          {STEPS.map((item, index) => <span key={item.title} className={'h-1.5 flex-1 rounded-full ' + (index <= step ? 'bg-gold' : 'bg-line')} />)}
        </div>
        <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl border border-gold/40 bg-gold/10 text-4xl">{current.icon}</div>
        <p className="mb-2 text-[11px] font-black tracking-[.2em] text-gold">{current.eyebrow}</p>
        <h2 id="tour-title" className="mb-3 text-2xl sm:text-3xl">{current.title}</h2>
        <p className="text-sm leading-7 text-ink/90 sm:text-base">{current.body}</p>
        <div className="mt-5 rounded-xl border border-gold/35 bg-gold/10 p-4 text-sm leading-6"><b className="text-gold">Guide tip:</b> {current.tip}</div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="min-h-11 px-2 text-sm text-mute underline underline-offset-4 hover:text-white">Skip tour</button>
          <div className="flex gap-2">
            {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn-alt min-h-11 px-4">Back</button>}
            {step < STEPS.length - 1
              ? <button type="button" onClick={() => setStep(step + 1)} className="btn min-h-11 px-5">Next</button>
              : <button type="button" onClick={onClose} className="btn min-h-11 px-5">Start learning</button>}
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-mute">Step {step + 1} of {STEPS.length}</p>
      </div>
    </div>
  );
}
