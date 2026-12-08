import type { Game } from '../types';
import PageHead from './PageHead';

const ITEMS = [
  { id: 'ember-aura', name: 'Ember Aura', type: 'Aura', price: 80, icon: '🔥', description: 'A warm ember glow for your scholar profile.' },
  { id: 'frost-crown', name: 'Frost Crown', type: 'Headwear', price: 120, icon: '👑', description: 'A crown reserved for determined scholars.' },
  { id: 'void-wings', name: 'Void Wings', type: 'Back accessory', price: 180, icon: '🪽', description: 'A rare shadow-wing cosmetic.' },
  { id: 'golden-frame', name: 'Golden Portrait', type: 'Profile frame', price: 100, icon: '🖼️', description: 'Give your academy profile a golden finish.' },
  { id: 'scholar-title', name: 'The Diligent', type: 'Title', price: 60, icon: '📜', description: 'A title earned through consistency.' },
  { id: 'phoenix-companion', name: 'Phoenix Companion', type: 'Companion', price: 250, icon: '🐦‍🔥', description: 'A mythical companion for your next campaign.' },
];

export default function Armory({ game, onBuy, onEquip }: { game: Game; onBuy: (id: string, price: number) => void; onEquip: (id: string) => void }) {
  const owned = game.inventory ?? [];
  const equipped = game.equipped ?? '';
  return (
    <>
      <PageHead title="The Academy Armory" sub="Spend the coins you earn in the Training Grounds. Collect cosmetics and equip your favourite look." />
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/10 p-4">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Your wallet</p><p className="mt-1 text-3xl font-extrabold">{game.coins ?? 0} <span className="text-lg text-gold">🪙</span></p><p className="text-xs text-mute">Earn coins by clearing daily arena trials.</p></div>
          <div className="text-right"><p className="text-xs text-mute">Collection</p><p className="text-2xl font-bold">{owned.length}/{ITEMS.length}</p></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Cosmetic collection</p><h3 className="mt-1 text-2xl">The Curio Market</h3></div><span className="text-xs text-mute">One-time purchases · no pay-to-win items</span></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ITEMS.map((item) => {
            const has = owned.includes(item.id);
            const active = equipped === item.id;
            const affordable = (game.coins ?? 0) >= item.price;
            return <article key={item.id} className="rounded-xl border border-line bg-night/80 p-4">
              <div className="flex items-start justify-between gap-2"><span className="text-4xl" aria-hidden="true">{item.icon}</span><span className="rounded-full border border-line px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-mute">{item.type}</span></div>
              <h4 className="mt-3 font-bold">{item.name}</h4><p className="mt-1 min-h-10 text-sm text-mute">{item.description}</p>
              <div className="mt-4 flex items-center justify-between gap-2"><span className="font-bold text-gold">{item.price} 🪙</span>
                {has ? <button className={active ? 'btn w-auto px-3 py-2 opacity-70' : 'btn-alt w-auto px-3 py-2'} disabled={active} onClick={() => onEquip(item.id)}>{active ? 'Equipped ✓' : 'Equip'}</button> : <button className="btn w-auto px-3 py-2" disabled={!affordable} onClick={() => onBuy(item.id, item.price)}>{affordable ? 'Purchase' : 'Not enough coins'}</button>}
              </div>
            </article>;
          })}
        </div>
      </section>
      <section className="card">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-gold">Your inventory</p><h3 className="mt-1 text-2xl">Collected relics</h3>
        {owned.length ? <div className="mt-3 flex flex-wrap gap-2">{ITEMS.filter((item) => owned.includes(item.id)).map((item) => <span key={item.id} className="rounded-xl border border-gold/25 bg-gold/10 px-3 py-2 text-sm font-semibold">{item.icon} {item.name}{equipped === item.id ? ' · Equipped' : ''}</span>)}</div> : <p className="mt-2 text-sm text-mute">Your inventory is waiting for its first relic. Clear an arena trial to earn coins.</p>}
      </section>
    </>
  );
}
