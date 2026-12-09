import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

type SavedAvatar = { modelKey?: string; aura?: string; portrait?: string; name?: string };
type StoredModel = { blob: Blob; name: string; type: string };
const DB_NAME = 'questborne-avatar-vault';
const STORE = 'models';
const AURAS = [
  { id: 'aether', label: 'Aether', color: '#b9a0ff' },
  { id: 'pyro', label: 'Pyro', color: '#ff805f' },
  { id: 'cryo', label: 'Cryo', color: '#83d8f2' },
  { id: 'electro', label: 'Electro', color: '#d58bff' },
  { id: 'verdant', label: 'Verdant', color: '#75d6a0' },
];
const MAX_MODEL_BYTES = 35 * 1024 * 1024;

function parseSaved(value: string): SavedAvatar {
  if (!value.startsWith('qb3d:')) return {};
  try { return JSON.parse(value.slice(5)) as SavedAvatar; } catch { return {}; }
}
function openVault(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function storeModel(key: string, file: File) {
  const db = await openVault();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ blob: file, name: file.name, type: file.type } satisfies StoredModel, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
async function readModel(key: string): Promise<StoredModel | null> {
  const db = await openVault();
  const result = await new Promise<StoredModel | null>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).get(key);
    request.onsuccess = () => resolve((request.result as StoredModel | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return result;
}

function RiggedAvatarStage({ file, aura, onPortrait }: { file: File | null; aura: string; onPortrait: (value: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<() => string>(() => '');
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const lowPower = document.documentElement.dataset.performance === 'lite';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !lowPower, powerPreference: 'low-power', depth: true, stencil: false });
    } catch {
      el.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:#ddd6fe;text-align:center;padding:24px">3D preview is unavailable on this device. You can still keep your character file and try another browser.</div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 0.65 : 1));
    renderer.setSize(el.clientWidth || 480, el.clientHeight || 420);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, (el.clientWidth || 480) / (el.clientHeight || 420), .1, 100);
    camera.position.set(0, 1.15, 4.4);
    const hemi = new THREE.HemisphereLight(0xe8e5ff, 0x201a38, 2.1); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe8d5, 3.0); key.position.set(3, 5, 4); scene.add(key);
    const fill = new THREE.DirectionalLight(0x9d9bff, 2.1); fill.position.set(-4, 2, 2); scene.add(fill);
    const accent = new THREE.PointLight(aura, lowPower ? 7 : 16, 9); accent.position.set(-1.5, 1.5, -1.5); scene.add(accent);
    const stage = new THREE.Group(); scene.add(stage);
    const haloMat = new THREE.MeshBasicMaterial({ color: aura, transparent: true, opacity: .78 });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(.86, .014, lowPower ? 5 : 8, lowPower ? 32 : 80), haloMat);
    halo.position.set(0, 1.05, -.55); stage.add(halo);
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.02, .007, lowPower ? 4 : 6, lowPower ? 32 : 80), new THREE.MeshBasicMaterial({ color: '#e8c879', transparent: true, opacity: .55 }));
    halo2.position.set(0, 1.05, -.6); halo2.rotation.z = .65; stage.add(halo2);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.66, .76, .12, lowPower ? 20 : 48), new THREE.MeshStandardMaterial({ color: '#211d3d', metalness: .65, roughness: .28 }));
    plinth.position.y = -.04; stage.add(plinth);
    const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(.69, .018, lowPower ? 5 : 8, lowPower ? 28 : 64), new THREE.MeshBasicMaterial({ color: aura }));
    plinthRing.rotation.x = Math.PI / 2; plinthRing.position.y = .025; stage.add(plinthRing);

    let mixer: THREE.AnimationMixer | null = null;
    let vrm: any = null;
    let model: THREE.Object3D | null = null;
    let disposed = false;
    let frame = 0;
    const clock = new THREE.Clock();
    let dragging = false;
    let lastX = 0;
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; renderer.domElement.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (!dragging) return; stage.rotation.y += (event.clientX - lastX) * .008; lastX = event.clientX; };
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', up);

    let inView = false;
    let lastRender = 0;
    const frameLimit = lowPower ? 1000 / 15 : 1000 / 30;
    const render = (now = performance.now()) => {
      if (disposed || !inView || document.visibilityState === 'hidden' || reducedMotion) return;
      frame = requestAnimationFrame(render);
      if (now - lastRender < frameLimit) return;
      const delta = Math.min(clock.getDelta(), .08);
      lastRender = now;
      if (vrm) vrm.update(delta);
      if (mixer) mixer.update(delta);
      if (!lowPower && !dragging) stage.rotation.y += delta * .12;
      if (!lowPower) halo.rotation.z += delta * .12;
      renderer.render(scene, camera);
    };
    const startRender = () => {
      if (disposed || inView || document.visibilityState === 'hidden') return;
      inView = true;
      if (reducedMotion) renderer.render(scene, camera);
      else frame = requestAnimationFrame(render);
    };
    const stopRender = () => {
      inView = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };
    const visibilityObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => entry.isIntersecting ? startRender() : stopRender(), { threshold: 0.01 })
      : null;
    visibilityObserver?.observe(el);
    const onVisibility = () => document.visibilityState === 'hidden' ? stopRender() : startRender();
    document.addEventListener('visibilitychange', onVisibility);
    if (!visibilityObserver) startRender();
    else if (reducedMotion) renderer.render(scene, camera);

    const updatePortrait = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 112; canvas.height = 112;
        const ctx = canvas.getContext('2d');
        if (!ctx) return '';
        ctx.drawImage(renderer.domElement, Math.max(0, (renderer.domElement.width - renderer.domElement.height) / 2), 0, Math.min(renderer.domElement.width, renderer.domElement.height), renderer.domElement.height, 0, 0, 112, 112);
        return canvas.toDataURL('image/jpeg', .72);
      } catch { return ''; }
    };
    portraitRef.current = updatePortrait;

    const load = async () => {
      if (!file) return;
      try {
        const loader = new GLTFLoader();
        loader.register(parser => new VRMLoaderPlugin(parser));
        const data = await file.arrayBuffer();
        const gltf = await loader.parseAsync(data, '');
        if (disposed) return;
        vrm = gltf.userData.vrm ?? null;
        const loadedModel: THREE.Object3D | null = vrm?.scene ?? gltf.scene ?? null;
        if (!loadedModel) throw new Error('No character scene was found in this file.');
        model = loadedModel;
        if (vrm) VRMUtils.rotateVRM0(vrm);
        const bounds = new THREE.Box3().setFromObject(loadedModel);
        if (bounds.isEmpty()) throw new Error('No visible character geometry was found.');
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.55 / maxDim;
        loadedModel.scale.setScalar(scale);
        loadedModel.position.set(-center.x * scale, -bounds.min.y * scale + .08, -center.z * scale);
        loadedModel.traverse(object => { object.frustumCulled = false; });
        stage.add(loadedModel);
        if (gltf.animations?.length) {
          mixer = new THREE.AnimationMixer(loadedModel);
          const idle = gltf.animations.find(clip => /idle|stand|breath/i.test(clip.name)) ?? gltf.animations[0];
          mixer.clipAction(idle).play();
        }
        if (reducedMotion || !inView) renderer.render(scene, camera);
      } catch (error) {
        console.error('Avatar model could not be loaded', error);
        if (!disposed) el.dataset.loadError = 'true';
      }
    };
    void load();

    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 0.65 : 1));
      renderer.setSize(el.clientWidth, el.clientHeight);
    });
    resize.observe(el);
    return () => {
      disposed = true; stopRender(); visibilityObserver?.disconnect(); document.removeEventListener('visibilitychange', onVisibility); resize.disconnect();
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up);
      renderer.domElement.removeEventListener('pointercancel', up);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [file, aura]);
  return (
    <div className="relative">
      <div ref={host} className="h-[390px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[470px]" aria-label="Rigged 3D character preview" />
      {file && <button type="button" onClick={() => onPortrait(portraitRef.current())} className="absolute bottom-3 right-3 rounded-lg border border-white/15 bg-black/50 px-3 py-2 text-xs font-semibold text-white backdrop-blur">Capture portrait</button>}
    </div>
  );
}

export default function AvatarForge({ value, onSave }: { value: string; onSave: (avatar: string) => void }) {
  const saved = useMemo(() => parseSaved(value), [value]);
  const [file, setFile] = useState<File | null>(null);
  const [modelName, setModelName] = useState(saved.name ?? '');
  const [aura, setAura] = useState(saved.aura ?? 'aether');
  const [portrait, setPortrait] = useState(saved.portrait ?? '');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectedAura = AURAS.find(item => item.id === aura) ?? AURAS[0];

  useEffect(() => {
    let active = true;
    if (!saved.modelKey) return;
    void readModel(saved.modelKey).then(model => {
      if (!active || !model) return;
      setFile(new File([model.blob], model.name, { type: model.type }));
      setModelName(saved.name ?? model.name.replace(/\.(vrm|glb)$/i, ''));
    }).catch(() => setStatus('Your saved model is not available in this browser. Import it again to restore your character.'));
    return () => { active = false; };
  }, [saved.modelKey]);

  const importModel = async (picked?: File) => {
    if (!picked) return;
    const extension = picked.name.toLowerCase().split('.').pop();
    if (extension !== 'vrm' && extension !== 'glb') { setStatus('Choose a .VRM or .GLB character file.'); return; }
    if (picked.size > MAX_MODEL_BYTES) { setStatus('This model is over 35 MB. Choose an optimised model for smoother mobile performance.'); return; }
    setBusy(true); setStatus('Loading and checking your character…');
    try {
      const loader = new GLTFLoader();
      loader.register(parser => new VRMLoaderPlugin(parser));
      const gltf = await loader.parseAsync(await picked.arrayBuffer(), '');
      const model: THREE.Object3D | null = gltf.userData.vrm?.scene ?? gltf.scene ?? null;
      if (!model) throw new Error('No character scene was found in this file.');
      const bounds = new THREE.Box3().setFromObject(model);
      if (bounds.isEmpty()) throw new Error('No visible character geometry was found.');
      setFile(picked);
      setModelName(picked.name.replace(/\.(vrm|glb)$/i, ''));
      setPortrait('');
      setStatus('Character loaded. Rotate the preview, choose an aura, then save.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'That character file could not be opened. Try another VRM or GLB.');
    } finally { setBusy(false); }
  };

  const save = async () => {
    if (!file) { setStatus('Import a VRM or GLB character first.'); return; }
    setBusy(true);
    try {
      const modelKey = saved.modelKey ?? (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `avatar-${Date.now()}`);
      await storeModel(modelKey, file);
      onSave('qb3d:' + JSON.stringify({ modelKey, aura, portrait, name: modelName || 'My Traveller' }));
      setStatus('Traveller saved in this browser. The model file stays on this device; import it again on another device.');
    } catch {
      setStatus('Could not save the model locally. Check available browser storage and try again.');
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-5 overflow-hidden rounded-3xl border border-violet-300/20 bg-[#100e27] shadow-[0_24px_80px_rgba(0,0,0,.35)]">
      <div className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(137,112,255,.24),transparent_70%)] px-5 py-5 sm:px-7">
        <p className="text-[10px] font-black uppercase tracking-[.28em] text-violet-200">Questborne · Character Atelier</p>
        <h3 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">Forge your traveller</h3>
        <p className="mt-1 max-w-xl text-sm text-violet-100/65">Bring a real rigged anime-fantasy character into the Academy. Import a VRM or GLB, inspect it in 3D and give it an elemental identity.</p>
      </div>
      <div className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_55%,rgba(110,91,207,.25),transparent_58%),linear-gradient(180deg,#171431,#100e27)]">
        <div className="pointer-events-none absolute inset-x-0 top-5 z-10 text-center text-[10px] font-bold uppercase tracking-[.35em] text-white/25">{file ? modelName || 'Your traveller' : 'Character stage'}</div>
        <RiggedAvatarStage file={file} aura={selectedAura.color} onPortrait={setPortrait} />
        {!file && <div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="rounded-2xl border border-white/10 bg-[#100e27]/80 px-6 py-5 text-center backdrop-blur"><div className="text-4xl">✧</div><p className="mt-2 text-sm font-semibold text-white">Your character awaits</p><p className="mt-1 text-xs text-violet-100/55">Import a rigged model to begin</p></div></div>}
        <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center text-[10px] uppercase tracking-[.22em] text-white/35">Drag to rotate · animated models play their included idle clip</div>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <div className="sm:col-span-2 rounded-2xl border border-white/10 bg-white/[.03] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-sm font-bold text-white">Import a character model</p><p className="mt-1 text-xs text-violet-100/55">Supported: .VRM and .GLB · Maximum 35 MB</p></div>
            <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className="rounded-xl border border-violet-200/30 bg-violet-400/15 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-400/25 disabled:opacity-50">{busy ? 'Please wait…' : 'Choose model'}</button>
            <input ref={inputRef} type="file" accept=".vrm,.glb,model/gltf-binary" className="hidden" onChange={event => { void importModel(event.target.files?.[0]); event.currentTarget.value = ''; }} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-violet-100/50">Need a model? <a className="text-violet-200 underline underline-offset-2" href="https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1" target="_blank" rel="noreferrer">Explore this CC0 rigged fantasy avatar pack</a>. Download a VRM or GLB and import it here. Check the creator's licence and file notes before using other models.</p>
        </div>
        <div className="sm:col-span-2">
          <p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Elemental aura</p>
          <div className="flex flex-wrap gap-2">{AURAS.map(item => <button key={item.id} type="button" onClick={() => setAura(item.id)} className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${aura === item.id ? 'border-white/30 bg-white/10 text-white' : 'border-white/10 text-violet-100/65'}`}><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: item.color, boxShadow: `0 0 10px ${item.color}` }} />{item.label}</button>)}</div>
        </div>
        <div className="sm:col-span-2"><label className="mb-2 block text-[10px] font-black uppercase tracking-[.2em] text-violet-200" htmlFor="traveller-name">Traveller name</label><input id="traveller-name" value={modelName} onChange={event => setModelName(event.target.value.slice(0, 24))} maxLength={24} placeholder="Name your character" className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-violet-300/50" /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-5 py-4 sm:px-7">
        <div className="max-w-lg text-xs text-violet-100/50">{status || 'Your model is stored in this browser. Your profile stores its appearance and preview portrait.'}</div>
        <button type="button" disabled={busy || !file} onClick={() => void save()} className="rounded-xl border border-violet-200/30 bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-950/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">{busy ? 'Saving…' : 'Save traveller'}</button>
      </div>
    </section>
  );
}
