import { useEffect, useRef, useState } from 'react';
import { appleSignIn, loadGoogle, verifyApple, verifyGoogle, type Profile } from '../lib/auth';
import { AppleIcon, GoogleIcon } from './BrandIcons';

const GOOGLE_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const APPLE_ID = import.meta.env.VITE_APPLE_CLIENT_ID as string | undefined;

/** Continue with Google (official button) and Apple. Both are verified by the server. */
export default function SocialButtons({ onProfile }: { onProfile: (p: Profile) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onProfile);
  cb.current = onProfile;
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!GOOGLE_ID) return;
    let live = true;
    loadGoogle()
      .then(() => {
        if (!live || !box.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_ID,
          callback: async (r: { credential: string }) => {
            try {
              cb.current(await verifyGoogle(r.credential));
            } catch (e) {
              setErr(e instanceof Error ? e.message : 'Sign-in failed.');
            }
          },
        });
        window.google.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'continue_with', width: 280 });
      })
      .catch((e: Error) => setErr(e.message));
    return () => { live = false; };
  }, []);

  const apple = async () => {
    setErr('');
    try {
      const a = await appleSignIn();
      cb.current(await verifyApple(a.idToken, a.name));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Sign-in failed.');
    }
  };

  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-3">
        {GOOGLE_ID ? (
          <div ref={box} />
        ) : (
          <button disabled className="inline-flex items-center gap-2.5 rounded-md border border-[#747775] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1F1F] opacity-60">
            <GoogleIcon /> Continue with Google
          </button>
        )}
        <button onClick={apple} disabled={!APPLE_ID} className="inline-flex items-center gap-2.5 rounded-md border border-[#8C8C8C] bg-black px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          <AppleIcon /> Continue with Apple
        </button>
      </div>
      {(!GOOGLE_ID || !APPLE_ID) && <p className="mt-2 text-xs text-mute">Set VITE_GOOGLE_CLIENT_ID and VITE_APPLE_CLIENT_ID in .env to enable these buttons.</p>}
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-coral">{err}</p>}
      <p className="mt-3 text-sm text-mute">or use your email</p>
    </div>
  );
}
