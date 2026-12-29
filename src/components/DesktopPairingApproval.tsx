import { useState } from 'react';

export default function DesktopPairingApproval({ pairingCode, onDone }: { pairingCode: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [approved, setApproved] = useState(false);

  async function approve() {
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/desktop/pair', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve', code: pairingCode }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not approve this device.');
      setApproved(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Pairing failed. Please try again.');
    } finally { setBusy(false); }
  }

  return <main className="min-h-screen grid place-items-center bg-night px-5 py-12 text-white">
    <section className="w-full max-w-lg rounded-3xl border border-gold/30 bg-deep p-7 shadow-2xl sm:p-9">
      <p className="text-xs font-black uppercase tracking-[.22em] text-gold">Questborne · Device security</p>
      <h1 className="mt-3 font-display text-3xl">Link Questborne Desktop</h1>
      {approved ? <>
        <p className="mt-4 text-sm leading-6 text-white/75">This desktop pairing request has been approved. Return to Questborne Desktop to finish linking your account.</p>
        <button className="mt-6 rounded-xl bg-gold px-5 py-3 font-bold text-night" onClick={onDone}>Return to Questborne</button>
      </> : <>
        <p className="mt-4 text-sm leading-6 text-white/75">You are authorising a desktop client to access your Questborne account. Only approve this if you started the pairing from your own computer and the code matches.</p>
        <p className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4 text-center font-mono text-2xl font-black tracking-[.28em] text-gold">{pairingCode}</p>
        {message && <p className="mt-4 text-sm text-red-300" role="alert">{message}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button disabled={busy} className="rounded-xl bg-gold px-5 py-3 font-bold text-night disabled:opacity-50" onClick={approve}>{busy ? 'Approving…' : 'Approve this desktop'}</button>
          <button disabled={busy} className="rounded-xl border border-white/20 px-5 py-3 font-semibold text-white/80" onClick={onDone}>Cancel</button>
        </div>
      </>}
    </section>
  </main>;
}
