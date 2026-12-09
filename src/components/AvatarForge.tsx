import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type AvatarLook = { skin: string; hair: string; armor: string; hairStyle: 'long' | 'bob' | 'twin' | 'spikes'; element: 'aether' | 'pyro' | 'cryo' | 'electro' };
const SKINS = [{ label: 'Porcelain', value: '#f1c9b4' }, { label: 'Warm', value: '#c98768' }, { label: 'Bronze', value: '#986047' }, { label: 'Deep', value: '#633f38' }];
const HAIRS = [{ label: 'Ink', value: '#24223c' }, { label: 'Moon silver', value: '#c7d2e6' }, { label: 'Rose', value: '#bd718c' }, { label: 'Honey', value: '#d6a44f' }, { label: 'Azure', value: '#527da9' }];
const OUTFITS = [{ label: 'Astral violet', value: '#6654a8' }, { label: 'Crimson', value: '#9a3f50' }, { label: 'Celestial', value: '#e1e1ed' }, { label: 'Jade', value: '#397b70' }];
const ELEMENTS = [{ id: 'aether', label: 'Aether', color: '#b9a0ff' }, { id: 'pyro', label: 'Pyro', color: '#ff805f' }, { id: 'cryo', label: 'Cryo', color: '#83d8f2' }, { id: 'electro', label: 'Electro', color: '#d58bff' }] as const;
const DEFAULT_LOOK: AvatarLook = { skin: SKINS[0].value, hair: HAIRS[0].value, armor: OUTFITS[0].value, hairStyle: 'long', element: 'aether' };

function readLook(value: string): AvatarLook {
  try { if (value.startsWith('qb3d:')) return { ...DEFAULT_LOOK, ...JSON.parse(value.slice(5)) }; } catch { /* defaults */ }
  return DEFAULT_LOOK;
}

function AvatarScene({ look }: { look: AvatarLook }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch { el.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:#d8d2f0">3D preview unavailable on this device</div>'; return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(29, el.clientWidth / el.clientHeight, .1, 100);
    camera.position.set(0, 1.35, 8.1);
    const hemi = new THREE.HemisphereLight(0xe5e3ff, 0x211b3d, 2.2); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffe4d0, 3.4); key.position.set(3, 5, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0x8c9cff, 2.3); fill.position.set(-4, 2, 3); scene.add(fill);
    const rim = new THREE.PointLight(ELEMENTS.find(x => x.id === look.element)!.color, 20, 10); rim.position.set(-2, 2, -2); scene.add(rim);
    const root = new THREE.Group(); scene.add(root);
    const character = new THREE.Group(); root.add(character);
    const material = (color: string, roughness = .55, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const skin = material(look.skin, .72);
    const hair = material(look.hair, .32);
    const cloth = material(look.armor, .48, .12);
    const clothLight = material(new THREE.Color(look.armor).lerp(new THREE.Color('#ffffff'), .28).getStyle(), .45, .08);
    const gold = material('#e8c879', .26, .72);
    const dark = material('#29243b', .45);
    const eyeWhite = material('#fff4f1', .25);
    const iris = material(ELEMENTS.find(x => x.id === look.element)!.color, .22, .1);
    const glow = new THREE.MeshBasicMaterial({ color: ELEMENTS.find(x => x.id === look.element)!.color });
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scale?: [number, number, number], rot?: [number, number, number]) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(...pos); if (scale) m.scale.set(...scale); if (rot) m.rotation.set(...rot); character.add(m); return m;
    };
    const ellipsoid = (pos: [number, number, number], scale: [number, number, number], mat: THREE.Material) => add(new THREE.SphereGeometry(1, 32, 24), mat, pos, scale);
    const capsule = (pos: [number, number, number], radius: number, length: number, mat: THREE.Material, rot: [number, number, number] = [0, 0, 0]) => add(new THREE.CapsuleGeometry(radius, length, 8, 16), mat, pos, [1, 1, 1], rot);
    const tapered = (pos: [number, number, number], r1: number, r2: number, h: number, mat: THREE.Material, rot: [number, number, number] = [0, 0, 0]) => add(new THREE.CylinderGeometry(r1, r2, h, 12), mat, pos, undefined, rot);
    // Elegant anime-fantasy proportions: large expressive head, narrow shoulders, layered outfit.
    // Boots and legs
    for (const s of [-1, 1]) {
      capsule([s * .22, -1.04, 0], .105, .55, dark, [0, 0, s * -.025]);
      ellipsoid([s * .23, -1.36, .12], [.17, .105, .28], cloth);
      ellipsoid([s * .23, -1.22, -.01], [.125, .1, .13], gold);
    }
    // Torso, waist and layered tunic
    ellipsoid([0, -.18, 0], [.36, .49, .25], cloth);
    tapered([0, -.45, 0], .27, .43, .45, cloth, [0, 0, 0]);
    ellipsoid([0, .22, 0], [.37, .2, .27], clothLight);
    ellipsoid([0, -.47, .02], [.34, .11, .27], gold);
    // Decorative chest panel and trim
    const chestShape = new THREE.Shape(); chestShape.moveTo(-.19,.12); chestShape.lineTo(.19,.12); chestShape.lineTo(.12,-.36); chestShape.lineTo(0,-.45); chestShape.lineTo(-.12,-.36); chestShape.closePath();
    add(new THREE.ShapeGeometry(chestShape), gold, [0,0,.255]);
    ellipsoid([0, .06, .29], [.055, .16, .025], glow);
    // Cape flowing behind shoulders
    const capeShape = new THREE.Shape(); capeShape.moveTo(-.27,.42); capeShape.quadraticCurveTo(-.58,.05,-.42,-.85); capeShape.quadraticCurveTo(0,-.62,.42,-.85); capeShape.quadraticCurveTo(.58,.05,.27,.42); capeShape.closePath();
    const capeGeo = new THREE.ShapeGeometry(capeShape, 16);
    add(capeGeo, cloth, [0,.05,-.23], [1,1,.2], [0,0,0]);
    // Arms and gloves
    for (const s of [-1, 1]) {
      ellipsoid([s * .43, .18, 0], [.19,.2,.2], gold);
      capsule([s * .52, -.13, .02], .095, .48, clothLight, [0,0,s * -.12]);
      ellipsoid([s * .59, -.43, .06], [.095,.12,.1], skin);
      ellipsoid([s * .52, .28, .02], [.22,.12,.2], cloth);
    }
    // Neck and face
    capsule([0,.49,0], .13,.18,skin);
    ellipsoid([0,1.02,0], [.43,.57,.34], skin);
    // ears
    for (const s of [-1,1]) ellipsoid([s*.42,.99,0],[.09,.15,.075],skin);
    // Huge glossy anime eyes with iris, pupils and catchlights
    for (const s of [-1,1]) {
      ellipsoid([s*.17,1.08,.292],[.105,.15,.045],eyeWhite);
      ellipsoid([s*.17,1.07,.332],[.071,.112,.025],iris);
      ellipsoid([s*.17,1.065,.352],[.034,.073,.012],dark);
      ellipsoid([s*.145,1.12,.365],[.026,.033,.012,] as [number,number,number],eyeWhite);
      ellipsoid([s*.205,1.015,.362],[.012,.017,.009],eyeWhite);
      // lashes
      add(new THREE.BoxGeometry(.19,.018,.018),dark,[s*.17,1.235,.32],undefined,[0,0,s*-.08]);
    }
    // Small nose and mouth
    ellipsoid([0,.91,.345],[.025,.022,.018],skin);
    add(new THREE.TorusGeometry(.045,.008,6,16,Math.PI),dark,[0,.82,.33],undefined,[0,0,Math.PI]);
    // Hair cap and layered locks
    ellipsoid([0,1.48,-.015],[.46,.27,.37],hair);
    const lock = (x:number,y:number,z:number,rx:number,ry:number,rz:number,rotation:number) => ellipsoid([x,y,z],[rx,ry,rz],hair).rotation.z=rotation;
    if (look.hairStyle === 'long') {
      for (const s of [-1,1]) {
        lock(s*.34,.72,-.015,.14,.68,.16,s*-.08);
        lock(s*.36,.35,.03,.12,.42,.13,s*-.06);
      }
      lock(-.16,1.23,.28,.16,.35,.12,-.35); lock(.12,1.24,.29,.17,.36,.12,.28);
      lock(0,1.36,.2,.16,.23,.12,0);
    } else if (look.hairStyle === 'bob') {
      ellipsoid([0,.91,-.04],[.47,.49,.37],hair);
      lock(-.18,1.23,.27,.16,.3,.12,-.35); lock(.12,1.22,.29,.17,.32,.12,.3);
    } else if (look.hairStyle === 'twin') {
      for (const s of [-1,1]) {
        ellipsoid([s*.48,1.28,0],[.18,.2,.18],hair);
        lock(s*.48,.78,-.01,.13,.55,.14,s*-.16);
        lock(s*.15,1.24,.29,.16,.31,.12,s*-.24);
      }
    } else {
      for (let i=0;i<7;i++) {
        const x=(i-3)*.12;
        const spike=add(new THREE.ConeGeometry(.13,.52,8),hair,[x,1.55+Math.sin(i*1.2)*.09,-.02],[1,1,1],[0,0,(i-3)*-.12]);
      }
      lock(0,1.22,.28,.22,.22,.12,0);
    }
    // Hair ornaments
    ellipsoid([-.31,1.36,.12],[.07,.13,.045],gold);
    ellipsoid([-.31,1.24,.14],[.045,.07,.035],glow);
    // Floating elemental sigil behind the character
    const halo = add(new THREE.TorusGeometry(.84,.018,8,72),glow,[0,.5,-.55],[1,1.28,1],[.28,0,0]);
    const orbit = add(new THREE.TorusGeometry(1.03,.009,6,72),gold,[0,.5,-.57],[1,1.28,1],[.28,0,.8]);
    // Small star charms around the silhouette
    for (let i=0;i<5;i++) {
      const a=i*Math.PI*2/5;
      const star=add(new THREE.OctahedronGeometry(.075),gold,[Math.cos(a)*.95,.45+Math.sin(a)*1.05,-.35]);
      star.rotation.set(a,a*.7,0);
    }
    // Presentation plinth
    const plinthMat=material('#242044',.3,.45);
    add(new THREE.CylinderGeometry(.78,.88,.13,48),plinthMat,[0,-1.51,0]);
    add(new THREE.TorusGeometry(.81,.025,8,48),gold,[0,-1.43,0],[1,1,1],[Math.PI/2,0,0]);
    root.position.y=.18;
    root.rotation.y=-.18;
    let dragging=false,lastX=0;
    const down=(e:PointerEvent)=>{dragging=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);};
    const move=(e:PointerEvent)=>{if(!dragging)return;root.rotation.y+=(e.clientX-lastX)*.009;lastX=e.clientX;renderer.render(scene,camera);};
    const up=()=>{dragging=false;};
    renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',up);
    const resize=new ResizeObserver(()=>{if(!el.clientWidth||!el.clientHeight)return;camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);renderer.render(scene,camera);});
    resize.observe(el);renderer.render(scene,camera);
    return ()=>{resize.disconnect();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointermove',move);renderer.domElement.removeEventListener('pointerup',up);renderer.domElement.removeEventListener('pointercancel',up);scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});renderer.dispose();renderer.domElement.remove();};
  },[look]);
  return <div ref={host} className="h-[390px] w-full cursor-grab touch-pan-y active:cursor-grabbing sm:h-[470px]" aria-label="Interactive anime fantasy 3D character preview" />;
}

export default function AvatarForge({ value, onSave }: { value: string; onSave: (avatar: string) => void }) {
  const [look,setLook]=useState<AvatarLook>(()=>readLook(value));
  useEffect(()=>setLook(readLook(value)),[value]);
  const update=(key:keyof AvatarLook,next:string)=>setLook(current=>({...current,[key]:next}));
  return (
    <section className="mt-5 overflow-hidden rounded-3xl border border-violet-300/20 bg-[#100e27] shadow-[0_24px_80px_rgba(0,0,0,.35)]">
      <div className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(137,112,255,.24),transparent_70%)] px-5 py-5 sm:px-7">
        <p className="text-[10px] font-black uppercase tracking-[.28em] text-violet-200">Questborne · Character Atelier</p>
        <h3 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">Design your traveller</h3>
        <p className="mt-1 max-w-xl text-sm text-violet-100/65">A stylised anime-fantasy hero, made yours. Drag the stage to turn your character around.</p>
      </div>
      <div className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_55%,rgba(110,91,207,.25),transparent_58%),linear-gradient(180deg,#171431,#100e27)]">
        <div className="pointer-events-none absolute inset-x-0 top-5 text-center text-[10px] font-bold uppercase tracking-[.35em] text-white/25">Traveller preview</div>
        <AvatarScene look={look} />
        <div className="pointer-events-none absolute bottom-4 left-0 right-0 text-center text-[10px] uppercase tracking-[.22em] text-white/35">Drag to rotate · 3D preview</div>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
        <div><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Skin tone</p><div className="flex flex-wrap gap-3">{SKINS.map(x=><button key={x.value} type="button" aria-label={x.label} title={x.label} onClick={()=>update('skin',x.value)} className={`h-9 w-9 rounded-full border-2 transition ${look.skin===x.value?'border-white ring-2 ring-violet-300/60':'border-white/20'}`} style={{background:x.value}} />)}</div></div>
        <div><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Hair colour</p><div className="flex flex-wrap gap-3">{HAIRS.map(x=><button key={x.value} type="button" aria-label={x.label} title={x.label} onClick={()=>update('hair',x.value)} className={`h-9 w-9 rounded-full border-2 transition ${look.hair===x.value?'border-white ring-2 ring-violet-300/60':'border-white/20'}`} style={{background:x.value}} />)}</div></div>
        <div><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Outfit palette</p><div className="flex flex-wrap gap-3">{OUTFITS.map(x=><button key={x.value} type="button" aria-label={x.label} title={x.label} onClick={()=>update('armor',x.value)} className={`h-9 w-9 rounded-full border-2 transition ${look.armor===x.value?'border-white ring-2 ring-violet-300/60':'border-white/20'}`} style={{background:x.value}} />)}</div></div>
        <div><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Hairstyle</p><div className="flex flex-wrap gap-2">{([{id:'long',label:'Long'},{id:'bob',label:'Bob'},{id:'twin',label:'Twin tails'},{id:'spikes',label:'Spiked'}] as const).map(x=><button key={x.id} type="button" onClick={()=>update('hairStyle',x.id)} className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${look.hairStyle===x.id?'border-violet-200/60 bg-violet-300/15 text-white':'border-white/10 bg-white/[.03] text-violet-100/65'}`}>{x.label}</button>)}</div></div>
        <div className="sm:col-span-2"><p className="mb-3 text-[10px] font-black uppercase tracking-[.2em] text-violet-200">Elemental aura</p><div className="flex flex-wrap gap-2">{ELEMENTS.map(x=><button key={x.id} type="button" onClick={()=>update('element',x.id)} className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${look.element===x.id?'border-white/30 bg-white/10 text-white':'border-white/10 text-violet-100/65'}`}><span className="mr-2 inline-block h-2 w-2 rounded-full" style={{background:x.color,boxShadow:`0 0 10px ${x.color}`}} />{x.label}</button>)}</div></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/10 px-5 py-4 sm:px-7">
        <span className="text-xs text-violet-100/50">Your saved design becomes your Academy profile avatar.</span>
        <button type="button" onClick={()=>onSave('qb3d:'+JSON.stringify(look))} className="rounded-xl border border-violet-200/30 bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-950/40 transition hover:brightness-110">Save traveller</button>
      </div>
    </section>
  );
}
