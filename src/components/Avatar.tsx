import { useEffect, useState } from 'react';

const IS_IMAGE = /^(data:image|https?:)/;

/** Shows a DiceBear avatar, an uploaded photo, a provider picture, or an emoji (older saved players). */
export default function Avatar({ value, size = 24 }: { value: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [value]);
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
