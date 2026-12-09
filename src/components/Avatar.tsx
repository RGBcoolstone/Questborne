import { useEffect, useState } from 'react';

const IS_IMAGE = /^(data:image|https?:)/;

function savedPortrait(value: string): string {
  if (!value.startsWith('qb3d:')) return '';
  try {
    const data = JSON.parse(value.slice(5)) as { portrait?: string };
    return typeof data.portrait === 'string' && data.portrait.startsWith('data:image/') ? data.portrait : '';
  } catch { return ''; }
}

/** Shows uploaded/provider images, saved 3D-avatar portraits, or legacy emoji avatars. */
export default function Avatar({ value, size = 24 }: { value: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [value]);
  if (value.startsWith('qb3d:')) {
    const portrait = savedPortrait(value);
    if (portrait && !failed) {
      return <img src={portrait} alt="3D Academy avatar" width={size} height={size} onError={() => setFailed(true)} className="inline-block rounded-full border border-gold/60 bg-night object-cover align-middle shadow-[0_0_12px_rgba(116,87,245,.35)]" style={{ width: size, height: size }} />;
    }
    return <span aria-label="3D Academy avatar" title="3D Academy avatar" className="inline-grid place-items-center rounded-full border border-gold/60 bg-gradient-to-br from-violet to-deep align-middle shadow-[0_0_12px_rgba(116,87,245,.35)]" style={{ width: size, height: size, fontSize: Math.max(12, size * .58) }}>⚔️</span>;
  }
  if (IS_IMAGE.test(value) && !failed) {
    return <img src={value} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setFailed(true)} className="inline-block rounded-full bg-night/40 object-cover align-middle" style={{ width: size, height: size }} />;
  }
  return <span>{IS_IMAGE.test(value) ? '🙂' : value}</span>;
}
