// The picture of a live fight: the hall, the man in front of you and your own back, all drawn on one canvas.
// Every frame looks at the fight (engine/live.js), decides what both bodies should be doing, and moves
// them a little closer to it. So everything flows into everything else, without a single stored frame.
import { HIS, YOURS } from '../data/signs.js';
import { hash } from '../engine/people.js';
import { coloursOf, face } from './face.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), lerp = (a, b, x) => a + (b - a) * x;
const TAU = Math.PI * 2, W = 400;
const KIT = { red: { main: '#C8322F', dark: '#7E1B1A', light: '#F0605A' }, blue: { main: '#2F66CC', dark: '#193C80', light: '#6C9BF2' } };
const TRIM = ['#F2F2F4', '#E9BE5A', '#101114', '#58B77C', '#C9CDD6', '#D66BA0', '#6FD0E8', '#8B6BE0'];
const CLOTH = ['#101114', '#F2F2F4', '#26304A', '#5A1B22', '#1F4A3A', '#C9A24A', '#4A2C66', '#2E3036'];

/* ------------------------------------------------------------------ poses */

const HIM = () => ({ x: 0, y: 0, z: 1, lean: 0, turn: 0, hx: 0, hy: 0, hr: 0, lx: -21, ly: -34, ls: 1, rx: 21, ry: -34, rs: 1, fall: 0, brow: 0, grin: 0, hurt: 0 });
const YOU = () => ({ x: 0, y: 0, r: 0, hx: 0, hr: 0, lx: -50, ly: 6, ls: 1, rx: 50, ry: 6, rs: 1, fall: 0 });

/** How each sign looks, as a change to the way he stands. `s` is how clearly he shows it, `q` how far along he is. */
const SIGN = {
  tap: (o, s, q) => { const k = 9 + Math.abs(Math.sin(q * Math.PI * 2.5)) * 32 * s; o.lx = -k; o.rx = k; o.ly = o.ry = -8; },
  dropL: (o, s) => { o.rx = 48; o.ry = lerp(-20, 66, s); },
  dropR: (o, s) => { o.lx = -48; o.ly = lerp(-20, 66, s); },
  roll: (o, s, q) => { o.lean = Math.sin(q * TAU * 1.5) * 20 * s; o.turn = Math.cos(q * TAU * 1.5) * 0.5 * s; o.y = 6 * s; },
  sink: (o, s) => { o.y = 36 * s; },
  back: (o, s) => { o.lean = -7 * s; o.hy = -4; o.z = 1 - 0.09 * s; o.hr = -0.2 * s; },
  hop: (o, s, q) => { o.y = -Math.abs(Math.sin(q * Math.PI * 3)) * 26 * s; },
  tilt: (o, s) => { o.hr = 0.5 * s; o.hx = 9 * s; },
  look: (o, s) => { o.hy = 13 * s; o.hr = 0.12 * s; o.y = 9 * s; },
  chin: (o, s) => { o.hx = 16 * s; o.hy = 9 * s; o.turn = 0.7 * s; o.lean = 7 * s; },
  flare: (o, s) => { o.lx = -21 - 34 * s; o.rx = 21 + 34 * s; o.ly = o.ry = -20; },
  grin: (o, s) => { o.grin = 1; o.hr = -0.16 * s; o.ly = o.ry = -34 + 30 * s; },
  step: (o, s) => { o.x = 38 * s; o.lean = -8 * s; },
  high: (o, s) => { o.ly = o.ry = -34 - 38 * s; }
};

/** Drawing back for a punch: how he is about to hit you, and where. */
function load(o, step, q) {
  const { way, side: d } = HIS[step.p], k = Math.min(1, q * 1.7), hand = d < 0 ? 'l' : 'r', set = (x, y, s = 0.95) => { o[`${hand}x`] = d * x; o[`${hand}y`] = y; o[`${hand}s`] = s; };
  if (step.p === 'jab') { set(lerp(22, 42, k), lerp(-34, -6, k)); o.turn = 0.3 * d * k; o.lean = 5 * d * k; }
  else if (way === 'straight') { set(lerp(22, 66, k), lerp(-34, -14, k), 0.86); o.turn = 0.8 * d * k; o.lean = 15 * d * k; o.hx = 5 * d * k; }
  else if (way === 'hook') { set(lerp(22, 100, k), lerp(-34, 0, k), 1.02); o.turn = 0.75 * d * k; o.lean = 20 * d * k; o.hr = 0.12 * d * k; }
  else { set(lerp(22, 60, k), lerp(-34, 84, k)); o.y = 26 * k; o.lean = 16 * d * k; o.turn = 0.5 * d * k; }
  if (step.body) { o.y += 24 * k; o.hy += 8 * k; o[`${hand}y`] += 40 * k; }
}

/** What he should look like right now. */
function poseHim(t, time, kin) {
  const o = HIM(), p = t.players[1], a = p.act, tired = clamp(1 - p.gas / 45, 0, 1), low = clamp(1 - p.stack / 45, 0, 1);
  const beat = Math.sin(time * kin.beat);
  o.y = Math.abs(beat) * -4 + 3 + tired * 7;
  o.x = Math.sin(time * kin.sway) * kin.roam;
  o.hy += tired * 3;
  o.lean = Math.sin(time * kin.sway * 1.6) * 3 + low * Math.sin(time * 3.1) * 5;
  o.ly += beat * 2; o.ry -= beat * 2;
  if (p.cover === 'body') { o.ly = 30 + beat * 2; o.ry = 30 - beat * 2; o.lx = -25; o.rx = 25; }
  if (p.cover === 'both') { o.ly = o.ry = -16; o.lx = -15; o.rx = 15; o.y += 12; o.hy += 9; }
  if (t.phase === 'down' && t.fall?.seat === 1) { o.fall = 1; return o; }
  if (!a) return o;
  const q = clamp(a.t / a.end, 0, 1);
  if (a.k === 'sign') SIGN[a.combo.sign](o, kin.show, q);
  if (a.k === 'ready') o.brow = 1;
  if (a.k === 'wind') { o.ly = o.ry = -30; o.lx = -21; o.rx = 21; load(o, a.step, q); }
  if (a.k === 'back') {
    // The punch itself: thrown at where you stand, then pulled back.
    const { way, side: d } = HIS[a.step.p], hand = d < 0 ? 'l' : 'r', out = q < 0.55;
    if (out) {
      o[`${hand}x`] = way === 'hook' ? -d * 26 : d * 4 - o.x; o[`${hand}y`] = (a.step.body ? 214 : 172) - (way === 'upper' ? 26 : 0); o[`${hand}s`] = 2.15;
      o.turn = -d * 0.8; o.lean = -d * 14; o.y = 18; o.z = 1.07;
    } else o.z = 1.03;
  }
  if (a.k === 'lean') { o.lean = -a.d * 34; o.hx = -a.d * 16; o.hr = -a.d * 0.22; o.y = 12; }
  if (a.k === 'open') { const d = HIS[a.step.p].side, wob = Math.sin(time * 9) * 4; Object.assign(o, { lean: -d * 17 + wob, turn: -d * 0.55, y: 13, hx: -d * 9, hr: -d * 0.24, lx: -52, rx: 52, ly: 46 + wob, ry: 42 - wob, brow: 1 }); }
  if (a.k === 'stun') Object.assign(o, { z: 0.94, hr: 0.22, hy: -4, lx: -46, rx: 46, ly: 14, ry: 22 });
  if (a.k === 'away') { o.z = 0.82; o.x = Math.sin(time * 2.6) * 62; o.y -= Math.abs(Math.sin(time * 7)) * 8; }
  return o;
}

/** And you, seen from behind. */
function poseYou(t, time, foe) {
  const o = YOU(), p = t.players[0], a = p.act, beat = Math.sin(time * 5.2);
  o.y = beat * 3; o.ly += beat * 2; o.ry -= beat * 2;
  if (t.phase === 'down' && t.fall?.seat === 0) { o.fall = 1; o.r = 0.5; return o; }
  if (t.phase === 'down') { o.x = -112; o.ly = o.ry = 60; return o; }
  if (p.guard && !a) { o.lx = -24; o.rx = 24; o.ly = o.ry = -34; o.y += 9; }
  if (!a) return o;
  if (a.k === 'slip') { o.x = a.d * 84; o.r = a.d * 0.32; o.y = 16; o.lx = -40; o.rx = 40; }
  else if (a.k === 'duck') { o.y = 106; o.lx = -34; o.rx = 34; o.ly = o.ry = -8; }
  else if (a.k === 'stun') { o.y = 22; o.r = -0.14; o.lx = -64; o.rx = 64; o.ly = o.ry = 34; }
  else {
    const { side: d } = YOURS[a.k], hand = d < 0 ? 'l' : 'r', going = a.t < a.hit + 0.07, hook = a.k === 'lhook' || a.k === 'rhook';
    if (going) {
      const reach = a.t / a.hit, y = (a.body ? foe.body : foe.head) - (a.k === 'upper' && a.t >= a.hit ? 16 : 0);
      o[`${hand}abs`] = hook && reach < 0.55 ? [d * 128 + 200, y + 40] : a.k === 'upper' && reach < 0.6 ? [d * 46 + 200, y + 120] : [foe.x + (hook ? d * 12 : d * 5), y];
      o[`${hand}s`] = 0.74;
      o.r = -d * 0.12; o.x = -d * 9; o.hx = -d * 5; o.y -= 30;
    }
  }
  return o;
}

/* ---------------------------------------------------------------- drawing */

/** A limb: round at both ends, thicker where it is closer to you. */
function limb(g, x1, y1, w1, x2, y2, w2, fill) {
  const a = Math.atan2(y2 - y1, x2 - x1), s = Math.sin(a), c = Math.cos(a);
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x1 + s * w1, y1 - c * w1);
  g.lineTo(x2 + s * w2, y2 - c * w2);
  g.arc(x2, y2, w2, a - Math.PI / 2, a + Math.PI / 2);
  g.lineTo(x1 - s * w1, y1 + c * w1);
  g.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2);
  g.fill();
}
/** Where the elbow goes for a hand at x2, y2. */
function elbow(x1, y1, x2, y2, len, out) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, len * len - d * d / 4));
  const nx = -dy / d, ny = dx / d, way = nx * out * 0.25 + ny >= 0 ? 1 : -1; // down, and a little outwards
  const ex = x1 + dx / 2 + nx * h * way;
  return [out > 0 ? Math.max(x1 - 9, ex) : Math.min(x1 + 9, ex), y1 + dy / 2 + ny * h * way]; // never across the chest
}
function arm(g, x1, y1, x2, y2, s, out, c, w = 1) {
  const [ex, ey] = elbow(x1, y1, x2, y2, 48, out), near = lerp(1, s, 0.7);
  limb(g, x1, y1, 16.5 * w, ex, ey, 12.5 * w * lerp(1, s, 0.35), c.dark);
  limb(g, ex, ey, 12.5 * w * lerp(1, s, 0.35), x2, y2, 10.5 * w * near, c.dark);
  limb(g, x1 - 2, y1 - 2, 13.5 * w, ex - 2, ey - 2, 9.5 * w * lerp(1, s, 0.35), c.skin);
  limb(g, ex - 2, ey - 2, 9.5 * w * lerp(1, s, 0.35), x2, y2, 7.5 * w * near, c.skin);
}
function glove(g, x, y, s, d, kit, glint = 0, angle = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(s * d, s);
  g.fillStyle = kit.dark;
  g.beginPath(); g.ellipse(0, 0, 20.5, 21.5, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-15, 5, 8.5, 12, 0.35, 0, TAU); g.fill();
  g.fillStyle = kit.main;
  g.beginPath(); g.ellipse(-0.5, -1.5, 18, 18.500, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-15, 4, 6, 9.500, 0.35, 0, TAU); g.fill();
  g.fillStyle = kit.light;
  g.globalAlpha *= 0.75;
  g.beginPath(); g.ellipse(4, -9, 8, 4.500, 0.5, 0, TAU); g.fill();
  if (glint > 0) {
    g.globalAlpha = glint;
    g.fillStyle = '#fff';
    const k = 11 + glint * 13;
    g.beginPath();
    for (let i = 0; i < 8; i++) g.lineTo(Math.cos(i * TAU / 8) * (i % 2 ? 3.5 : k) + 3, Math.sin(i * TAU / 8) * (i % 2 ? 3.5 : k) - 7);
    g.fill();
  }
  g.restore();
}

export function createStage(canvas, { me, foe, sides, week, ageOf, lookOf, amateur, power }) {
  const g = canvas.getContext('2d'), seed = foe.id, h = salt => hash(`${salt}:${seed}`);
  const look = [me.look, foe.look || lookOf(foe.id, foe.country, ageOf(foe, week))], tone = look.map(coloursOf), kit = sides.map(s => KIT[s]);
  const bulk = { light: 0.9, middle: 1, heavy: 1.14 }[power], tall = 0.97 + h('tall') * 0.07;
  const kin = { beat: 4.2 + h('beat') * 3, sway: 0.7 + h('sway') * 0.9, roam: 6 + h('roam') * 20, show: 1 };
  const shorts = { cloth: CLOTH[Math.floor(h('cloth') * CLOTH.length)], trim: TRIM[Math.floor(h('trim') * TRIM.length)] };
  if (shorts.cloth === shorts.trim) shorts.trim = '#E9BE5A';
  const heads = new Map();
  let H = 500, k = 1, hall = null, him = HIM(), you = YOU(), time = 0, shake = 0, flash = 0, bits = [], words = [], lastWind = null, glint = 0, still = false;

  /** His face at this much health. It loads once for each stage of damage. */
  function head(health) {
    const stage = health <= 20 ? 20 : health <= 40 ? 40 : health <= 60 ? 60 : health <= 80 ? 80 : 100;
    if (!heads.has(stage)) {
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(face(look[1], { side: sides[1], guard: amateur, health: stage, bare: true }))}`;
      heads.set(stage, img);
    }
    const img = heads.get(stage);
    return img.complete && img.naturalWidth ? img : [...heads.values()].find(x => x.complete && x.naturalWidth);
  }
  for (const n of [100, 80, 60, 40, 20]) head(n);

  function resize() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height) return;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    k = Math.min(canvas.width / W, canvas.height / 440); // low screens see more to the left and right
    H = canvas.height / k;
    hall = null;
  }

  /** The hall behind him: painted once, then copied. */
  function paintHall() {
    const c = document.createElement('canvas'), css = getComputedStyle(document.documentElement);
    c.width = canvas.width; c.height = canvas.height;
    const b = c.getContext('2d'), w = canvas.width / k, L = 200 - w / 2, R = 200 + w / 2, floor = H * 0.62;
    const mat = css.getPropertyValue('--surface-2').trim() || '#1A1D24', accent = css.getPropertyValue('--gold').trim();
    b.setTransform(k, 0, 0, k, canvas.width / 2 - 200 * k, 0);
    let grad = b.createLinearGradient(0, 0, 0, floor);
    grad.addColorStop(0, '#050608'); grad.addColorStop(1, '#1B2030');
    b.fillStyle = grad; b.fillRect(L, 0, w, H);
    // The crowd: rows of heads, a phone here and there.
    for (let row = 0; row < 7; row++) {
      const y = floor - 168 + row * 25, r = 7 + row * 1.5;
      for (let x = L + (row % 2) * 11; x < R; x += r * 2.7) {
        const n = hash(`${row}:${Math.round(x)}`);
        b.fillStyle = `hsl(${222 + n * 30} ${12 + n * 14}% ${7 + row * 1.7 + n * 5}%)`;
        b.beginPath(); b.arc(x + n * 6, y + n * 7, r, 0, TAU); b.fill();
        b.beginPath(); b.ellipse(x + n * 6, y + n * 7 + r * 2, r * 1.7, r * 1.4, 0, 0, TAU); b.fill();
        if (n > 0.965) { b.fillStyle = 'rgb(210 230 255 / .8)'; b.fillRect(x, y + r, 4, 6); }
      }
    }
    for (const x of [90, 200, 310]) { // lights
      grad = b.createRadialGradient(x, -30, 0, x, -30, 330);
      grad.addColorStop(0, 'rgb(255 246 224 / .26)'); grad.addColorStop(1, 'transparent');
      b.fillStyle = grad; b.fillRect(L, 0, w, H);
    }
    // The canvas floor.
    b.fillStyle = mat; b.fillRect(L, floor, w, H - floor);
    grad = b.createRadialGradient(200, floor + 60, 10, 200, floor + 60, 270);
    grad.addColorStop(0, 'rgb(255 250 235 / .30)'); grad.addColorStop(1, 'rgb(0 0 0 / .28)');
    b.fillStyle = grad; b.fillRect(L, floor, w, H - floor);
    b.strokeStyle = accent; b.globalAlpha = 0.28; b.lineWidth = 5;
    b.beginPath(); b.ellipse(200, floor + 92, 172, 54, 0, 0, TAU); b.stroke();
    b.globalAlpha = 1;
    b.fillStyle = 'rgb(0 0 0 / .55)'; b.fillRect(L, floor - 5, w, 8);
    // Ropes and the two far posts.
    const rope = (y, colour) => { for (const [dy, wd, col] of [[1.8, 5.5, 'rgb(0 0 0 / .5)'], [0, 4.5, colour], [-1.2, 1.2, 'rgb(255 255 255 / .35)']]) { b.strokeStyle = col; b.lineWidth = wd; b.beginPath(); b.moveTo(L, y + 34 + dy); b.lineTo(38, y + dy); b.quadraticCurveTo(200, y + 7 + dy, 362, y + dy); b.lineTo(R, y + 34 + dy); b.stroke(); } };
    rope(floor - 118, '#C23B37'); rope(floor - 84, '#D9DCE3'); rope(floor - 50, '#3A66B8');
    for (const [x, col] of [[38, KIT[sides[0]].main], [362, KIT[sides[1]].main]]) {
      b.fillStyle = '#0B0C10'; b.fillRect(x - 9, floor - 134, 18, 138);
      b.fillStyle = col; b.fillRect(x - 7, floor - 130, 14, 96);
      b.fillStyle = 'rgb(255 255 255 / .16)'; b.fillRect(x - 7, floor - 130, 4, 96);
    }
    hall = c;
  }

  const foot = () => H * 0.62 + Math.min(160, H * 0.27);
  const ease = (from, to, rate, dt) => { const x = 1 - Math.exp(-rate * dt); for (const key in to) if (typeof to[key] === 'number') from[key] = lerp(from[key] ?? to[key], to[key], x); };

  /** Points on his body, in the picture. */
  function bones() {
    const z = him.z * tall * clamp(H / 470, 0.9, 1.2), base = foot(), x = 200 + him.x, hip = base - 132 * z + him.y * 0.75, chest = base - 212 * z + him.y;
    return { z, base, x, hip, chest, sx: x + him.lean, headX: x + him.lean * 1.35 + him.hx, headY: chest - 47 * z + him.hy };
  }

  function drawHim(t) {
    const b = bones(), c = tone[1], z = b.z, wide = 43 * bulk * z, waist = 29 * bulk * z;
    const act = t.players[1].act, front = act?.k === 'back' || act?.k === 'wind' ? HIS[act.step.p].side : 0;
    g.save();
    g.fillStyle = 'rgb(0 0 0 / .38)';
    g.beginPath(); g.ellipse(b.x, b.base + 6, 62 * bulk + him.fall * 70, 13, 0, 0, TAU); g.fill();
    if (him.fall > 0.01) { // over backwards, onto the canvas
      g.translate(b.x - him.fall * 195, b.base - him.fall * 28);
      g.rotate(him.fall * 1.45);
      g.translate(-b.x, -b.base);
    }
    // Legs, boots and shorts.
    for (const d of [-1, 1]) {
      const hx = b.x + d * 16 * bulk * z, fx = b.x + d * 32 * z, kx = b.x + d * (29 + him.y * 0.22) * z, ky = (b.hip + b.base) / 2 + 4;
      limb(g, hx, b.hip, 19 * bulk * z, kx, ky, 13 * bulk * z, c.dark); limb(g, kx, ky, 13 * bulk * z, fx, b.base - 14, 9.5 * z, c.dark);
      limb(g, hx - 2, b.hip, 16 * bulk * z, kx - 2, ky, 10 * bulk * z, c.skin); limb(g, kx - 2, ky, 10 * bulk * z, fx - 1, b.base - 14, 7 * z, c.skin);
      limb(g, fx, b.base - 26, 9.5 * z, fx + d * 2, b.base - 3, 9.5 * z, shorts.trim); limb(g, fx, b.base - 3, 8 * z, fx + d * 10, b.base + 1, 7 * z, shorts.trim);
      g.fillStyle = shorts.cloth;
      g.beginPath(); g.moveTo(b.x - d * 3, b.hip - 14 * z); g.lineTo(b.x + d * waist * 1.08, b.hip - 14 * z); g.lineTo(kx + d * 17 * bulk * z, ky - 8); g.lineTo(kx - d * 15 * z, ky - 5); g.lineTo(b.x - d * 1, b.hip + 18 * z); g.fill();
      g.strokeStyle = shorts.trim; g.lineWidth = 4.5 * z;
      g.beginPath(); g.moveTo(b.x + d * waist, b.hip - 10 * z); g.lineTo(kx + d * 15 * bulk * z, ky - 9); g.stroke();
    }
    // Trunk.
    const l = b.sx - wide * (1 - Math.max(0, him.turn) * 0.24), r = b.sx + wide * (1 + Math.min(0, him.turn) * 0.24), ls = b.chest - him.turn * 7, rs = b.chest + him.turn * 7;
    const torso = (inset, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(l + inset, ls - 6); g.quadraticCurveTo(b.sx, b.chest - 23 * z, r - inset, rs - 6); g.quadraticCurveTo(r + 4 - inset, b.chest + 34 * z, b.x + waist - inset, b.hip - 8 * z); g.lineTo(b.x - waist + inset, b.hip - 8 * z); g.quadraticCurveTo(l - 4 + inset, b.chest + 34 * z, l + inset, ls - 6); g.fill(); };
    limb(g, b.sx, b.chest - 8 * z, 14 * z, b.headX, b.headY + 14 * z, 13 * z, c.dark); // neck
    torso(-2, c.dark); torso(2.5, c.skin);
    if (amateur) { torso(5, kit[1].main); limb(g, b.sx, b.chest - 13 * z, 11 * z, b.sx, b.chest - 5 * z, 12 * z, c.skin); } else {
      g.strokeStyle = c.dark; g.lineWidth = 2.4; g.lineCap = 'round'; g.globalAlpha = 0.6;
      const mx = b.sx + him.turn * 6, my = b.chest + 27 * z;
      g.beginPath(); g.moveTo(mx - wide * 0.72, my - 5); g.quadraticCurveTo(mx - wide * 0.32, my + 9, mx, my); g.quadraticCurveTo(mx + wide * 0.32, my + 9, mx + wide * 0.72, my - 5); g.moveTo(mx, my - 20 * z); g.lineTo(lerp(mx, b.x, 0.8), b.hip - 22 * z);
      for (const y of [14, 27]) { g.moveTo(lerp(mx, b.x, 0.5) - 11, my + y * z); g.lineTo(lerp(mx, b.x, 0.5) + 11, my + y * z); }
      g.stroke();
      if (c.ink && h('ink') < 0.6) { g.strokeStyle = c.ink; g.globalAlpha = 0.8; g.lineWidth = 3; g.beginPath(); g.arc(mx + wide * 0.42, my - 10, 7, 0, TAU); g.moveTo(mx + wide * 0.42 - 10, my - 10); g.lineTo(mx + wide * 0.42 + 10, my - 10); g.stroke(); }
      g.globalAlpha = 1;
    }
    g.fillStyle = shorts.trim; g.fillRect(b.x - waist * 1.1, b.hip - 17 * z, waist * 2.2, 10 * z);
    if (him.hurt > 0.02) { g.globalAlpha = him.hurt * 0.5; torso(2, '#fff'); g.globalAlpha = 1; }

    const drawHead = () => {
      const img = head(t.players[1].stack), size = 104 * z;
      g.save();
      g.translate(b.headX, b.headY);
      g.rotate(him.hr);
      if (img) g.drawImage(img, -size / 2, -size * 0.49, size, size);
      g.scale(size / 64, size / 64);
      g.lineCap = 'round';
      if (him.brow > 0.4) { g.strokeStyle = '#1a1210'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-10, -7.5); g.lineTo(-4, -9); g.moveTo(10, -7.5); g.lineTo(4, -9); g.stroke(); g.fillStyle = '#3a1512'; g.beginPath(); g.ellipse(0, 12.3, 3.2, 2.2, 0, 0, TAU); g.fill(); }
      if (him.grin > 0.4) { g.fillStyle = '#fff'; g.strokeStyle = '#3a1512'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-6, 10); g.quadraticCurveTo(0, 18, 6, 10); g.closePath(); g.fill(); g.stroke(); }
      if (him.hurt > 0.02) { g.globalAlpha = him.hurt * 0.55; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -1, 14, 19, 0, 0, TAU); g.fill(); }
      g.restore();
    };
    const drawArm = d => {
      const key = d < 0 ? 'l' : 'r', hx = b.x + him.lean * 1.1 + him[`${key}x`] * z, hy = b.chest + him[`${key}y`] * z, s = him[`${key}s`] * z;
      arm(g, d < 0 ? l + 5 : r - 5, d < 0 ? ls + 5 : rs + 5, hx, hy, s, d, c, bulk * z);
      glove(g, hx, hy, s * lerp(1, bulk, 0.5), d, kit[1], front === d ? glint : 0, him[`${key}s`] > 1.3 ? d * 0.3 : 0);
    };
    // The hand that is coming at you is always in front.
    drawHead();
    if (front <= 0) { drawArm(1); drawArm(-1); } else { drawArm(-1); drawArm(1); }
    g.restore();
  }

  function drawYou() {
    const c = tone[0], x = 200 + you.x, y = H - 118 + you.y + you.fall * 250, b = 1.02 * lerp(1, bulk, 0.7);
    g.save();
    g.translate(x, y + 130); g.rotate(you.r); g.translate(-x, -y - 130);
    const hand = d => {
      const key = d < 0 ? 'l' : 'r', sx = x + d * 56 * b, sy = y + 40, hx = x + you[`${key}x`], hy = y - 6 + you[`${key}y`], s = you[`${key}s`];
      arm(g, sx, sy, hx, hy, s, d, c, 1.22 * b);
      glove(g, hx, hy, s * 1.22, -d, kit[0]);
    };
    const reach = d => you[d < 0 ? 'ls' : 'rs'] < 0.95; // a punch goes over everything
    for (const d of [-1, 1]) if (!reach(d)) hand(d);
    // Shoulders, neck, and the back of your head.
    const back = (o, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x - 74 * b - o, y + 150); g.quadraticCurveTo(x - 80 * b - o, y + 32, x - 34 * b, y + 19 - o); g.lineTo(x + 34 * b, y + 19 - o); g.quadraticCurveTo(x + 80 * b + o, y + 32, x + 74 * b + o, y + 150); g.fill(); };
    back(2.5, c.dark); back(-1, amateur ? kit[0].main : c.skin);
    if (!amateur) { g.strokeStyle = c.dark; g.globalAlpha = 0.5; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 34); g.lineTo(x, y + 150); g.moveTo(x - 22, y + 58); g.quadraticCurveTo(x - 40, y + 82, x - 24, y + 112); g.moveTo(x + 22, y + 58); g.quadraticCurveTo(x + 40, y + 82, x + 24, y + 112); g.stroke(); g.globalAlpha = 1; }
    const hx = x + you.hx, hy = y - 18;
    limb(g, x, y + 24, 21, hx, hy + 14, 19, c.dark); limb(g, x, y + 24, 18, hx, hy + 14, 16, c.skin);
    for (const d of [-1, 1]) { g.fillStyle = c.dark; g.beginPath(); g.ellipse(hx + d * 30, hy + 3, 6, 9, 0, 0, TAU); g.fill(); }
    g.fillStyle = c.dark; g.beginPath(); g.ellipse(hx, hy, 31, 36, 0, 0, TAU); g.fill();
    g.fillStyle = c.skin; g.beginPath(); g.ellipse(hx, hy, 28.5, 33.5, 0, 0, TAU); g.fill();
    if (amateur) {
      g.fillStyle = kit[0].dark; g.beginPath(); g.ellipse(hx, hy - 3, 34, 36, 0, 0, TAU); g.fill();
      g.fillStyle = kit[0].main; g.beginPath(); g.ellipse(hx, hy - 5, 31, 32, 0, 0, TAU); g.fill();
      g.fillStyle = c.skin; g.beginPath(); g.ellipse(hx, hy - 12, 13, 12, 0, 0, TAU); g.fill();
      g.strokeStyle = '#fff'; g.globalAlpha = 0.8; g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 15, hy + 14); g.lineTo(hx + 15, hy + 14); g.stroke(); g.globalAlpha = 1;
    } else if (c.hair) {
      g.fillStyle = c.hair; g.beginPath(); g.moveTo(hx - 30, hy + 8); g.bezierCurveTo(hx - 36, hy - 50, hx + 36, hy - 50, hx + 30, hy + 8); g.quadraticCurveTo(hx + 20, hy + 21, hx, hy + 19); g.quadraticCurveTo(hx - 20, hy + 21, hx - 30, hy + 8); g.fill();
    }
    g.restore();
    g.save();
    for (const d of [-1, 1]) if (reach(d)) hand(d);
    g.restore();
  }

  /* -------------------------------------------------------------- effects */

  const word = (text, x, y, colour = '#fff', size = 24) => words.push({ text, x, y, colour, size, t: 0 });
  function spark(x, y, n, colour, force) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (60 + Math.random() * 240) * force; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 1.4 + Math.random() * 2.6, t: 0, life: 0.3 + Math.random() * 0.35, colour }); }
    if (n > 3) bits.push({ x, y, star: 14 + force * 34, t: 0, life: 0.16, colour: '#fff' });
  }

  return {
    resize, repaint() { hall = null; },
    get size() { return [canvas.width, canvas.height]; },
    /** Something happened in the fight: make it visible. */
    react(ev) {
      const b = bones(), chest = b.chest + 40 * b.z, x = Math.min(1, (ev.hard || 0) / 6);
      if (ev.e === 'hit' && ev.seat === 1) {
        const y = ev.body ? chest : b.headY;
        spark(b.headX, y, 5 + x * 9, '#FFE7B0', 0.5 + x);
        him.hurt = 1;
        const push = 0.4 + x; // knocked away from the hand that hit him
        if (ev.body) { him.y += 16 * push; him.hy += 9 * push; } else { him.hr += -ev.side * 0.42 * push; him.hx += -ev.side * 21 * push; him.hy -= (ev.k === 'upper' ? 20 : 6) * push; }
        him.z -= 0.035 * push;
        shake = Math.max(shake, x * 5);
        word(`−${Math.max(1, Math.round(ev.hard))}`, b.headX + 44, y - 12, ev.how === 'open' ? '#FFD36B' : '#fff', 18 + x * 16);
      }
      if (ev.e === 'hit' && ev.seat === 0) {
        shake = Math.max(shake, 6 + Math.min(1, ev.hard / 11) * 12);
        flash = Math.min(0.55, 0.2 + ev.hard / 26);
        spark(200 + you.x, H - 150 + you.y, 7, '#FF8A80', 0.9);
        you.y += 20; you.r += -ev.side * 0.24; you.hx += -ev.side * 14;
        word(`−${Math.max(1, Math.round(ev.hard))}`, 200 + you.x + ev.side * 74, H - 176, '#FF8A80', 26);
      }
      if (ev.e === 'block') { if (ev.seat) { spark(b.x, ev.body ? chest : b.headY + 14, 3, '#C9CDD6', 0.4); him.z -= 0.012; } else { spark(200 + you.x, H - 176, 5, '#C9CDD6', 0.6); shake = Math.max(shake, 3); you.y += 9; word('Blocked', 200, H - 206, '#C9CDD6', 18); } }
      if (ev.e === 'miss') word(ev.perfect ? 'Perfect!' : 'Missed you', 200 + you.x * 0.8, H - 214, ev.perfect ? '#7FEBA8' : '#fff', ev.perfect ? 27 : 18);
      if (ev.e === 'slipped' || ev.e === 'air') word('Miss', b.headX, b.headY - 58, '#C9CDD6', 18);
      if (ev.e === 'stopped') word('Beat him to it!', b.headX, b.headY - 62, '#FFD36B', 22);
      if (ev.e === 'down') { shake = 16; spark(ev.seat ? b.headX : 200, ev.seat ? b.headY : H - 150, 22, '#FFE7B0', 1.4); }
    },
    /** @param {{dt: number, show?: number, cue?: string}} o seconds of the fight that passed, and how clear his signs are */
    draw(t, { dt, show = 1, cue = null, calm = false }) {
      if (!canvas.width || !hall) { if (!hall) resize(); if (!canvas.width) return; paintHall(); }
      still = calm;
      time += dt;
      kin.show = show;
      const act = t.players[1].act;
      if (act?.k === 'wind' && act !== lastWind) glint = 1;
      lastWind = act;
      glint = Math.max(0, glint - dt * 5);
      const fast = act?.k === 'back' ? 34 : act?.k === 'lean' ? 26 : act?.k === 'wind' ? 15 : 12, goal = poseHim(t, time, kin);
      ease(him, goal, goal.fall || him.fall > 0.05 ? 5 : fast, dt);
      him.hurt = Math.max(0, him.hurt - dt * 6);
      const b = bones(), aim = poseYou(t, time, { x: b.headX, head: b.headY + 6, body: b.chest + 46 * b.z });
      // A punch aims at a point in the picture, everything else is measured from your own body.
      for (const key of ['l', 'r']) { const abs = aim[`${key}abs`]; if (abs) { aim[`${key}x`] = abs[0] - 200 - you.x; aim[`${key}y`] = abs[1] - (H - 124 + you.y); } delete aim[`${key}abs`]; }
      const mine = t.players[0].act;
      ease(you, aim, aim.fall ? 5 : mine && (mine.k in YOURS) ? 30 : mine ? 25 : 14, dt);

      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      const s = still ? 0 : shake * k;
      const ox = Math.sin(time * 71) * s * 0.7, oy = Math.cos(time * 83) * s * 0.7;
      shake = Math.max(0, shake - dt * 42);
      g.drawImage(hall, ox * 0.6, oy * 0.6);
      g.setTransform(k, 0, 0, k, canvas.width / 2 - 200 * k + ox, oy);
      drawHim(t);
      drawYou();
      bits = bits.filter(p => (p.t += dt) < p.life);
      for (const p of bits) {
        g.globalAlpha = 1 - p.t / p.life;
        g.fillStyle = p.colour;
        g.beginPath();
        if (p.star) { const q = p.star * (0.6 + p.t / p.life); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? q * 0.42 : q; g.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } } else { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.arc(p.x, p.y, p.r, 0, TAU); }
        g.fill();
      }
      words = words.filter(w => (w.t += dt) < 0.8);
      g.textAlign = 'center';
      g.lineJoin = 'round';
      const print = (text, x, y, size, colour, alpha) => { g.globalAlpha = alpha; g.font = `900 ${size}px -apple-system, "Segoe UI", Roboto, sans-serif`; g.lineWidth = 5; g.strokeStyle = 'rgb(0 0 0 / .8)'; g.strokeText(text, x, y); g.fillStyle = colour; g.fillText(text, x, y); };
      for (const w of words) print(w.text, clamp(w.x, 50, 350), w.y - w.t * 34, w.size, w.colour, Math.min(1, (0.8 - w.t) * 4));
      if (cue) {
        // Which way to go, for those who want to be told.
        const y = b.headY - 74, ways = { left: [-1, 0], right: [1, 0], duck: [0, 1] };
        for (const c of cue) { const [dx, dy] = ways[c], cx = 200 + dx * 74, cy = y + dy * 4; g.globalAlpha = 0.95; g.fillStyle = '#7FEBA8'; g.strokeStyle = 'rgb(0 0 0 / .8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + dx * 21 + dy * 0, cy + dy * 19); g.lineTo(cx - dx * 9 - dy * 17, cy - dy * 7 - dx * 17); g.lineTo(cx - dx * 9 + dy * 17, cy - dy * 7 + dx * 17); g.closePath(); g.stroke(); g.fill(); }
      }
      g.globalAlpha = 1;
      if (flash > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgb(200 20 20 / ${still ? flash * 0.4 : flash})`; g.fillRect(0, 0, canvas.width, canvas.height); flash = Math.max(0, flash - dt * 2.4); }
    }
  };
}
