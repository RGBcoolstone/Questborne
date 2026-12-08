import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type AvatarLook = { skin: string; hair: string; armor: string; hairStyle: 'crown' | 'short' | 'horns' };
const SKINS = [{ label: 'Warm', value: '#b97850' }, { label: 'Bronze', value: '#8d553c' }, { label: 'Deep', value: '#59382f' }, { label: 'Fair', value: '#edc4a1' }];
const HAIRS = [{ label: 'Midnight', value: '#171626' }, { label: 'Silver', value: '#b9c3d5' }, { label: 'Gold', value: '#d6a943' }, { label: 'Crimson', value: '#8e283e' }];
const ARMORS = [{ label: 'Violet', value: '#7655d9' }, { label: 'Royal gold', value: '#b78b36' }, { label: 'Frost', value: '#6c9eb6' }, { label: 'Obsidian', value: '#343448' }];
const DEFAULT_LOOK: AvatarLook = { skin: SKINS[0].value, hair: HAIRS[0].value, armor: ARMORS[0].value, hairStyle: 'crown' };

function readLook(value: string): AvatarLook {
  try {
    if (value.startsWith('qb3d:')) return { ...DEFAULT_LOOK, ...JSON.parse(value.slice(5)) };
  } catch { /* use the default look */ }
  return DEFAULT_LOOK;
}

function AvatarScene({ look }: { look: AvatarLook }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      el.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:#d8d2f0">3D preview unavailable on this device</div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, .1, 100);
    camera.position.set(0, 1.45, 6.8);
    const ambient = new THREE.HemisphereLight(0xc9c6ff, 0x171328, 2.1);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffe2ad, 3.2);
    key.position.set(3, 5, 5);
    scene.add(key);
    const rim = new THREE.PointLight(0x8c6cff, 24, 12);
    rim.position.set(-3, 2, -2);
    scene.add(rim);
    const avatar = new THREE.Group();
    scene.add(avatar);
    const mat = (color: string, metalness = 0, roughness = .58) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const skin = mat(look.skin);
    const hair = mat(look.hair, .08);
    const armor = mat(look.armor, .55, .32);
    const gold = mat('#e0b84a', .78, .25);
    const dark = mat('#211d31');
    const sphere = (name: string, size: [number, number, number], pos: [number, number, number], material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), material);
      mesh.name = name; mesh.scale.set(...size); mesh.position.set(...pos); avatar.add(mesh); return mesh;
    };
    const cylinder = (name: string, radiusTop: number, radiusBottom: number, height: number, pos: [number, number, number], material: THREE.Material, rot = 0) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 16), material);
      mesh.name = name; mesh.position.set(...pos); mesh.rotation.z = rot; avatar.add(mesh); return mesh;
    };
    const box = (name: string, size: [number, number, number], pos: [number, number, number], material: THREE.Material) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.name = name; mesh.position.set(...pos); mesh.rotation.x = -.04; avatar.add(mesh); return mesh;
    };
    // A low-poly fantasy adventurer assembled from real 3D geometry.
    cylinder('torso', .48, .58, .92, [0, .05, 0], armor);
    sphere('collar', [.38, .15, .28], [0, .53, .02], gold);
    box('chestplate', [.62, .48, .14], [0, .08, .48], armor);
    sphere('head', [.43, .52, .38], [0, .91, .02], skin);
    sphere('ear-left', [.1, .14, .1], [-.42, .91, .02], skin);
    sphere('ear-right', [.1, .14, .1], [.42, .91, .02], skin);
    sphere('eye-left', [.045, .045, .025], [-.15, .98, .36], dark);
    sphere('eye-right', [.045, .045, .025], [.15, .98, .36], dark);
    sphere('hair-cap', [.46, .25, .4], [0, 1.28, -.01], hair);
    if (look.hairStyle === 'short') {
      sphere('hair-fringe', [.35, .14, .18], [0, 1.18, .31], hair);
    } else if (look.hairStyle === 'horns') {
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(.13, .48, 8), gold);
      hornL.position.set(-.31, 1.55, 0); hornL.rotation.z = -.3; avatar.add(hornL);
      const hornR = hornL.clone(); hornR.position.x = .31; hornR.rotation.z = .3; avatar.add(hornR);
    } else {
      sphere('hair-fringe', [.32, .17, .18], [0, 1.2, .31], hair);
      sphere('crown-gem', [.09, .12, .08], [0, 1.52, .02], gold);
    }
    for (const side of [-1, 1]) {
      const arm = cylinder('arm', .13, .16, .64, [side * .63, .12, 0], armor, side * -.17);
      arm.rotation.x = -.12;
      sphere('shoulder', [.22, .22, .22], [side * .53, .45, 0], gold);
      sphere('hand', [.14, .14, .14], [side * .68, -.25, .02], skin);
      cylinder('leg', .17, .2, .66, [side * .24, -.76, 0], dark);
      sphere('boot', [.22, .14, .31], [side * .24, -1.08, .08], armor);
    }
    // Back-mounted blade and a small floating sigil.
    const blade = new THREE.Mesh(new THREE.ConeGeometry(.1, 1.25, 6), mat('#c8d5e9', .85, .2));
    blade.position.set(.72, .32, -.3); blade.rotation.z = -.35; avatar.add(blade);
    cylinder('sword-grip', .045, .045, .34, [.72, -.38, -.3], gold, -.35);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, .018, 8, 64), mat('#8c75e8', .55, .4));
    ring.rotation.x = Math.PI / 2; ring.position.y = -1.18; ring.scale.set(1, .62, 1); avatar.add(ring);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.86, 1.02, .18, 40), mat('#262344', .5, .35));
    base.position.y = -1.27; avatar.add(base);
    const baseTrim = new THREE.Mesh(new THREE.TorusGeometry(.92, .035, 8, 40), gold);
    baseTrim.rotation.x = Math.PI / 2; baseTrim.position.y = -1.17; avatar.add(baseTrim);
    avatar.rotation.y = -.28;
    let dragging = false;
    let lastX = 0;
    const down = (event: PointerEvent) => { dragging = true; lastX = event.clientX; renderer.domElement.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => { if (!dragging) return; avatar.rotation.y += (event.clientX - lastX) * .012; lastX = event.clientX; renderer.render(scene, camera); };
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', up);
    const resize = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return;
      camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight); renderer.render(scene, camera);
    });
    resize.observe(el);
    renderer.render(scene, camera);
    return () => {
      resize.disconnect();
      renderer.domElement.removeEventListener('pointerdown', down);
      renderer.domElement.removeEventListener('pointermove', move);
      renderer.domElement.removeEventListener('pointerup', up);
      renderer.domElement.removeEventListener('pointercancel', up);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => material.dispose()); }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [look]);
  return <div ref={host} className="h-[330px] w-full touch-pan-y sm:h-[390px]" aria-label="Interactive 3D character preview" />;
}

export default function AvatarForge({ value, onSave }: { value: string; onSave: (avatar: string) => void }) {
  const [look, setLook] = useState<AvatarLook>(() => readLook(value));
  useEffect(() => setLook(readLook(value)), [value]);
  const update = (key: keyof AvatarLook, next: string) => setLook((current) => ({ ...current, [key]: next }));
  const saveAvatar = () => onSave('qb3d:' + JSON.stringify(look));
  return (
    <section className="mt-5 overflow-hidden rounded-2xl border border-gold/30 bg-[#100f2b]">
      <div className="border-b border-white/10 px-4 py-3">
        <p className="text-xs font-extrabold uppercase tracking-[.2em] text-gold">Character Forge · 3D</p>
        <h3 className="mt-1 text-xl font-bold text-white">Shape your legend</h3>
        <p className="mt-1 text-sm text-mute">Drag the character to rotate. Choose your look, then save it as your Academy avatar.</p>
      </div>
      <div className="bg-[radial-gradient(ellipse_at_50%_60%,rgba(116,87,245,.22),transparent_65%)]">
        <AvatarScene look={look} />
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-mute">Skin tone</p>
          <div className="flex flex-wrap gap-2">{SKINS.map((x) => <button key={x.value} type="button" aria-label={x.label + ' skin tone'} title={x.label} onClick={() => update('skin', x.value)} className={`h-9 w-9 rounded-full border-2 ${look.skin === x.value ? 'border-gold ring-2 ring-gold/30' : 'border-white/20'}`} style={{ background: x.value }} />)}</div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-mute">Hair colour</p>
          <div className="flex flex-wrap gap-2">{HAIRS.map((x) => <button key={x.value} type="button" aria-label={x.label + ' hair'} title={x.label} onClick={() => update('hair', x.value)} className={`h-9 w-9 rounded-full border-2 ${look.hair === x.value ? 'border-gold ring-2 ring-gold/30' : 'border-white/20'}`} style={{ background: x.value }} />)}</div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-mute">Armour</p>
          <div className="flex flex-wrap gap-2">{ARMORS.map((x) => <button key={x.value} type="button" aria-label={x.label + ' armour'} title={x.label} onClick={() => update('armor', x.value)} className={`h-9 w-9 rounded-full border-2 ${look.armor === x.value ? 'border-gold ring-2 ring-gold/30' : 'border-white/20'}`} style={{ background: x.value }} />)}</div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-mute">Head style</p>
          <div className="flex flex-wrap gap-2">{([{ id: 'crown', label: 'Crown' }, { id: 'short', label: 'Short' }, { id: 'horns', label: 'Horns' }] as const).map((x) => <button key={x.id} type="button" onClick={() => update('hairStyle', x.id)} className={`rounded-lg border px-3 py-2 text-sm ${look.hairStyle === x.id ? 'border-gold bg-gold/15 text-gold' : 'border-white/15 text-mute'}`}>{x.label}</button>)}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-4">
        <span className="text-xs text-mute">Your saved look syncs with your Academy profile.</span>
        <button type="button" onClick={saveAvatar} className="btn">Save 3D avatar</button>
      </div>
    </section>
  );
}
