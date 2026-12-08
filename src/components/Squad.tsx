import { useEffect, useMemo, useState } from 'react';
import { addDoc, arrayUnion, collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { diceUrl } from '../lib/avatars';
import type { Game, Player, Course } from '../types';
import Avatar from './Avatar';
import GuideTip from './GuideTip';
import PageHead from './PageHead';

type Room = { hostUid: string; hostName: string; courseTitle: string; topic: string; memberIds: string[]; memberNames: Record<string,string> };
type ChatMessage = { uid: string; name: string; text: string };

function makeCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

function StudyRoom({ uid, player, roomCode, onLeave }: { uid: string; player: Player; roomCode: string; onLeave: () => void }) {
  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [topic, setTopic] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const ref = doc(db, 'studyRooms', roomCode);
    const stopRoom = onSnapshot(ref, (snap) => {
      if (!snap.exists()) { setError('This room no longer exists.'); return; }
      const data = snap.data() as Room;
      setRoom(data);
      setTopic(data.topic || '');
    }, () => setError('Could not access this room. Publish the Firestore study-room rules first.'));
    const q = query(collection(db, 'studyRooms', roomCode, 'messages'), orderBy('createdAt', 'asc'), limit(60));
    const stopMessages = onSnapshot(q, (snap) => setMessages(snap.docs.map((d) => d.data() as ChatMessage)), () => setError('Could not load room chat.'));
    return () => { stopRoom(); stopMessages(); };
  }, [roomCode]);

  async function send() {
    const text = draft.trim();
    if (!text || text.length > 1000) return;
    setBusy(true); setError('');
    try {
      await addDoc(collection(db, 'studyRooms', roomCode, 'messages'), { uid, name: player.name || 'Learner', text, createdAt: serverTimestamp() });
      setDraft('');
    } catch { setError('Message could not be sent. Check your room permissions.'); }
    finally { setBusy(false); }
  }

  async function saveTopic() {
    if (!room || room.hostUid !== uid) return;
    try { await updateDoc(doc(db, 'studyRooms', roomCode), { topic: topic.trim().slice(0,120) }); }
    catch { setError('Could not update the study topic.'); }
  }

  return <div className="card">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-xs font-bold tracking-widest text-gold">LIVE STUDY ROOM</p><h3 className="text-2xl">Room {roomCode}</h3></div>
      <div className="flex gap-2"><button className="btn-alt" onClick={() => { const link = window.location.origin + window.location.pathname + "#study-room=" + roomCode; void navigator.clipboard.writeText(link).then(() => setError("Invite link copied. Send it to your study partners.")).catch(() => setError("Copy failed. Share this room code instead: " + roomCode)); }}>Copy invite link</button><button className="btn-alt" onClick={onLeave}>Leave room</button></div>
    </div>
    {room && <>
      <p className="mt-3 text-sm text-mute">Studying: <b className="text-ink">{room.courseTitle}</b></p>
      <div className="my-4 rounded-xl border border-gold/30 bg-night p-3">
        <label className="label" htmlFor="room-topic">Shared study goal</label>
        <div className="mt-2 flex gap-2">
          <input id="room-topic" className="input mb-0" maxLength={120} value={topic} disabled={room.hostUid !== uid} onChange={(e) => setTopic(e.target.value)} placeholder="What are you studying together?" />
          {room.hostUid === uid && <button className="btn-alt" onClick={saveTopic}>Save</button>}
        </div>
      </div>
      <p className="mb-2 text-sm font-bold">Learners here ({room.memberIds.length}/8)</p>
      <div className="mb-4 flex flex-wrap gap-2">{room.memberIds.map((id) => <span key={id} className="chip">{room.memberNames?.[id] || 'Learner'}{id === room.hostUid ? ' · Host' : ''}{id === uid ? ' · You' : ''}</span>)}</div>
      <div className="rounded-xl border border-line bg-night p-3">
        <h4 className="mb-3 font-bold">Room discussion</h4>
        <div className="mb-3 flex max-h-64 flex-col gap-2 overflow-y-auto" aria-live="polite">
          {messages.length === 0 && <p className="py-5 text-center text-sm text-mute">No messages yet. Start the discussion.</p>}
          {messages.map((m, i) => <div key={i} className={'max-w-[90%] rounded-xl p-3 text-sm ' + (m.uid === uid ? 'self-end border border-violet/50 bg-violet/15' : 'self-start border border-line bg-white/5')}>
            <b className="mb-1 block text-xs text-gold">{m.uid === uid ? 'You' : m.name}</b>{m.text}
          </div>)}
        </div>
        <div className="flex gap-2">
          <input className="input mb-0" maxLength={1000} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void send(); }} placeholder="Ask a question or share an explanation…" />
          <button className="btn" disabled={busy || !draft.trim()} onClick={() => void send()}>Send</button>
        </div>
      </div>
    </>}
    {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
  </div>;
}

export default function Squad({ game, player, userId, course }: { game: Game; player: Player; onNudge: (name: string) => void; userId: string; course: Course | null }) {
  const [mode, setMode] = useState<'home' | 'join' | 'room'>('home');
  const [code, setCode] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const total = 340 + 210 + 420 + 150 + game.xp;
  const rows = [['You', game.xp] as [string, number], ['Ibrahim', 420], ['Amaka', 340], ['Tolu', 210], ['Chidi', 150]].sort((a,b) => b[1]-a[1]);
  const squads: [string, number][] = [['Lekki Legends', 2100], ['Yaba Scholars', 1850], ['Squad Mainland', total], ['Ikoyi Owls', 900]].sort((a,b) => b[1]-a[1]);
  const share = 'https://wa.me/?text=' + encodeURIComponent('Join me on Questborne Academy for a live study session!');

  useEffect(() => {
    const match = window.location.hash.match(/^#study-room=([A-HJ-NP-Z2-9]{8})$/);
    if (match) { setRoomCode(match[1]); setMode('room'); }
  }, []);

  async function createRoom() {
    setBusy(true); setError('');
    try {
      let created = '';
      for (let attempt = 0; attempt < 4; attempt++) {
        const candidate = makeCode();
        const ref = doc(db, 'studyRooms', candidate);
        if (!(await getDoc(ref)).exists()) {
          await setDoc(ref, { hostUid: userId, hostName: player.name || 'Learner', courseTitle: course?.title || 'Open study session', topic: topic.trim().slice(0,120), memberIds: [userId], memberNames: { [userId]: player.name || 'Learner' }, createdAt: serverTimestamp() });
          created = candidate; break;
        }
      }
      if (!created) throw new Error('Could not create a unique room code. Try again.');
      window.location.hash = 'study-room=' + created;
      setRoomCode(created); setMode('room');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not create the room. Publish the Firestore rules first.'); }
    finally { setBusy(false); }
  }

  async function joinRoom() {
    const candidate = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-HJ-NP-Z2-9]{8}$/.test(candidate)) { setError('Enter the 8-character room code.'); return; }
    setBusy(true); setError('');
    try {
      const ref = doc(db, 'studyRooms', candidate);
      const snap = await getDoc(ref);
      if (!snap.exists()) throw new Error('Room not found. Check the code and try again.');
      const data = snap.data() as Room;
      if (!data.memberIds.includes(userId)) {
        if (data.memberIds.length >= 8) throw new Error('This room is full (8 learners maximum).');
        await updateDoc(ref, { memberIds: arrayUnion(userId), ['memberNames.' + userId]: player.name || 'Learner' });
      }
      window.location.hash = 'study-room=' + candidate;
      setRoomCode(candidate); setMode('room');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not join. Check the room code and Firestore permissions.'); }
    finally { setBusy(false); }
  }

  function leaveRoom() {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    setRoomCode(''); setMode('home');
  }

  if (mode === 'room' && roomCode) return <><PageHead title="Study together" sub="Your room updates live as learners join and messages arrive." /><StudyRoom key={roomCode} uid={userId} player={player} roomCode={roomCode} onLeave={leaveRoom} /></>;

  return <>
    <PageHead title="Squad & study rooms" sub="Keep your XP competition, and invite real learners into a shared study session." />
    <div className="card">
      <h3 className="text-2xl">Collaborative study rooms</h3>
      <GuideTip>Create a room for your current course, share its code, and study with up to 7 other learners. Room members and discussion update live.</GuideTip>
      <label className="label" htmlFor="room-topic-create">Study goal (optional)</label>
      <input id="room-topic-create" className="input" maxLength={120} value={topic} onChange={(e)=>setTopic(e.target.value)} placeholder="e.g. Revise binary arithmetic together" />
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={busy} onClick={()=>void createRoom()}>{busy ? 'Creating…' : 'Create study room'}</button>
        <button className="btn-alt" onClick={()=>{setMode('join');setError('');}}>Join with a code</button>
      </div>
      {mode === 'join' && <div className="mt-4 rounded-xl border border-line p-3">
        <label className="label" htmlFor="room-code">8-character invite code</label>
        <input id="room-code" className="input uppercase tracking-[.2em]" maxLength={8} value={code} onChange={(e)=>setCode(e.target.value.toUpperCase())} placeholder="ABCD2345" />
        <div className="flex gap-2"><button className="btn" disabled={busy} onClick={()=>void joinRoom()}>{busy ? 'Joining…' : 'Join room'}</button><button className="btn-alt" onClick={()=>setMode('home')}>Cancel</button></div>
      </div>}
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
    </div>
    <div className="card">
      <h3 className="text-2xl">Squad leaderboard</h3>
      <p className="mb-3 text-sm text-mute">Demo standings for the game prototype. These are not real learner accounts or live rankings.</p>
      <h4 className="font-bold">Weekly goal: 1,500 XP together</h4>
      <div className="my-3 h-3 overflow-hidden rounded bg-line"><i className="block h-full bg-gradient-to-r from-violet to-gold" style={{width: Math.min(100,total/15)+'%'}} /></div>
      {rows.map(([name,xp],i)=><div key={name} className="flex items-center justify-between gap-2 border-b border-line py-2"><span className="flex items-center gap-2"><span className="w-5 text-mute">{i+1}.</span><Avatar value={name==='You'?player.avatar:diceUrl('adventurer',name)} size={28}/>{name==='You'?(player.name||'You')+' ⭐':name}</span><b>{xp} XP</b></div>)}
    </div>
    <div className="card"><h3 className="text-2xl">Squad vs squad</h3>{squads.map(([name,xp],i)=><div key={name} className="flex justify-between border-b border-line py-2"><span>{i+1}. {name}</span><b>{xp} XP</b></div>)}</div>
    <a className="btn inline-block" href={share} target="_blank" rel="noopener noreferrer">Invite learners on WhatsApp</a>
  </>;
}
