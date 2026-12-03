'use strict';
/* ==========================================================
   3D Computer Explorer — Class 10 Science Exhibition
   Pure vanilla JS. Uses Three.js (WebGL) when available and
   falls back to a built-in CSS 3D rig so it ALWAYS works.
   ========================================================== */

/* ---------- 1. Helpers & constants ---------- */
const STORE_KEY = 'pcExplorerData_v1', ADMIN_KEY = 'pcExplorerAdmin_v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const CATS = {compute: 'Compute & Graphics', memory: 'Memory & Storage', power: 'Power & Chassis'};

/* ---------- 2. Hardware knowledge base ---------- */
const PARTS = [
  {id: 'cpu', name: 'CPU (Processor)', short: 'CPU', cat: 'compute', icon: 'CPU', role: 'The brain that runs instructions',
   summary: 'The CPU is the computer’s brain. It reads instructions from memory, works out what they mean and carries them out — billions of times every second.',
   analogy: 'Brain', specs: [['Architecture', 'x86-64 multi-core'], ['Clock speed', '3.0 – 5.5 GHz'], ['Cores / Threads', '6–16 / 12–24'], ['Cache', 'L1 / L2 / L3 (to 32 MB)'], ['Socket', 'LGA1700 / AM5'], ['Power (TDP)', '65 – 125 W']],
   steps: ['Fetch the next instruction from RAM.', 'Decode what the instruction means.', 'Execute it using the cores and ALU.', 'Store the result and repeat — billions of times a second.']},
  {id: 'ram', name: 'RAM (Memory Modules)', short: 'RAM', cat: 'memory', icon: 'RAM', role: 'Fast short-term working memory',
   summary: 'RAM holds the programs and data you are using right now. It is much faster than storage, but it forgets everything when the power goes off.',
   analogy: 'Short-Term Desk', specs: [['Type', 'DDR4 / DDR5'], ['Capacity', '8 – 32 GB'], ['Speed', '3200 – 6000 MT/s'], ['Volatility', 'Volatile (loses data)'], ['Latency', 'Nanoseconds'], ['Form', 'DIMM, 288-pin']],
   steps: ['The OS copies the program from the SSD into RAM.', 'The CPU reads and writes RAM thousands of times faster than storage.', 'Closing the app frees the space for something else.', 'Power off — every bit in RAM disappears.']},
  {id: 'gpu', name: 'GPU (Graphics Card)', short: 'GPU', cat: 'compute', icon: 'GPU', role: 'Draws images, video and 3D scenes',
   summary: 'The GPU has thousands of tiny cores that work in parallel, which makes it perfect for drawing pixels, playing video and running 3D games.',
   analogy: 'Visual Studio', specs: [['Cores', 'Thousands of shader cores'], ['VRAM', 'GDDR6, 8 – 16 GB'], ['Interface', 'PCIe 4.0 x16'], ['Outputs', 'HDMI / DisplayPort'], ['Power', '75 – 300 W'], ['Cooling', 'Heatsink + 2–3 fans']],
   steps: ['The CPU sends drawing commands to the GPU.', 'Thousands of cores calculate colour and light for every pixel.', 'Finished frames wait in fast VRAM.', 'The frame goes out to your monitor, 60+ times a second.']},
  {id: 'mobo', name: 'Motherboard (Main PCB)', short: 'Motherboard', cat: 'compute', icon: 'MB', role: 'Connects every part together',
   summary: 'The motherboard is the main circuit board. Its copper traces and chipset carry power and data between the CPU, memory, storage and cards.',
   analogy: 'Nervous System', specs: [['Form factor', 'ATX / micro-ATX'], ['Chipset', 'Platform controller'], ['Slots', 'CPU, RAM, PCIe, M.2'], ['Buses', 'PCIe, SATA, USB'], ['Firmware', 'UEFI / BIOS chip'], ['Power input', '24-pin ATX']],
   steps: ['Power arrives from the PSU through the 24-pin connector.', 'Voltage regulators give the CPU clean power.', 'Copper traces carry data between all parts.', 'The chipset manages USB, SATA and other ports.']},
  {id: 'ssd', name: 'SSD / NVMe Storage', short: 'SSD', cat: 'memory', icon: 'SSD', role: 'Fast long-term storage',
   summary: 'An SSD stores your operating system, apps and files on flash memory chips with no moving parts. Data stays safe even when the power is off.',
   analogy: 'Long-Term Cabinet', specs: [['Type', 'NAND flash'], ['Interface', 'NVMe PCIe 4.0 x4'], ['Read speed', 'Up to 7,000 MB/s'], ['Capacity', '256 GB – 4 TB'], ['Volatility', 'Non-volatile'], ['Form', 'M.2 2280 stick']],
   steps: ['The controller receives a read or write request.', 'Flash cells store data as electric charge.', 'Data travels over the NVMe bus to RAM.', 'Nothing spins, so it is fast and silent.']},
  {id: 'psu', name: 'PSU (Power Supply Unit)', short: 'PSU', cat: 'power', icon: 'PSU', role: 'Powers the whole computer',
   summary: 'The PSU converts mains AC electricity from the wall into the low-voltage DC power that every component needs, and delivers it through cables.',
   analogy: 'Heart / Power Grid', specs: [['Input', '100 – 240 V AC'], ['Rails', '+12 V, +5 V, +3.3 V'], ['Wattage', '450 – 850 W'], ['Efficiency', '80 PLUS Bronze–Gold'], ['Connectors', '24-pin, 8-pin, PCIe'], ['Protection', 'OVP, OCP, short-circuit']],
   steps: ['Wall AC enters the PSU.', 'A transformer and rectifier turn it into DC.', 'Steady 12 V, 5 V and 3.3 V rails are produced.', 'Cables carry power to the board, GPU and drives.']},
  {id: 'cooling', name: 'Cooling Fans / Airflow', short: 'Cooling', cat: 'power', icon: 'FAN', role: 'Moves heat out of the case',
   summary: 'Fans push cool air in and hot air out. Without cooling, the CPU and GPU would overheat and slow themselves down to protect the chip.',
   analogy: 'Lungs / Air Conditioner', specs: [['Fan size', '80 – 140 mm'], ['Speed', '600 – 2000 RPM'], ['Airflow', 'Up to 80 CFM'], ['Control', 'PWM 4-pin'], ['Noise', '20 – 35 dBA'], ['Layout', 'Front intake, rear exhaust']],
   steps: ['Intake fans pull cool air into the case.', 'The CPU heatsink absorbs heat from the chip.', 'The fan blows air across the metal fins.', 'Exhaust fans push the hot air out.']}
];

/* 3D model definition shared by both renderers.
   Coordinates: x = right, y = toward the viewer (floor depth), z = up (height).
   [part, kind, x, y, zBase, w, d, h, colour, glow]  (fan: w = diameter) */
const PRIMS = [
  ['mobo','box',0,0,0,420,320,8,'#0d3b2e',0],
  ['mobo','box',120,-10,8,46,46,6,'#334155',0], ['mobo','box',120,-10,14,36,36,5,'#64748b',0],
  ['mobo','box',-140,-75,8,22,14,18,'#1f2937',0], ['mobo','box',-140,-50,8,22,14,18,'#1f2937',0], ['mobo','box',-140,-25,8,22,14,18,'#1f2937',0],
  ['mobo','box',-185,-110,8,36,70,34,'#475569',0], ['mobo','box',-20,85,8,250,12,6,'#111827',0], ['mobo','box',192,-55,8,14,64,20,'#e5e7eb',0],
  ['mobo','box',-120,20,8,10,10,12,'#d97706',0], ['mobo','box',-100,20,8,10,10,12,'#d97706',0], ['mobo','box',-80,20,8,10,10,12,'#d97706',0],
  ['cpu','box',-60,-50,8,74,74,4,'#111827',0], ['cpu','box',-60,-50,12,60,60,8,'#cbd5e1',0], ['cpu','box',-60,-50,20,76,76,8,'#94a3b8',0],
  ['cpu','box',-90,-50,28,3,76,16,'#cbd5e1',0], ['cpu','box',-80,-50,28,3,76,16,'#cbd5e1',0], ['cpu','box',-70,-50,28,3,76,16,'#cbd5e1',0], ['cpu','box',-60,-50,28,3,76,16,'#cbd5e1',0],
  ['cpu','box',-50,-50,28,3,76,16,'#cbd5e1',0], ['cpu','box',-40,-50,28,3,76,16,'#cbd5e1',0], ['cpu','box',-30,-50,28,3,76,16,'#cbd5e1',0],
  ['cooling','box',-60,-50,44,82,82,4,'#1e293b',0], ['cooling','fan',-60,-50,48,70,0,0,'#94a3b8',0],
  ['cooling','box',165,95,8,70,70,8,'#1e293b',0], ['cooling','fan',165,95,16,58,0,0,'#94a3b8',0],
  ['ram','box',45,-50,8,8,120,46,'#7c3aed',.15], ['ram','box',62,-50,8,8,120,46,'#a855f7',.15],
  ['ram','box',45,-80,22,10,18,18,'#111827',0], ['ram','box',45,-50,22,10,18,18,'#111827',0], ['ram','box',45,-20,22,10,18,18,'#111827',0],
  ['ram','box',62,-80,22,10,18,18,'#111827',0], ['ram','box',62,-50,22,10,18,18,'#111827',0], ['ram','box',62,-20,22,10,18,18,'#111827',0],
  ['gpu','box',-20,85,22,250,66,14,'#111827',0], ['gpu','box',-20,85,36,240,62,10,'#1f2937',0], ['gpu','box',-155,85,10,8,70,50,'#94a3b8',0],
  ['gpu','fan',-80,85,46,48,0,0,'#64748b',0], ['gpu','fan',40,85,46,48,0,0,'#64748b',0],
  ['ssd','box',115,50,8,78,24,4,'#0f172a',0], ['ssd','box',100,50,12,16,18,3,'#111827',0], ['ssd','box',125,50,12,22,18,3,'#0e7490',0], ['ssd','box',118,50,15,60,20,4,'#00e5ff',.35],
  ['psu','box',110,-245,0,200,110,80,'#1f2937',0], ['psu','fan',110,-245,80,64,0,0,'#475569',0], ['psu','box',192,-138,8,8,104,8,'#facc15',.3], ['psu','box',70,-245,80,40,16,3,'#00e5ff',.4]
];
// glowing data / power traces between parts: [partA, partB, x, y, w, d]
const TRACES = [['cpu','ram',9,-50,64,3], ['cpu','gpu',-60,17,3,104], ['cpu','mobo',30,-88,180,3], ['mobo','ssd',120,-18,3,138], ['psu','mobo',192,-72,3,30]];
const EXPLODE = {mobo: [0,0,0], cpu: [0,0,34], cooling: [0,0,78], ram: [0,0,50], gpu: [0,46,58], ssd: [34,18,30], psu: [0,-70,14]};
const CENTER = {x: 0, y: -60};
function partCenter(id) {
  const ps = PRIMS.filter(p => p[0] === id); if (!ps.length) return CENTER;
  const xs = ps.map(p => p[2]), ys = ps.map(p => p[3]);
  return {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2};
}

/* ---------- 3. Saved changes (localStorage), shared state, camera ---------- */
function loadStore() {
  try { const d = JSON.parse(localStorage.getItem(STORE_KEY)); if (d && d.overrides && Array.isArray(d.custom)) return d; } catch (e) {}
  return {overrides: {}, custom: []};
}
let store = loadStore();
const saveStore = () => localStorage.setItem(STORE_KEY, JSON.stringify(store));
const isAdmin = () => localStorage.getItem(ADMIN_KEY) === '1';
const savedCount = () => Object.keys(store.overrides).length + store.custom.length;
const S = {sel: 'cpu', hover: null, explode: false, auto: !REDUCED, xray: false};   // shared stage state
const cam = {yaw: 0.55, pitch: 0.62, zoom: 1, tx: CENTER.x, ty: CENTER.y, dragging: false};
let stage = null;                                                                    // active renderer
const viewActive = () => !document.hidden && $('view-lab').classList.contains('active');

function item(id) {
  const p = PARTS.find(x => x.id === id); if (p) return {...p, ...(store.overrides[id] || {})};
  const c = store.custom.find(x => x.id === id);
  return c ? {...c, custom: true, short: c.name, icon: c.name.slice(0, 3).toUpperCase(), role: 'Custom hardware note', analogy: '', specs: [['Group', CATS[c.cat]], ['Type', 'Custom item']], steps: []} : null;
}
const allItems = () => [...PARTS.map(p => item(p.id)), ...store.custom.map(c => item(c.id))];
function toast(m) { const t = $('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400); }

/* ---------- 4. Shared stage controls (drag to orbit, wheel to zoom, hover, click) ---------- */
function attachControls(host, pick) {
  let down = null, moved = 0;
  const tip = $('tip'), place = (e, id) => {
    if (!id) { tip.hidden = true; return; }
    const r = host.getBoundingClientRect(), it = item(id); tip.hidden = false;
    tip.innerHTML = `<b>${esc(it.name)}</b>${esc(it.role)}`;
    tip.style.left = clamp(e.clientX - r.left, 0, r.width - 200) + 'px'; tip.style.top = clamp(e.clientY - r.top, 0, r.height - 60) + 'px';
  };
  host.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY}; moved = 0; try { host.setPointerCapture(e.pointerId); } catch (x) {} });
  host.addEventListener('pointermove', e => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6) { cam.yaw -= dx * 0.008; cam.pitch = clamp(cam.pitch + dy * 0.006, 0.2, 1.4); cam.dragging = true; host.classList.add('drag'); tip.hidden = true; S.hover = null; }
      down.x = e.clientX; down.y = e.clientY;
    } else {
      const id = pick(e.clientX, e.clientY); S.hover = id; host.classList.toggle('pointer', !!id); place(e, id);
    }
  });
  const end = e => { if (down && moved <= 6) { const id = pick(e.clientX, e.clientY); if (id) selectPart(id); } down = null; cam.dragging = false; host.classList.remove('drag'); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('pointerleave', () => { if (!down) { S.hover = null; tip.hidden = true; host.classList.remove('pointer'); } });
  host.addEventListener('wheel', e => { e.preventDefault(); cam.zoom = clamp(cam.zoom * (1 - e.deltaY * 0.0012), 0.6, 2.4); }, {passive: false});
}
// shared per-frame camera logic: auto-rotate + smooth focus on the selected part
function stepCamera(dt) {
  if (S.auto && !cam.dragging) cam.yaw += (REDUCED ? 0.1 : 0.32) * dt;
  const c = S.sel && PARTS.some(p => p.id === S.sel) ? partCenter(S.sel) : CENTER, f = S.sel ? 0.45 : 0;
  const gx = CENTER.x + (c.x - CENTER.x) * f, gy = CENTER.y + (c.y - CENTER.y) * f;
  cam.tx += (gx - cam.tx) * 0.07; cam.ty += (gy - cam.ty) * 0.07;
}
function hudText(engine, fps) {
  const it = S.sel ? item(S.sel) : null;
  return `<b>ENGINE</b> ${engine}<br><b>FPS</b> ${fps}<br><b>SELECTED</b> ${it ? esc(it.short) : '—'} &nbsp; <b>MODE</b> ${S.explode ? 'EXPLODED' : 'ASSEMBLED'}${S.xray ? ' • X-RAY' : ''}`;
}

/* ---------- 5a. Renderer: Three.js WebGL ---------- */
function createThreeStage(host) {
  if (typeof THREE === 'undefined') throw new Error('Three.js not loaded');
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0x000000, 0);
  host.innerHTML = ''; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 1, 5000);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(220, 420, 260); scene.add(dl);
  const pl = new THREE.PointLight(0x00e5ff, 0.8, 1000); pl.position.set(-120, 240, -60); scene.add(pl);
  const grid = new THREE.GridHelper(1200, 24, 0x0e7490, 0x14213a); grid.position.y = -2; scene.add(grid);
  const groups = {}, meshes = [], fans = [], traces = [];
  PARTS.forEach(p => { groups[p.id] = new THREE.Group(); scene.add(groups[p.id]); });
  const mat = (c, g) => new THREE.MeshStandardMaterial({color: c, roughness: 0.55, metalness: 0.35, emissive: g ? c : '#000000', emissiveIntensity: g || 0});
  const tag = (m, part, c, g) => { m.userData = {part, baseColor: c, glow: g, key: ''}; meshes.push(m); return m; };
  PRIMS.forEach(([part, kind, x, y, z, w, d, h, c, g]) => {
    const grp = groups[part];
    if (kind === 'box') { const m = tag(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, g)), part, c, g); m.position.set(x, z + h / 2, y); grp.add(m); }
    else {
      const ring = tag(new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 3, 28), mat('#0b1220', 0)), part, '#0b1220', 0); ring.position.set(x, z + 1.5, y); grp.add(ring);
      const spin = new THREE.Group(); spin.position.set(x, z + 4, y);
      for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; const b = tag(new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 1.6, w * 0.17), mat(c, 0)), part, c, 0); b.position.x = w * 0.22; arm.add(b); spin.add(arm); }
      grp.add(spin); fans.push({spin, part});
    }
  });
  TRACES.forEach(([a, b, x, y, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), new THREE.MeshBasicMaterial({color: 0x0e7490, transparent: true, opacity: 0.4})); m.position.set(x, 8.8, y); m.userData.links = [a, b]; scene.add(m); traces.push(m); });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (cx, cy) => { const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(meshes, false)[0]; return h ? h.object.userData.part : null; };
  attachControls(host, pick);
  const resize = () => { const w = host.clientWidth || 600, h = host.clientHeight || 420; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  resize(); window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(host);
  let last = performance.now(), acc = 0, frames = 0, fps = 60, raf = 0, dead = false;
  function step(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    if (!viewActive()) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; frames++; if (acc > 0.6) { fps = Math.round(frames / acc); acc = 0; frames = 0; $('hud').innerHTML = hudText('Three.js • WebGL', fps); }
    stepCamera(dt);
    const r = 780 / cam.zoom, cp = Math.cos(cam.pitch);
    camera.position.set(cam.tx + r * cp * Math.sin(cam.yaw), 20 + r * Math.sin(cam.pitch), cam.ty + r * cp * Math.cos(cam.yaw)); camera.lookAt(cam.tx, 14, cam.ty);
    PARTS.forEach(p => {   // smooth explode + lift of the selected / hovered part
      const g = groups[p.id], ex = S.explode ? EXPLODE[p.id] : [0, 0, 0], lift = S.sel === p.id ? 10 : S.hover === p.id ? 4 : 0;
      g.position.x += (ex[0] - g.position.x) * 0.1; g.position.y += (ex[2] + lift - g.position.y) * 0.1; g.position.z += (ex[1] - g.position.z) * 0.1;
    });
    meshes.forEach(m => {  // repaint only when something changed
      const id = m.userData.part, on = S.sel === id, hv = S.hover === id, key = `${on}${hv}${S.xray}`; if (m.userData.key === key) return; m.userData.key = key; const mt = m.material;
      if (on || hv) { mt.emissive.set(0x00e5ff); mt.emissiveIntensity = on ? 0.45 : 0.25; } else { mt.emissive.set(m.userData.glow ? m.userData.baseColor : 0x000000); mt.emissiveIntensity = m.userData.glow || 0; }
      mt.wireframe = S.xray && !on; mt.transparent = S.xray; mt.opacity = S.xray ? (on ? 1 : 0.6) : 1;
    });
    fans.forEach(f => { f.spin.rotation.y += dt * (REDUCED ? 1 : (S.sel === f.part ? 16 : 9)); });
    const pulse = 0.65 + 0.35 * Math.sin(now / 160);
    traces.forEach(t => { const lit = S.sel && (S.sel === 'mobo' || t.userData.links.includes(S.sel)); t.material.color.set(lit ? 0x00e5ff : 0x0e7490); t.material.opacity = lit ? pulse : 0.4; });
    renderer.render(scene, camera);
  }
  function frame(now) {
    try { step(now); }
    catch (err) { console.error('Three.js stage failed, switching to CSS 3D rig:', err); dead = true; cancelAnimationFrame(raf); setTimeout(() => { try { stage.destroy(); } catch (x) {} stage = createCssStage($('stage')); renderFooter(); }, 0); }
  }
  raf = requestAnimationFrame(frame);
  return {kind: 'three', destroy() { dead = true; cancelAnimationFrame(raf); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement); }};
}

/* ---------- 5b. Renderer: CSS 3D fallback rig (no WebGL / no CDN needed) ---------- */
function createCssStage(host) {
  host.innerHTML = '<div class="scene"><div class="rig"></div></div>';
  const rig = host.querySelector('.rig'), wraps = {}, shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); return `rgb(${Math.round((n >> 16 & 255) * f)},${Math.round((n >> 8 & 255) * f)},${Math.round((n & 255) * f)})`; };
  const mk = (cls, css, parent) => { const e = document.createElement('div'); e.className = cls; e.style.cssText = css; parent.appendChild(e); return e; };
  PARTS.forEach(p => { const w = document.createElement('div'); w.className = 'cpart'; w.dataset.part = p.id; rig.appendChild(w); wraps[p.id] = {el: w, cur: [0, 0, 0], key: ''}; });
  PRIMS.forEach(([part, kind, x, y, z, w, d, h, c, g]) => {
    const parent = wraps[part].el;
    if (kind === 'box') {
      const b = mk('cbox', `left:${x - w / 2}px;top:${y - d / 2}px;width:${w}px;height:${d}px;transform:translateZ(${z}px)`, parent), glow = g ? `box-shadow:0 0 ${Math.round(g * 40)}px ${c};` : '';
      mk('cface', `left:0;top:0;width:${w}px;height:${d}px;transform:translateZ(${h}px);background:${shade(c, 1)};${glow}`, b);
      mk('cface', `left:0;top:${d}px;width:${w}px;height:${h}px;transform-origin:top;transform:rotateX(90deg);background:${shade(c, 0.74)}`, b);
      mk('cface', `left:0;top:0;width:${w}px;height:${h}px;transform-origin:top;transform:rotateX(90deg);background:${shade(c, 0.6)}`, b);
      mk('cface', `left:0;top:0;width:${h}px;height:${d}px;transform-origin:left;transform:rotateY(-90deg);background:${shade(c, 0.66)}`, b);
      mk('cface', `left:${w}px;top:0;width:${h}px;height:${d}px;transform-origin:left;transform:rotateY(-90deg);background:${shade(c, 0.52)}`, b);
    } else {
      const f = mk('cfan', `left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;transform:translateZ(${z + 2}px)`, parent);
      mk('ring', '', f); const bl = mk('blades', '', f); for (let i = 0; i < 4; i++) bl.appendChild(document.createElement('i')); bl.style.setProperty('--c', c);
    }
  });
  const traceEls = TRACES.map(([a, b, x, y, w, d]) => { const t = mk('ctrace', `left:${x - w / 2}px;top:${y - d / 2}px;width:${w}px;height:${d}px;transform:translateZ(8.6px)`, rig); t.dataset.links = a + ',' + b; return t; });
  const pick = (cx, cy) => { const el = document.elementFromPoint(cx, cy), p = el && el.closest ? el.closest('.cpart') : null; return p ? p.dataset.part : null; };
  attachControls(host, pick);
  let last = performance.now(), acc = 0, frames = 0, fps = 60, raf = 0, dead = false, xr = null;
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    if (!viewActive()) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; frames++; if (acc > 0.6) { fps = Math.round(frames / acc); acc = 0; frames = 0; $('hud').innerHTML = hudText('CSS 3D rig (fallback)', fps); }
    stepCamera(dt);
    const s = Math.min(host.clientWidth / 760, host.clientHeight / 560) * cam.zoom * 1.05, tilt = 90 - cam.pitch * 180 / Math.PI;
    rig.style.transform = `scale(${s.toFixed(3)}) rotateX(${tilt.toFixed(2)}deg) rotateZ(${(cam.yaw * 180 / Math.PI).toFixed(2)}deg) translate3d(${(-cam.tx).toFixed(1)}px,${(-cam.ty).toFixed(1)}px,0)`;
    PARTS.forEach(p => {
      const w = wraps[p.id], ex = S.explode ? EXPLODE[p.id] : [0, 0, 0], lift = S.sel === p.id ? 10 : S.hover === p.id ? 4 : 0, tg = [ex[0], ex[1], ex[2] + lift];
      for (let i = 0; i < 3; i++) w.cur[i] += (tg[i] - w.cur[i]) * 0.1;
      const key = w.cur.map(v => v.toFixed(1)).join(','); if (key !== w.key) { w.key = key; w.el.style.transform = `translate3d(${w.cur[0]}px,${w.cur[1]}px,${w.cur[2]}px)`; }
      w.el.classList.toggle('sel', S.sel === p.id); w.el.classList.toggle('hov', S.hover === p.id);
    });
    if (xr !== S.xray) { xr = S.xray; host.classList.toggle('xray', xr); }
    traceEls.forEach(t => { const l = t.dataset.links.split(','); t.classList.toggle('glow', !!S.sel && (S.sel === 'mobo' || l.includes(S.sel))); });
  }
  raf = requestAnimationFrame(frame);
  return {kind: 'css', destroy() { dead = true; cancelAnimationFrame(raf); host.innerHTML = ''; }};
}
function createStage() {
  const host = $('stage');
  try { stage = createThreeStage(host); }
  catch (e) { try { if (stage) stage.destroy(); } catch (x) {} stage = createCssStage(host); }
  $('hud').innerHTML = hudText(stage.kind === 'three' ? 'Three.js • WebGL' : 'CSS 3D rig (fallback)', 60);
}

/* ---------- 6. Selection, toggles & the inspector ---------- */
function selectPart(id) { S.sel = id; syncUI(); }
function setExplode(v) { S.explode = v; syncUI(); }
function setAuto(v) { S.auto = v; syncUI(); }
function setXray(v) { S.xray = v; syncUI(); }
function resetView() { cam.yaw = 0.55; cam.pitch = 0.62; cam.zoom = 1; S.explode = false; S.xray = false; syncUI(); toast('View reset'); }
function renderChips() {
  $('partChips').innerHTML = PARTS.map(p => `<button class="chip ${S.sel === p.id ? 'active' : ''}" data-id="${p.id}">${esc(p.short)}</button>`).join('');
}
function renderInspector() {
  const it = S.sel && item(S.sel); if (!it) { $('inspector').innerHTML = '<h2>Select a part</h2><p class="sum">Click any component on the stage.</p>'; return; }
  const idx = PARTS.findIndex(p => p.id === it.id);
  $('inspector').innerHTML = `<span class="cat-badge cat-${it.cat}">${CATS[it.cat].toUpperCase()}</span><h2>${esc(it.name)}</h2>
    <p class="sum">${esc(it.summary)}</p>
    ${it.analogy ? `<div class="analogy"><span>Think of it as:</span><b>${esc(it.analogy)}</b></div>` : ''}
    ${it.note ? `<div class="note"><b>Presenter note:</b> ${esc(it.note)}</div>` : ''}
    <div class="specs">${it.specs.map(s => `<div class="spec"><small>${esc(s[0])}</small><span>${esc(s[1])}</span></div>`).join('')}</div>
    ${it.steps.length ? `<h4>How it works, step by step</h4><ol class="steps">${it.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
    <div class="nav-pn"><button class="sbtn" data-nav="-1">&larr; Previous</button><button class="sbtn" data-nav="1">Next &rarr;</button></div>`;
  $('inspector').dataset.idx = idx;
}
$('inspector').addEventListener('click', e => {
  const b = e.target.closest('[data-nav]'); if (!b) return;
  const i = PARTS.findIndex(p => p.id === S.sel), n = (i < 0 ? 0 : i + +b.dataset.nav + PARTS.length) % PARTS.length; selectPart(PARTS[n].id);
});
$('partChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) selectPart(b.dataset.id); });
function syncUI() {
  renderChips(); renderInspector();
  [['bExplode', 'navExplode', S.explode], ['bAuto', 'navAuto', S.auto]].forEach(([a, b, v]) => { $(a).setAttribute('aria-pressed', v); $(b).setAttribute('aria-pressed', v); });
  $('bXray').setAttribute('aria-pressed', S.xray);
}
$('bReset').onclick = resetView;
$('bExplode').onclick = $('navExplode').onclick = () => setExplode(!S.explode);
$('bAuto').onclick = $('navAuto').onclick = () => setAuto(!S.auto);
$('bXray').onclick = () => setXray(!S.xray);

/* ---------- 7. Components directory ---------- */
let compFilter = 'all', compQuery = '';
function renderComponents() {
  const f = [['all', 'All'], ['compute', 'Compute & Graphics'], ['memory', 'Memory & Storage'], ['power', 'Power & Chassis']];
  $('compPills').innerHTML = f.map(x => `<button class="${compFilter === x[0] ? 'active' : ''}" data-f="${x[0]}">${x[1]}</button>`).join('');
  const q = compQuery.toLowerCase().trim();
  const list = allItems().filter(i => (compFilter === 'all' || i.cat === compFilter) && (!q || (i.name + ' ' + i.summary + ' ' + i.analogy + ' ' + i.role).toLowerCase().includes(q)));
  $('compGrid').innerHTML = list.map(i => `<article class="ccard ${i.cat}" data-id="${i.id}"><div class="cicon">${esc(i.icon)}</div><h3>${esc(i.name)}</h3><span class="cat-badge cat-${i.cat}">${CATS[i.cat]}</span><p>${esc(i.summary)}</p><span class="go">Inspect in 3D Lab &rarr;</span></article>`).join('') || '<div class="empty">No hardware matches your search yet.</div>';
}
$('compPills').onclick = e => { const b = e.target.closest('button'); if (b) { compFilter = b.dataset.f; renderComponents(); } };
$('compSearch').oninput = e => { compQuery = e.target.value; renderComponents(); };
$('compGrid').onclick = e => { const c = e.target.closest('.ccard'); if (c) { selectPart(c.dataset.id); location.hash = '#lab'; } };

/* ---------- 8. Data & boot flow visualizer ---------- */
const FLOW_NODES = [['psu', 'PSU', 'Power'], ['ssd', 'SSD', 'Storage'], ['ram', 'RAM', 'Memory'], ['cpu', 'CPU', 'Processor'], ['gpu', 'GPU', 'Graphics']];
const SCEN = {
  app: [
    {n: 0, t: 'Power the rails', d: 'The PSU turns wall AC into steady +12 V, +5 V and +3.3 V DC and feeds every part through the motherboard.'},
    {n: 1, t: 'Load the program', d: 'You double-click an app. The storage controller reads the program files from the SSD over the NVMe bus.'},
    {n: 2, t: 'Copy into working memory', d: 'The files are copied into RAM — the fast short-term desk — so the CPU can reach them in nanoseconds.'},
    {n: 3, t: 'Fetch – Decode – Execute', d: 'The CPU fetches instructions from RAM, decodes them, executes them and writes results back, billions of times a second.'},
    {n: 4, t: 'Render the frame', d: 'The CPU sends drawing commands to the GPU, which calculates millions of pixels and sends the finished frame to the screen.'}],
  boot: [
    {n: 0, t: 'Power good', d: 'Press the power button: the PSU powers up its rails and sends a “power good” signal to the motherboard.'},
    {n: 3, t: 'Run the firmware', d: 'The CPU wakes up and runs the UEFI firmware stored on a chip on the motherboard to test and set up the hardware.'},
    {n: 1, t: 'Find the boot loader', d: 'The firmware looks on the SSD for the boot loader that knows how to start the operating system.'},
    {n: 2, t: 'Load the operating system', d: 'The OS kernel and drivers are copied from the SSD into RAM, and the CPU starts running them.'},
    {n: 4, t: 'Show the desktop', d: 'The GPU draws the login screen and desktop and sends the picture to the monitor. The computer is ready!'}]
};
const fl = {scen: 'app', i: -1, timer: null};
function renderFlow() {
  const steps = SCEN[fl.scen], cur = fl.i >= 0 ? steps[fl.i] : null, seen = new Set(steps.slice(0, Math.max(0, fl.i)).map(s => s.n));
  $('flow').innerHTML = FLOW_NODES.map((n, k) => `<div class="fnode ${cur && cur.n === k ? 'on' : seen.has(k) ? 'done' : ''}" data-id="${n[0]}"><div class="box">${n[1]}</div><b>${n[1]}</b><small>${n[2]}</small></div>`).join('') + `<div class="packet" style="left:${cur ? 9 + cur.n * 20.5 : 9}%"></div>`;
  $('flowInfo').innerHTML = cur ? `<h4>Step ${fl.i + 1} of ${steps.length}: ${esc(cur.t)}</h4><p>${esc(cur.d)}</p><a href="#lab" class="go" style="color:var(--cyan);font-weight:700" data-inspect="${FLOW_NODES[cur.n][0]}">Inspect ${FLOW_NODES[cur.n][1]} in 3D Lab &rarr;</a>` : '<h4>Ready</h4><p>Press <b>Play</b> to animate the whole task, or <b>Step</b> to go one stage at a time.</p>';
  $('fPlay').textContent = fl.timer ? 'Pause' : 'Play';
}
function flowAdvance() { const n = SCEN[fl.scen].length; if (fl.i >= n - 1) { flowStop(); return; } fl.i++; renderFlow(); }
function flowStop() { clearInterval(fl.timer); fl.timer = null; renderFlow(); }
$('fPlay').onclick = () => { if (fl.timer) return flowStop(); if (fl.i >= SCEN[fl.scen].length - 1) fl.i = -1; flowAdvance(); fl.timer = setInterval(flowAdvance, 2600); renderFlow(); };
$('fStep').onclick = () => { flowStop(); if (fl.i >= SCEN[fl.scen].length - 1) fl.i = -1; flowAdvance(); };
$('fReset').onclick = () => { flowStop(); fl.i = -1; renderFlow(); };
$('flowScenario').onchange = e => { flowStop(); fl.scen = e.target.value; fl.i = -1; renderFlow(); };
$('view-data-flow').addEventListener('click', e => { const a = e.target.closest('[data-inspect]'), n = e.target.closest('.fnode'); if (a) selectPart(a.dataset.inspect); else if (n) { selectPart(n.dataset.id); location.hash = '#lab'; } });

/* ---------- 9. Admin editor ---------- */
$('loginForm').onsubmit = e => {
  e.preventDefault();
  if ($('lUser').value.trim() === 'admin' && $('lPass').value === 'pc123') { localStorage.setItem(ADMIN_KEY, '1'); $('lErr').textContent = ''; $('lPass').value = ''; renderAdmin(); toast('Admin mode unlocked'); }
  else $('lErr').textContent = 'Incorrect username or password.';
};
$('logoutBtn').onclick = () => { localStorage.removeItem(ADMIN_KEY); renderAdmin(); toast('Logged out'); };
function loadEditFields() { const it = item($('eSel').value); if (it) { $('eSum').value = it.summary; $('eNote').value = it.note || ''; } }
function renderAdmin() {
  $('loginView').hidden = isAdmin(); $('editView').hidden = !isAdmin();
  const a = $('adminPill'); a.textContent = isAdmin() ? 'Admin Active' : 'Admin Login'; a.classList.toggle('on', isAdmin());
  const keep = $('eSel').value; $('eSel').innerHTML = allItems().map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join(''); if (keep && item(keep)) $('eSel').value = keep; loadEditFields();
  $('customList').innerHTML = store.custom.map(c => `<div class="cust"><div><b>${esc(c.name)}</b><small>${CATS[c.cat]}</small></div><button class="sbtn danger" data-del="${c.id}">Delete</button></div>`).join('');
  renderFooter();
}
$('eSel').onchange = loadEditFields;
$('editForm').onsubmit = e => {
  e.preventDefault(); const id = $('eSel').value, sum = $('eSum').value.trim(), note = $('eNote').value.trim(), c = store.custom.find(x => x.id === id);
  if (c) { c.summary = sum; c.note = note; } else store.overrides[id] = {summary: sum, note};
  saveStore(); refreshAll(); toast('Saved to this browser');
};
$('eReset').onclick = () => { const id = $('eSel').value; delete store.overrides[id]; saveStore(); refreshAll(); toast('Part reset to default'); };
$('addForm').onsubmit = e => {
  e.preventDefault(); store.custom.push({id: 'c_' + uid(), name: $('aName').value.trim(), cat: $('aCat').value, summary: $('aSum').value.trim(), note: $('aNote').value.trim()});
  saveStore(); $('addForm').reset(); refreshAll(); toast('Custom hardware item added');
};
$('customList').onclick = e => { const b = e.target.closest('[data-del]'); if (b) { store.custom = store.custom.filter(c => c.id !== b.dataset.del); if (S.sel === b.dataset.del) S.sel = 'cpu'; saveStore(); refreshAll(); toast('Item deleted'); } };
$('resetAll').onclick = () => { if (confirm('Clear all saved hardware changes and restore defaults?')) { store = {overrides: {}, custom: []}; saveStore(); if (!item(S.sel)) S.sel = 'cpu'; refreshAll(); toast('Defaults restored'); } };

/* ---------- 10. Judge Hardware Check (mini quiz) ---------- */
const CLUES = [['Loses all its data when the power turns off', 'ram'], ['Draws images, video and 3D game scenes', 'gpu'], ['Turns wall AC power into DC for every part', 'psu'], ['Stores your files long-term with no moving parts', 'ssd'], ['The “brain” that executes instructions', 'cpu'], ['The main circuit board that connects everything', 'mobo'], ['Moves hot air out of the case', 'cooling']];
const quiz = {qs: [], i: 0, score: 0, answered: false};
function startQuiz() { quiz.qs = [...CLUES].sort(() => Math.random() - 0.5).slice(0, 4); quiz.i = 0; quiz.score = 0; quiz.answered = false; renderQuiz(); }
function renderQuiz() {
  const box = $('quizBox');
  if (quiz.i >= quiz.qs.length) {
    const pct = quiz.score / quiz.qs.length; box.innerHTML = `<h2>Judge Hardware Check</h2><div class="score">${quiz.score} / ${quiz.qs.length}</div><p class="qfb" style="text-align:center">${pct === 1 ? 'Perfect score — hardware master!' : pct >= 0.5 ? 'Nice work! A little more exploring and you will ace it.' : 'Good try! Explore the 3D Lab and try again.'}</p><button class="cta full" id="qAgain">Try Again</button>`; return;
  }
  const q = quiz.qs[quiz.i];
  box.innerHTML = `<h2>Judge Hardware Check</h2><div class="q-top"><span>QUESTION ${quiz.i + 1} / ${quiz.qs.length}</span><span>SCORE ${quiz.score}</span></div><div class="clue">${esc(q[0])}</div><div class="qopts">${PARTS.map(p => `<button class="qopt" data-a="${p.id}">${esc(p.short)}</button>`).join('')}</div><div class="qfb" id="qfb">Which part matches this clue?</div>`;
}
$('quizBox').addEventListener('click', e => {
  if (e.target.id === 'qAgain') return startQuiz();
  const b = e.target.closest('.qopt'); if (!b || quiz.answered) return; quiz.answered = true;
  const q = quiz.qs[quiz.i], ok = b.dataset.a === q[1]; if (ok) quiz.score++;
  b.classList.add(ok ? 'right' : 'wrong'); document.querySelectorAll('.qopt').forEach(x => { x.disabled = true; if (x.dataset.a === q[1]) x.classList.add('right'); });
  const right = item(q[1]); $('qfb').innerHTML = (ok ? '<b style="color:var(--green)">Correct!</b> ' : '<b style="color:var(--red)">Not quite.</b> ') + esc(right.name) + ' — ' + esc(right.role) + '. <button class="sbtn" id="qNext">' + (quiz.i === quiz.qs.length - 1 ? 'See score' : 'Next question') + '</button>';
});
$('quizBox').addEventListener('click', e => { if (e.target.id === 'qNext') { quiz.i++; quiz.answered = false; renderQuiz(); } });

/* ---------- 11. Footer, router, menu, init ---------- */
function renderFooter() {
  $('footStatus').innerHTML = `<i></i>3D Engine: ${stage ? (stage.kind === 'three' ? 'Three.js WebGL active' : 'CSS 3D rig active') : 'starting…'}<br><i></i>Saved Changes: ${savedCount()}<br><i></i>Offline Ready: Yes (localStorage + CSS fallback)`;
}
function refreshAll() { syncUI(); renderComponents(); renderAdmin(); }
const VIEWS = ['lab', 'components', 'data-flow', 'admin'];
function route() {
  let h = location.hash.slice(1); if (!VIEWS.includes(h)) h = 'lab';
  VIEWS.forEach(v => $('view-' + v).classList.toggle('active', v === h));
  document.querySelectorAll('#navLinks a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + h));
  $('navbar').classList.remove('open'); $('menuBtn').setAttribute('aria-expanded', 'false'); window.scrollTo(0, 0);
  if (h !== 'data-flow') flowStop();
}
window.addEventListener('hashchange', route);
$('menuBtn').onclick = () => { const o = !$('navbar').classList.contains('open'); $('navbar').classList.toggle('open', o); $('menuBtn').setAttribute('aria-expanded', o); };
window.addEventListener('resize', () => { if (window.innerWidth > 1180) $('navbar').classList.remove('open'); });
$('yr').textContent = new Date().getFullYear();
refreshAll(); renderFlow(); startQuiz(); route();
createStage(); renderFooter();
