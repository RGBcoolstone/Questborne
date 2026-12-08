import { useEffect, useState } from 'react';

const IS_IMAGE = /^(data:image|https?:)/;

/** Shows uploaded/provider images, DiceBear portraits, saved 3D characters, or legacy emoji avatars. */
export default function Avatar({ value, size = 24 }: { value: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [value]);
  if (value.startsWith('qb3d:')) {
    return <span aria-label="3D Academy avatar" title="3D Academy avatar" className="inline-grid place-items-center rounded-full border border-gold/60 bg-gradient-to-br from-violet to-deep align-middle shadow-[0_0_12px_rgba(116,87,245,.35)]" style={{ width: size, height: size, fontSize: Math.max(12, size * .58) }}>⚔️</span>;
  }
  if (IS_IMAGE.test(value) && !failed) {
    return (
      <img
        src={value}
        alt=""
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="inline-block rounded-full bg-night/40 object-cover align-middle"
        style={{ width: size, height: size }}
      />
    );
  }
  return <span>{IS_IMAGE.test(value) ? '🙂' : value}</span>;
}
