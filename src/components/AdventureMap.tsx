import { useEffect, useRef, useState } from 'react';
import { QUESTS, questsFor } from '../lib/game';
import type { Course, Game, Progress } from '../types';
import type { Tab } from '../lib/unlock';

const ROUTE_SEGMENTS = [
  "M120 432C165 410 205 350 270 310S300 260 310 234",
  "M310 234C350 250 380 325 445 355S480 390 510 402",
  "M510 402C570 385 635 300 700 210",
  "M700 210C760 230 800 325 880 402",
];
const ROUTE_PATH = ROUTE_SEGMENTS.join(" ");

type Region = { id: string; icon: string; name: string; detail: string; x: number; y: number; open: boolean; done: boolean; description: string; destination: Tab; action: string };

export default function AdventureMap({ game, course, prog, onNavigate }: { game: Game; course: Course | null; prog: Progress; onNavigate: (tab: Tab) => void }) {
  const daily = questsFor(game);
  const completed = course
    ? [...new Set((prog.completedLessons?.[course.title] ?? []).filter((index) => index >= 0 && index < course.lessons.length))].length
    : 0;
  const total = course?.lessons.length ?? 0;
  const routeProgress = total > 0 ? Math.round((completed / total) * 100) : 0;
  const allLessonsDone = total > 0 && completed >= total;
  const regions: Region[] = [
    { id: 'gate', icon: '🏰', name: 'Academy Gate', detail: 'Your journey begins', x: 12, y: 72, open: true, done: true, description: 'Return to the Academy entrance to create a new course, upload your notes, and choose your next learning campaign.', destination: 'setup', action: 'Enter the Academy' },
    { id: 'forest', icon: '🌲', name: 'Knowledge Forest', detail: course ? course.title : 'Create a course to enter', x: 31, y: 39, open: !!course, done: !!course, description: course ? 'Your active course lives here. Continue exploring its lessons and build your knowledge one mission at a time.' : 'The forest is waiting. Create your first course from notes to reveal this region.', destination: 'setup', action: course ? 'Open learning' : 'Create a course' },
    { id: 'hall', icon: '📚', name: 'Study Hall', detail: course ? `${completed}/${total} lessons mastered` : 'Complete lessons to unlock', x: 51, y: 67, open: !!course && completed > 0, done: !!course && completed > 0, description: course ? `You have completed ${completed} of ${total} lessons in ${course.title}. Review your progress and identify what to master next.` : 'Study Hall opens when you begin a course and complete your first lesson.', destination: 'dashboard', action: 'View progress' },
    { id: 'training', icon: '⚔️', name: 'Training Grounds', detail: 'Face the trials', x: 70, y: 35, open: !!course && (allLessonsDone || !!prog.boss), done: !!prog.boss, description: allLessonsDone ? 'Your lessons are complete. Sharpen your skills with timed challenges before facing the final guardian.' : 'Finish every lesson in your active campaign to unlock the training trials.', destination: 'training', action: 'Enter Training Grounds' },
    { id: 'citadel', icon: '👑', name: 'Boss Citadel', detail: prog.boss ? 'The guardian is defeated' : 'Prove your mastery', x: 88, y: 67, open: !!course && (allLessonsDone || !!prog.boss), done: !!prog.boss, description: prog.boss ? 'The guardian has fallen. Your campaign victory is recorded. Start another course to conquer a new realm.' : 'The final guardian awaits. Complete every lesson, then take on the boss exam to prove your mastery.', destination: 'dashboard', action: 'View campaign' },
  ];
  const [selectedId, setSelectedId] = useState('gate');
  const [zoom, setZoom] = useState(1);
  const mapScrollRef = useRef<HTMLDivElement>(null);
  const mapCanvasRef = useRef<HTMLDivElement>(null);
  const focusLandmark = (region: Region) => setSelectedId(region.id);
  useEffect(() => {
    const viewport = mapScrollRef.current;
    const canvas = mapCanvasRef.current;
    if (!viewport || !canvas) return;
    const region = regions.find((item) => item.id === selectedId) ?? regions[0];
    const left = (region.x / 100) * viewport.scrollWidth - viewport.clientWidth / 2;
    const top = (region.y / 100) * viewport.scrollHeight - viewport.clientHeight / 2;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.performance === 'lite';
    viewport.scrollTo({
      left: Math.max(0, Math.min(left, viewport.scrollWidth - viewport.clientWidth)),
      top: Math.max(0, Math.min(top, viewport.scrollHeight - viewport.clientHeight)),
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [selectedId, zoom]);
  const [isNight, setIsNight] = useState(false);
  const selected = regions.find((r) => r.id === selectedId) ?? regions[0];
  const finished = QUESTS.filter((quest) => daily.done.includes(quest.k)).length;
  const selectedIndex = regions.findIndex((region) => region.id === selected.id);
  const selectedRoute = selectedIndex > 0 ? ROUTE_SEGMENTS[selectedIndex - 1] : '';
  const frontierId = !course ? 'gate' : prog.boss ? 'citadel' : !allLessonsDone ? (completed > 0 ? 'hall' : 'forest') : 'training';
  const requirements: Record<string, string> = {
    gate: 'Always open · choose your next campaign',
    forest: course ? 'Campaign created · lessons are ready' : 'Create your first course to reveal this region',
    hall: completed > 0 ? 'First lesson complete · study hall revealed' : 'Complete your first lesson to unlock',
    training: allLessonsDone ? 'All campaign lessons complete · trials available' : 'Complete every lesson in the active campaign',
    citadel: prog.boss ? 'Guardian defeated · campaign victory recorded' : 'Complete all lessons, then defeat the final guardian',
  };


  return (
    <div className="mt-5 space-y-5">
      <section className="atlas-shell overflow-hidden rounded-2xl border border-gold/20 bg-[#10131b] shadow-2xl">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[.28em] text-amber-300">World atlas · Realm I</p>
            <h3 className="mt-1 font-display text-2xl text-white sm:text-3xl">The Academy Realms</h3>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">Select a landmark to inspect it, reveal its mission, and travel there.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => setIsNight((night) => !night)} aria-pressed={isNight} className="atlas-time-toggle rounded-full border border-sky-200/30 bg-sky-200/10 px-3 py-1.5 text-xs font-bold text-sky-100 transition hover:border-amber-200/60">{isNight ? "☀️ Daylight" : "🌙 Nightfall"}</button><span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-200">{regions.filter((r) => r.done).length}/{regions.length} landmarks cleared</span></div>
        </div>

        <nav className="atlas-mobile-journey" aria-label="Quick travel between map landmarks">
          <span className="atlas-mobile-journey-label">EXPLORE REALMS</span>
          {regions.map((region, index) => <button key={region.id} type="button" aria-current={selectedId === region.id ? 'location' : undefined} onClick={() => focusLandmark(region)} className={`atlas-mobile-stop ${selectedId === region.id ? 'is-active' : ''} ${region.open ? '' : 'is-sealed'}`}>
            <span>{region.open ? region.icon : '🔒'}</span><b>{index + 1}. {region.name}</b>
          </button>)}
        </nav>
        <div ref={mapScrollRef} data-tour="adventure-map" className="questborne-atlas atlas-map-scroll relative isolate min-h-[430px] overflow-auto bg-[#182b2b] sm:min-h-[540px]" role="region" aria-label="Scrollable interactive illustrated fantasy world map" tabIndex={0}>
          <div ref={mapCanvasRef} className="atlas-map-canvas absolute left-0 top-0 origin-top-left transition-transform duration-300" style={{ transform: `scale(${zoom})` }}>
            <svg className={`questborne-atlas-art absolute inset-0 h-full w-full ${isNight ? "atlas-is-night" : "atlas-is-day"}`} viewBox="0 0 1000 600" preserveAspectRatio="none" role="img" aria-hidden="true">
              <defs>
                <linearGradient id="atlas-paper" x2="0.15" y2="1"><stop stopColor="#e9d9ad"/><stop offset=".52" stopColor="#d5c08e"/><stop offset="1" stopColor="#b99d6c"/></linearGradient>
                <linearGradient id="atlas-sea" x2="1" y2="1"><stop stopColor="#648b89"/><stop offset="1" stopColor="#315d61"/></linearGradient>
                <linearGradient id="atlas-hill" x2="0" y2="1"><stop stopColor="#a6a879"/><stop offset="1" stopColor="#697957"/></linearGradient>
                <radialGradient id="atlas-forest-glow"><stop stopColor="#315d3f" stopOpacity=".58"/><stop offset="1" stopColor="#315d3f" stopOpacity="0"/></radialGradient>
                <radialGradient id="atlas-academy-glow"><stop stopColor="#f4d48b" stopOpacity=".5"/><stop offset="1" stopColor="#c28a42" stopOpacity="0"/></radialGradient>
                <radialGradient id="atlas-mountain-glow"><stop stopColor="#71849a" stopOpacity=".48"/><stop offset="1" stopColor="#52657d" stopOpacity="0"/></radialGradient>
                <radialGradient id="atlas-citadel-glow"><stop stopColor="#59385f" stopOpacity=".56"/><stop offset="1" stopColor="#3d315b" stopOpacity="0"/></radialGradient>
                <pattern id="atlas-fibres" width="37" height="31" patternUnits="userSpaceOnUse"><path d="M2 7l7-1M21 22l9-2M11 29l3-1" stroke="#735c39" strokeOpacity=".13" strokeWidth="1"/><circle cx="31" cy="6" r=".8" fill="#725b37" fillOpacity=".2"/></pattern>
                <pattern id="atlas-contours" width="170" height="130" patternUnits="userSpaceOnUse"><path d="M-25 65Q20 5 85 30T195 42M-20 88Q28 25 91 52T190 66M-10 110Q40 50 100 76T185 92" fill="none" stroke="#81764e" strokeOpacity=".22" strokeWidth="1.5"/></pattern>
                <filter id="atlas-shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#302719" floodOpacity=".35"/></filter>
                <g id="atlas-tree"><path d="M0 13v9" stroke="#594c32" strokeWidth="3"/><path d="M0-12L-10 3h6L-12 12h24L4 3h6Z" fill="#536b48" stroke="#40553d" strokeWidth="1.5"/><path d="M0-8L-5 1h10Z" fill="#82906a" opacity=".7"/></g>
                <g id="atlas-peak"><path d="M-29 22L-3-25 8-7 18-18 36 22Z" fill="#8c886d" stroke="#665d48" strokeWidth="2"/><path d="M-3-25L-9-8 0-12 8-7 18-18 12-2 4-6 0 2Z" fill="#eee0bd" stroke="#b4a37f" strokeWidth="1"/><path d="M-29 22L-3-25 8-7 18-18 36 22" fill="none" stroke="#554d3d" strokeOpacity=".5" strokeWidth="2"/></g>
                <g id="atlas-tower"><path d="M-13 15V-5L-8-11H8L13-5V15Z" fill="#9b7950" stroke="#5c4932" strokeWidth="2"/><path d="M-16-5L0-18 16-5Z" fill="#78533b" stroke="#5c4932" strokeWidth="2"/><path d="M-3 15V4a3 3 0 016 0v11M-8-2h4v5h-4zM4-2h4v5H4z" fill="#e7d2a4" stroke="#5c4932" strokeWidth="1"/></g>
              </defs>
              <rect width="1000" height="600" fill="url(#atlas-sea)"/>
              <path d="M0 0H1000V600H0Z" fill="#456c6c" opacity=".25"/>
              <path d="M0 0H1000V65Q940 82 927 135T965 230Q920 276 951 331T1000 390V600H0Z" fill="url(#atlas-paper)" stroke="#806b48" strokeWidth="7"/>
              <path className="atlas-paper-texture" d="M0 0H1000V65Q940 82 927 135T965 230Q920 276 951 331T1000 390V600H0Z" fill="url(#atlas-fibres)"/>
              <path className="atlas-paper-contours" d="M0 0H1000V65Q940 82 927 135T965 230Q920 276 951 331T1000 390V600H0Z" fill="url(#atlas-contours)" opacity=".7"/>
              {/* Distinct regional atmospheres: woodland, academy, highlands and the sealed citadel. */}
              <g className="atlas-region-atmospheres" pointerEvents="none">
                <ellipse className="atlas-region-glow atlas-region-forest" cx="225" cy="225" rx="205" ry="190" fill="url(#atlas-forest-glow)"/>
                <ellipse className="atlas-region-glow atlas-region-academy" cx="365" cy="180" rx="150" ry="130" fill="url(#atlas-academy-glow)"/>
                <ellipse className="atlas-region-glow atlas-region-mountains" cx="670" cy="125" rx="235" ry="145" fill="url(#atlas-mountain-glow)"/>
                <ellipse className="atlas-region-glow atlas-region-citadel" cx="850" cy="390" rx="190" ry="170" fill="url(#atlas-citadel-glow)"/>
                <g className="atlas-region-runes atlas-forest-runes" fill="none" stroke="#47724d" strokeWidth="2" opacity=".48">
                  <path d="M55 275Q120 230 185 275T315 275M75 295Q140 250 205 295T335 295M95 315Q160 270 225 315T355 315"/>
                  <circle cx="95" cy="115" r="22"/><circle cx="95" cy="115" r="15"/><path d="M95 85v60M65 115h60"/>
                </g>
                <g className="atlas-region-runes atlas-academy-runes" fill="none" stroke="#a77a3e" strokeWidth="2" opacity=".55">
                  <circle cx="365" cy="180" r="68" strokeDasharray="3 8"/><circle cx="365" cy="180" r="57" strokeDasharray="18 7"/>
                  <path d="M365 96v18M365 246v18M281 180h18M431 180h18"/>
                </g>
                <g className="atlas-region-runes atlas-mountain-runes" fill="none" stroke="#647b91" strokeWidth="2" opacity=".62">
                  <path d="M475 165l75-48 48 35 65-72 68 81M490 188l63-40 48 29 63-62 65 69"/>
                  <path d="M520 65l10-18 10 18M610 55l10-18 10 18M705 75l10-18 10 18"/>
                </g>
                <g className="atlas-region-runes atlas-citadel-runes" fill="none" stroke="#76517b" strokeWidth="2" opacity=".58">
                  <path d="M730 440Q820 365 910 440M750 460Q820 395 890 460M770 480Q820 425 870 480"/>
                  <path d="M820 335v-35m-12 35v-22m24 22v-22M805 300l15-18 15 18"/>
                </g>
                {/* Seasonal landmarks: amber autumn canopy, spring blossoms, glacial runes and citadel embers. */}
                <g className="atlas-seasonal-details" pointerEvents="none">
                  <g className="atlas-season-autumn" fill="#c87938" stroke="#9b542d" strokeWidth="1">
                    <path d="M105 125q-13-14-3-25 13 5 8 18 12-9 19 1-5 14-21 10l-5 10-3-2z"/>
                    <path d="M245 115q-10-12-2-22 12 4 9 15 10-7 16 2-4 12-18 9l-4 9-3-2z"/>
                    <path d="M305 245q-12-12-3-23 13 5 9 16 11-8 17 2-5 13-19 9l-4 9-3-2z"/>
                    <path d="M155 345q-10-12-2-21 12 4 9 14 10-7 15 2-4 12-17 9l-4 8-3-2z"/>
                  </g>
                  <g className="atlas-season-spring" stroke="#a65e83" strokeWidth="2" fill="#f3c6d7">
                    <g transform="translate(320 125)"><circle r="5"/><path d="M0-13v-5M12-5l5-3M8 10l3 5M-8 10l-3 5M-12-5l-5-3" fill="none"/><circle r="2" fill="#e9b84e" stroke="none"/></g>
                    <g transform="translate(405 225) scale(.8)"><circle r="5"/><path d="M0-13v-5M12-5l5-3M8 10l3 5M-8 10l-3 5M-12-5l-5-3" fill="none"/><circle r="2" fill="#e9b84e" stroke="none"/></g>
                    <g transform="translate(285 260) scale(.7)"><circle r="5"/><path d="M0-13v-5M12-5l5-3M8 10l3 5M-8 10l-3 5M-12-5l-5-3" fill="none"/><circle r="2" fill="#e9b84e" stroke="none"/></g>
                  </g>
                  <g className="atlas-season-frost" fill="none" stroke="#d8eff5" strokeWidth="2" strokeLinecap="round">
                    <path d="M720 65v28m-12-21l24 14m0-14l-24 14m-6-14l-6-5m6 5l-1 8m31-8l6-5m-6 5l1 8"/>
                    <path d="M790 155v22m-10-16l20 11m0-11l-20 11m-5-11l-5-4m5 4-1 7m26-7l5-4m-5 4 1 7"/>
                    <path d="M570 45v18m-8-13l16 9m0-9l-16 9"/>
                  </g>
                  <g className="atlas-season-embers" fill="#f0a15a">
                    <circle cx="770" cy="350" r="3"/><circle cx="905" cy="385" r="2.5"/><circle cx="875" cy="455" r="3"/>
                    <circle cx="795" cy="485" r="2"/><circle cx="930" cy="430" r="2"/>
                  </g>
                  <path className="atlas-citadel-shadow" d="M755 300Q850 260 945 325L965 485Q860 535 755 485Z" fill="#32263f" opacity=".1"/>
                </g>
                <g className="atlas-region-labels" fontFamily="Georgia,serif" fontWeight="bold" letterSpacing="2" textAnchor="middle">
                  <text x="215" y="365" fill="#426447" fontSize="13">THE GREEN VEIL</text>
                  <text x="365" y="265" fill="#936b37" fontSize="12">ACADEMY SANCTUM</text>
                  <text x="650" y="215" fill="#536b82" fontSize="12">FROSTBOUND HEIGHTS</text>
                  <text x="835" y="520" fill="#68476f" fontSize="12">THE VEILED CITADEL</text>
                </g>
              </g>
              <path d="M0 0H1000V65Q940 82 927 135T965 230Q920 276 951 331T1000 390V600H0Z" fill="none" stroke="#f0dfb5" strokeWidth="2" strokeDasharray="4 8"/>
              <path className="atlas-water" d="M0 485Q115 447 215 488T420 505Q555 475 650 520T860 510L1000 485" fill="none" stroke="#6e9994" strokeWidth="34" opacity=".82"/>
              <path d="M0 485Q115 447 215 488T420 505Q555 475 650 520T860 510L1000 485" fill="none" stroke="#b8d0bd" strokeWidth="2" strokeDasharray="8 10" opacity=".8"/>
              <path className="atlas-water" d="M420 0Q398 75 440 132T455 250Q475 312 435 382T455 486" fill="none" stroke="#5e9290" strokeWidth="20" opacity=".78"/>
              <path d="M420 0Q398 75 440 132T455 250Q475 312 435 382T455 486" fill="none" stroke="#d4e0bd" strokeWidth="2" strokeDasharray="5 9"/>
              <path d="M75 140Q170 95 255 132T405 145M575 170Q690 112 795 155T925 160M75 315Q180 275 270 320T420 315M600 360Q730 300 850 350T950 350" fill="none" stroke="#a18b5e" strokeWidth="2" strokeDasharray="3 7" opacity=".65"/>
              <g opacity=".92">
                <use href="#atlas-peak" x="500" y="92"/><use href="#atlas-peak" x="548" y="111"/><use href="#atlas-peak" x="590" y="84"/><use href="#atlas-peak" x="632" y="119"/>
                <use href="#atlas-peak" x="760" y="85"/><use href="#atlas-peak" x="808" y="110"/><use href="#atlas-peak" x="855" y="83"/>
                <use href="#atlas-peak" x="690" y="470"/><use href="#atlas-peak" x="735" y="490"/>
              </g>
              <g opacity=".96">
                <use href="#atlas-tree" x="95" y="165"/><use href="#atlas-tree" x="125" y="188"/><use href="#atlas-tree" x="155" y="155"/><use href="#atlas-tree" x="185" y="190"/><use href="#atlas-tree" x="215" y="160"/>
                <use href="#atlas-tree" x="240" y="198"/><use href="#atlas-tree" x="270" y="168"/><use href="#atlas-tree" x="300" y="194"/><use href="#atlas-tree" x="335" y="166"/>
                <use href="#atlas-tree" x="165" y="285"/><use href="#atlas-tree" x="195" y="310"/><use href="#atlas-tree" x="225" y="285"/><use href="#atlas-tree" x="255" y="315"/><use href="#atlas-tree" x="285" y="285"/>
                <use href="#atlas-tree" x="820" y="270"/><use href="#atlas-tree" x="850" y="295"/><use href="#atlas-tree" x="880" y="270"/><use href="#atlas-tree" x="910" y="300"/>
                <use href="#atlas-tree" x="760" y="385"/><use href="#atlas-tree" x="790" y="410"/><use href="#atlas-tree" x="820" y="385"/>
              </g>
              <g fill="none" stroke="#8b744c" strokeWidth="2" opacity=".45"><path d="M55 220q45-30 90 0t90 0M70 245q45-30 90 0t90 0M625 225q55-35 110 0t110 0M625 250q55-35 110 0t110 0M250 535q55-30 110 0t110 0"/></g>
              <g className="atlas-settlements" filter="url(#atlas-shadow)">
                <g transform="translate(360 170)"><circle r="28" fill="#d8c18d" fillOpacity=".42" stroke="#8c7147" strokeDasharray="3 4"/><use href="#atlas-tower" x="0" y="-3"/><path d="M-25 19l-8 8m18-5l-2 10m31-14l9 9" stroke="#806443" strokeWidth="2"/><text x="0" y="43" textAnchor="middle" fill="#655337" fontSize="13" fontFamily="Georgia,serif">Oldwatch</text></g>
                <g transform="translate(600 300)"><circle r="24" fill="#d8c18d" fillOpacity=".38" stroke="#8c7147" strokeDasharray="3 4"/><path d="M-17 8V-5L-8-13H8L17-5V8Z" fill="#9b7950" stroke="#5c4932" strokeWidth="2"/><path d="M-20-5L0-19 20-5Z" fill="#78533b" stroke="#5c4932" strokeWidth="2"/><path d="M-3 8V-1a3 3 0 016 0v9" fill="#e7d2a4"/><text x="0" y="39" textAnchor="middle" fill="#655337" fontSize="13" fontFamily="Georgia,serif">Mossford</text></g>
                <g transform="translate(830 190)"><circle r="21" fill="#d8c18d" fillOpacity=".38" stroke="#8c7147" strokeDasharray="3 4"/><path d="M-13 9V-4L0-15 13-4V9Z" fill="#a77c53" stroke="#5c4932" strokeWidth="2"/><path d="M-3 9V1a3 3 0 016 0v8" fill="#e7d2a4"/><text x="0" y="34" textAnchor="middle" fill="#655337" fontSize="12" fontFamily="Georgia,serif">Ashenford</text></g>
              </g>
              <g className="atlas-bridge" transform="translate(448 493) rotate(8)">
                <path d="M-32-8H32M-32 8H32" stroke="#77583a" strokeWidth="7" strokeLinecap="round"/>
                <path d="M-26-11V11M-13-11V11M0-11V11M13-11V11M26-11V11" stroke="#e2c18a" strokeWidth="2"/>
              </g>
              <g fill="none" stroke="#8b744c" strokeWidth="1.5" opacity=".55">
                <path d="M40 75q40-25 80 0t80 0M50 92q40-25 80 0t80 0M650 420q42-28 84 0t84 0M665 440q42-28 84 0t84 0"/>
                <path d="M350 440q38-22 76 0t76 0M355 457q38-22 76 0t76 0"/>
              </g>
              <path d={ROUTE_PATH} fill="none" stroke="#59452f" strokeWidth="27" strokeLinecap="round" strokeLinejoin="round" opacity=".5"/>
              <path className="atlas-travel-road" d={ROUTE_PATH} fill="none" stroke="#b78b53" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round"/>
              <path className="atlas-route-progress" d={ROUTE_PATH} pathLength="100" fill="none" stroke="#f7d77f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="100" strokeDashoffset={100 - routeProgress} aria-hidden="true"/>
              {selectedRoute && <path className="atlas-selected-route" d={selectedRoute} fill="none" stroke="#fff0b6" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"/>}
              <path d={ROUTE_PATH} fill="none" stroke="#f0d8a2" strokeWidth="2" strokeDasharray="4 13" strokeLinecap="round"/>
              <g className="atlas-route-waypoints" pointerEvents="none">
                {regions.map((region, index) => <g key={region.id} transform={"translate(" + (region.x * 10) + " " + (region.y * 6) + ")"}>
                  <circle r="11" fill="#392b1d" fillOpacity=".58" stroke="#f3d58f" strokeWidth="2"/>
                  <circle r="5" fill={index <= selectedIndex ? "#f5d98d" : "#9d8a69"} stroke="#5a452c" strokeWidth="1"/>
                </g>)}
              </g>
              <path className="atlas-route-glints" d={ROUTE_PATH} fill="none" stroke="#fff0c8" strokeWidth="1.2" strokeDasharray="1 22" strokeLinecap="round" opacity=".72"/>
              <g className="atlas-branch-trails" fill="none" stroke="#876b43" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity=".78">
                <path d="M310 234Q337 190 360 170"/><path d="M510 402Q552 350 600 300"/><path d="M700 210Q765 175 830 190"/><path d="M510 402Q475 445 448 493"/>
              </g>
              <g className="atlas-branch-trails atlas-branch-trails-highlight" fill="none" stroke="#d9bb83" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round">
                <path d="M310 234Q337 190 360 170"/><path d="M510 402Q552 350 600 300"/><path d="M700 210Q765 175 830 190"/><path d="M510 402Q475 445 448 493"/>
              </g>
              <g fill="#67583c" fontFamily="Georgia,serif" fontStyle="italic" opacity=".82">
                <text x="75" y="105" fontSize="20" letterSpacing="3">WHISPERING WOOD</text>
                <text x="480" y="42" fontSize="17" letterSpacing="3">THE HIGH SPINES</text>
                <text x="730" y="330" fontSize="17" letterSpacing="2">EASTERN WILDS</text>
                <text x="350" y="555" fontSize="17" letterSpacing="3">THE SILVERWATER</text>
                <text x="60" y="390" fontSize="13">Old King's Road</text>
              </g>
              <g transform="translate(915 95)" filter="url(#atlas-shadow)">
                <circle r="49" fill="#e7d6aa" fillOpacity=".75" stroke="#806a46" strokeWidth="2"/>
                <circle r="39" fill="none" stroke="#8c754d" strokeWidth="1.5"/>
                <path d="M0-39L8-7 0 0-8-7Z" fill="#785b37"/><path d="M0 39L8 7 0 0-8 7Z" fill="#c4a46c"/>
                <path d="M-39 0L-7-8 0 0-7 8Z" fill="#9c8358"/><path d="M39 0L7-8 0 0 7 8Z" fill="#6f5940"/>
                <circle r="5" fill="#5c4932"/><text x="0" y="-55" textAnchor="middle" fill="#5c4932" fontSize="13" fontWeight="bold">N</text>
              </g>
              <g transform="translate(72 545)" fill="#695638" stroke="#695638"><path d="M0 0h115M0-5v10M57-4v8M115-5v10" strokeWidth="2"/><text x="0" y="20" stroke="none" fontSize="11">0</text><text x="53" y="20" stroke="none" fontSize="11">5</text><text x="108" y="20" stroke="none" fontSize="11">10 mi</text></g>
              <g transform="translate(510 160)" opacity=".55"><circle r="3" fill="#6d5737"/><path d="M-15 0H15M0-15V15" stroke="#6d5737" strokeWidth="1"/></g>
              <rect x="8" y="8" width="984" height="584" rx="8" fill="none" stroke="#6f5839" strokeWidth="5" opacity=".8"/>
              <rect x="17" y="17" width="966" height="566" rx="5" fill="none" stroke="#f3e3bd" strokeWidth="2" strokeDasharray="3 7" opacity=".9"/>
              <g className="atlas-weather-mist" pointerEvents="none">
                <ellipse className="atlas-fog atlas-forest-mist" cx="205" cy="255" rx="190" ry="48" fill="#e8eadb" opacity=".22"/>
                <ellipse className="atlas-fog atlas-forest-mist atlas-fog-high" cx="285" cy="205" rx="145" ry="30" fill="#f0ead6" opacity=".16"/>
                <ellipse className="atlas-fog atlas-mountain-mist" cx="650" cy="160" rx="230" ry="42" fill="#e4eaf0" opacity=".24"/>
                <ellipse className="atlas-fog atlas-mountain-mist atlas-fog-high" cx="735" cy="205" rx="170" ry="28" fill="#eef0f5" opacity=".16"/>
              </g>
              {isNight && <g className="atlas-night-sky" pointerEvents="none"><rect width="1000" height="600" fill="#111b3b" opacity=".42"/><circle cx="780" cy="105" r="36" fill="#f2e9c8" opacity=".86"/><circle cx="795" cy="91" r="34" fill="#263452"/><g fill="#fff4cf" opacity=".8"><circle cx="145" cy="82" r="2"/><circle cx="295" cy="72" r="2.4"/><circle cx="475" cy="82" r="1.8"/><circle cx="690" cy="58" r="2"/><circle cx="875" cy="265" r="2.2"/><circle cx="560" cy="390" r="1.8"/><circle cx="250" cy="430" r="2"/></g></g>}
            </svg>
            {regions.map((region) => (
              <button key={region.id} type="button" aria-pressed={selectedId === region.id} aria-label={`Select ${region.name}, ${region.done ? "cleared" : region.open ? "available" : "locked"}` } onClick={() => focusLandmark(region)} className={`atlas-landmark absolute z-10 -translate-x-1/2 -translate-y-1/2 text-center outline-none focus-visible:ring-4 focus-visible:ring-amber-300/80 rounded-xl ${frontierId === region.id ? "is-frontier" : ""}`} style={{ left: `${region.x}%`, top: `${region.y}%` }}>
                <span className={`atlas-landmark-stone relative mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border-2 text-2xl shadow-xl transition-all duration-200 sm:h-16 sm:w-16 sm:text-3xl ${selectedId === region.id ? 'scale-110 ring-4 ring-amber-300/40' : 'hover:scale-105'} ${region.done ? 'border-amber-300 bg-[#49391f] shadow-amber-400/20' : region.open ? 'border-violet-300 bg-[#30294a] shadow-violet-400/20' : 'border-slate-500/70 bg-slate-900/90'}`}>
                  {region.open ? region.icon : '🔒'}
                  {region.done && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-amber-200 bg-amber-400 text-[10px] text-black">✓</span>}
                </span>
                {frontierId === region.id && <span className="atlas-frontier-tag">NEXT</span>}
                <span className="mt-1.5 block w-24 rounded-lg border border-black/30 bg-[#10151c]/90 px-1.5 py-1 shadow-lg sm:w-32 sm:px-2">
                  <span className="block text-[10px] font-black leading-tight text-white sm:text-xs">{region.name}</span>
                  <span className="mt-0.5 line-clamp-2 block text-[8px] leading-tight text-slate-300 sm:text-[10px]">{region.detail}</span>
                  <span className={`mt-1 block text-[8px] font-black tracking-wider sm:text-[9px] ${region.done ? 'text-amber-300' : region.open ? 'text-violet-300' : 'text-slate-500'}`}>{region.done ? 'CLEARED' : region.open ? 'DISCOVERED' : 'UNEXPLORED'}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="absolute bottom-3 left-3 rounded-lg border border-white/10 bg-black/45 px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-amber-100/80 backdrop-blur sm:bottom-5 sm:left-5 sm:text-[10px]">✦ Questborne · Explorer's chart</div>
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/10 bg-black/55 p-1 backdrop-blur">
            <button type="button" onClick={() => setZoom((z) => Math.max(.9, +(z - .1).toFixed(1)))} className="atlas-zoom-control h-7 w-7 rounded-full text-white hover:bg-white/15" aria-label="Zoom out">−</button>
            <span className="min-w-10 text-center text-[9px] font-bold text-white">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={() => setZoom((z) => Math.min(1.3, +(z + .1).toFixed(1)))} className="h-7 w-7 rounded-full text-white hover:bg-white/15" aria-label="Zoom in">+</button>
            <button type="button" onClick={() => { setZoom(1); focusLandmark(regions[0]); }} className="atlas-zoom-reset rounded-full px-2 py-1 text-[9px] font-bold text-amber-200 hover:bg-white/15">Reset</button>
          </div>
          <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[9px] font-bold tracking-wider text-white/80 backdrop-blur sm:left-5 sm:top-5">MAP 01 / 05</div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/20 px-4 py-3 text-[10px] text-slate-400 sm:px-6"><span>✦ Gold = cleared · Violet = accessible · Grey = sealed</span><span className="atlas-journey-progress" aria-live="polite">Journey progress: {routeProgress}%</span></div>
      </section>

      <section className="atlas-selected-panel rounded-2xl border border-amber-300/25 bg-gradient-to-br from-[#211d27] to-[#11151b] p-4 shadow-xl sm:p-5" aria-live="polite">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-300/30 bg-amber-300/10 text-2xl">{selected.open ? selected.icon : '🔒'}</span><div><p className="text-[9px] font-black uppercase tracking-[.24em] text-amber-300">Selected landmark</p><h4 className="text-xl font-black text-white">{selected.name}</h4></div></div>
          <span className={`rounded-full border px-3 py-1 text-[9px] font-black tracking-wider ${selected.done ? 'border-amber-300/30 bg-amber-300/10 text-amber-200' : selected.open ? 'border-violet-300/30 bg-violet-300/10 text-violet-200' : 'border-slate-500/30 bg-slate-500/10 text-slate-300'}`}>{selected.done ? 'CLEARED' : selected.open ? 'AVAILABLE' : 'SEALED'}</span>
        </div>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{selected.description}</p>
        <div className="atlas-expedition-intel mt-4 grid gap-2 sm:grid-cols-2">
          <div><span>EXPEDITION SECTOR</span><strong>Realm I · Landmark {String(selectedIndex + 1).padStart(2, '0')} of {regions.length}</strong></div>
          <div><span>ACCESS CONDITION</span><strong>{requirements[selected.id]}</strong></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onNavigate(selected.destination)} disabled={!selected.open && selected.id !== 'gate'} className="btn atlas-travel-button disabled:cursor-not-allowed disabled:opacity-40">{selected.open || selected.id === 'gate' ? selected.action : 'Complete earlier missions to unlock'}</button>
          <button type="button" onClick={() => focusLandmark(regions[0])} className="btn-alt atlas-return-button">Back to starting point</button>
        </div>
      </section>

      {course && <section className="atlas-campaign-panel rounded-2xl border border-violet-300/20 bg-violet-400/5 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[.24em] text-violet-200">Active campaign</p><h4 className="mt-1 text-lg font-bold">{course.title}</h4></div><span className="text-lg font-black text-amber-300">{total ? Math.round(completed / total * 100) : 0}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><i className="block h-full rounded-full bg-gradient-to-r from-violet-400 to-amber-300" style={{ width: `${total ? completed / total * 100 : 0}%` }} /></div><p className="mt-2 text-xs text-slate-400">{completed} lessons completed · {Math.max(0, total - completed)} remaining before the boss trial</p></section>}

      <section className="card atlas-quest-panel">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-gold">Mission control</p><h3 className="mt-1 text-2xl">Daily quest board</h3><p className="mt-1 text-sm text-mute">Small wins today. Stronger scholar tomorrow.</p></div><span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1.5 text-xs font-bold text-gold">{finished}/{QUESTS.length} completed</span></div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">{QUESTS.map((quest) => { const value = Math.min(daily[quest.k], quest.n); const done = daily.done.includes(quest.k); const pct = Math.round(value / quest.n * 100); return <div key={quest.k} className="rounded-xl border border-line bg-night/70 p-3"><div className="flex items-start justify-between gap-2"><span className="text-xl" aria-hidden="true">{done ? '🏆' : quest.k === 'l' ? '📖' : quest.k === 'c' ? '🎯' : '⚔️'}</span><span className="text-xs font-bold text-gold">{done ? 'CLAIMED' : `+${quest.xp} XP`}</span></div><p className="mt-2 text-sm font-bold">{quest.title}</p><div className="mt-3 flex items-center justify-between text-xs text-mute"><span>{value}/{quest.n} progress</span><span>{pct}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-line"><i className="block h-full rounded-full bg-gradient-to-r from-violet to-gold" style={{ width: `${pct}%` }} /></div></div>; })}</div>
        <p className="mt-3 text-xs text-mute">Quest progress resets daily. XP rewards are granted automatically when each mission is completed.</p>
      </section>
    </div>
  );
}
