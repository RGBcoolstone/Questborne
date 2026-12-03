import { diceUrl } from '../lib/avatars';
import { level } from '../lib/game';
import type { Game, Player } from '../types';
import Avatar from './Avatar';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

const MATES: [string, number][] = [['Amaka', 340], ['Tolu', 210], ['Ibrahim', 420], ['Chidi', 150]];
const GOAL = 1500;

/** Demo squad with made-up teammates until real accounts and matching exist. */
export default function Squad({ game, player, onNudge }: { game: Game; player: Player; onNudge: (name: string) => void }) {
  const total = MATES.reduce((a, m) => a + m[1], 0) + game.xp;
  const rows = [['You', game.xp] as [string, number], ...MATES].sort((a, b) => b[1] - a[1]);
  const squads: [string, number][] = [['Lekki Legends', 2100], ['Yaba Scholars', 1850], ['Squad Mainland', total], ['Ikoyi Owls', 900]];
  squads.sort((a, b) => b[1] - a[1]);
  const share = `https://wa.me/?text=${encodeURIComponent(`I’m Level ${level(game.xp).n} (${level(game.xp).title}) on Questborne Academy with ${game.xp} XP and a ${game.streak}-day streak. Join my squad!`)}`;
  return (
    <>
      <PageHead title="Squad Mainland" sub="Squads compete against other squads, never person against person." />
      <GuideTip>This is a demo squad with made-up teammates. Real matching by course and timezone comes with accounts.</GuideTip>
      <div className="card">
        <h3 className="text-2xl">Weekly goal: {GOAL} XP together</h3>
        <div className="my-3 h-3 overflow-hidden rounded bg-line"><i className="block h-full bg-gradient-to-r from-violet to-gold" style={{ width: `${Math.min(100, (total / GOAL) * 100)}%` }} /></div>
        <p className="mb-2 text-sm text-mute">{total} / {GOAL} XP</p>
        {rows.map(([n, xp], i) => (
          <div key={n} className="flex items-center justify-between gap-2 border-b border-line py-2">
            <span className="flex items-center gap-2"><span className="w-5 text-mute">{i + 1}.</span><Avatar value={n === 'You' ? player.avatar : diceUrl('adventurer', n)} size={28} /> {n === 'You' ? `${player.name || 'You'} ⭐` : n}</span>
            <b>{xp} XP</b>
            {n !== 'You' && xp < 250 ? <button className="btn-alt min-h-[36px] px-3 py-1 text-xs" onClick={() => onNudge(n)}>Nudge</button> : <span className="w-14" />}
          </div>
        ))}
      </div>
      <div className="card">
        <h3 className="text-2xl">Squad vs squad</h3>
        {squads.map(([n, xp], i) => <div key={n} className="flex justify-between border-b border-line py-2"><span>{i + 1}. {n}</span><b>{xp} XP</b></div>)}
      </div>
      <a className="btn inline-block" href={share} target="_blank" rel="noopener noreferrer">Share my progress on WhatsApp</a>
    </>
  );
}
