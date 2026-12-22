// A 3D golfer with known angles, "filmed" from either camera position. Lets the
// tests compare what the analysis measures with what is actually true.
const rad = (d) => d * Math.PI / 180;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * k * (k * (6 * k - 15) + 10); };
const IN = 0.0254;

export const BASE = {
  back: 0.8, down: 0.26, shoulder: 90, hip: 45, bend: 37, sway: 1, shift: 4, hipsIn: 0, rise: 0,
  leadArmTop: 172, leadArmThrough: 168, tilt: 8, armsFirst: false, spineTop: 5, stance: 1.35
};

export function film({ view = 'face', fps = 60, stretch = 1, hand = 'right', noise = 0.0015, practice = false, blur = 0, seed = 7, ...over } = {}) {
  const g = { ...BASE, ...over };
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const T0 = practice ? 5.2 : 0.7, end = T0 + g.back + g.down + 1.1;
  const at = (t) => pose(g, t - T0);
  const slowSwing = { ...g, back: 1.1, down: 0.5 };
  const frames = [];
  for (let i = 0; i <= end * fps; i++) {
    const t = i / fps;
    let J = practice && t < 3.2 ? pose(slowSwing, t - 0.6) : at(t);
    if (practice && t >= 3.2 && t < 4.4) {           // walk back to address
      const a = pose(slowSwing, 2.6), k = ease((t - 3.2) / 1.2);
      J = Object.fromEntries(Object.entries(J).map(([j, q]) => [j, q.map((v, n) => a[j][n] + (v - a[j][n]) * k)]));
    }
    const lost = blur && Math.abs(t - T0 - g.back - g.down * 0.7) < blur;
    frames.push(shoot(J, t * stretch, { view, hand, noise, rnd, lost }));
  }
  return { frames, truth: { ...g, top: (T0 + g.back) * stretch, impact: (T0 + g.back + g.down) * stretch } };
}

function pose(g, t) {
  const tb = ease(t / g.back), u = t - g.back, D = g.down;
  // All three start down together but speed up at different times: hips
  // early, chest next, arms last (or the reverse, for an arms-first swing).
  const seg = (k, at = u) => ease(Math.pow(Math.max(0, at) / (D * 1.25), 0.75 + 0.35 * (g.armsFirst ? 2 - k : k)));
  const imp = (k) => seg(k, D);
  const hipYaw = u < 0 ? g.hip * tb : g.hip - (g.hip + 42) * seg(0) / Math.max(0.3, imp(0));
  const shYaw = u < 0 ? g.shoulder * tb : g.shoulder - (g.shoulder + 22) * seg(1) / Math.max(0.3, imp(1));
  const dn = ease(u / (D * 1.02)), through = ease((u - D) / 0.45);
  const arm = u < 0 ? 138 * tb : 138 - 138 * (seg(2) / Math.max(0.2, imp(2)));
  // The hands are still flying at impact, so carry their speed through it.
  const phi = u <= D ? Math.max(0, arm) : -150 * Math.sin(Math.min(1, (u - D) / 0.4) * Math.PI / 2);
  const px = (u < 0 ? -g.sway * tb : -g.sway + (g.sway + g.shift) * dn + 5 * through) * IN;
  const pz = -(g.hipsIn * dn * (u > 0 ? 1 : 0)) * IN;
  const bend = g.bend - (u > 0 ? g.rise * dn : 0) - (u > D ? 25 * through : 0);
  const lean = u < 0 ? g.spineTop * tb : g.spineTop + 2 * dn - 6 * through;
  const pelvis = [px, 0.95, pz];               // y up, camera (face-on) at -z, target +x
  const up = [-Math.sin(rad(lean)), Math.cos(rad(bend)), -Math.sin(rad(bend))];
  const sh = pelvis.map((v, i) => v + up[i] * 0.5);
  const pair = (c, w, yaw) => [1, -1].map(k => [c[0] + k * w / 2 * Math.cos(rad(yaw)), c[1], c[2] - k * w / 2 * Math.sin(rad(yaw))]);
  const [lh, rh] = pair(pelvis, 0.3, hipYaw), [ls, rs] = pair(sh, 0.38, shYaw);
  const drop = 0.19 * Math.sin(rad(g.tilt)); ls[1] += drop; rs[1] -= drop;
  const L = 0.62, a = rad(phi);
  const hands = [sh[0] - Math.sin(a) * L, sh[1] - Math.cos(a) * L * 0.98, sh[2] - Math.cos(a) * L * 0.2 - 0.03];
  // Elbow placed so the lead arm has the requested angle in the camera plane.
  const want = u < 0 ? 176 - (176 - g.leadArmTop) * tb : u < D ? g.leadArmTop + (174 - g.leadArmTop) * dn : 174 - (174 - g.leadArmThrough) * ease((u - D) / 0.1);
  const elbow = (s) => {
    const dx = hands[0] - s[0], dy = hands[1] - s[1], d = Math.hypot(dx, dy) || 1, off = d / 2 / Math.tan(rad(want / 2));
    return [(s[0] + hands[0]) / 2 - dy / d * off, (s[1] + hands[1]) / 2 + dx / d * off, (s[2] + hands[2]) / 2];
  };
  const w = 0.38 * g.stance / 2;
  const ank = [[w, 0.08, -0.02], [-w, 0.08, -0.02]];
  const knee = (h, k) => [(h[0] + k[0]) / 2, (h[1] + k[1]) / 2, (h[2] + k[2]) / 2 - 0.1];
  return { 0: [sh[0], sh[1] + 0.22, sh[2] - 0.1], 11: ls, 12: rs, 13: elbow(ls), 14: elbow(rs), 15: hands, 16: hands, 23: lh, 24: rh, 25: knee(lh, ank[0]), 26: knee(rh, ank[1]), 27: ank[0], 28: ank[1] };
}

function shoot(J, t, { view, hand, noise, rnd, lost }) {
  const cam = ([x, y, z]) => {
    if (view === 'dtl') return [-z, y, x];             // from behind the hands, looking at the target
    return [x, y, z];
  };
  const p = Array.from({ length: 33 }, () => null), world = [];
  Object.entries(J).forEach(([k, q]) => {
    let [x, y, z] = cam(q);
    if (hand === 'left') x = -x;
    world[k] = { x, z };
    p[k] = { x: 0.3 + x * 0.38 + rnd() * noise * 2, y: 0.95 - y * 0.5 + rnd() * noise * 2, v: lost && k > 12 && k < 17 ? 0.05 : 1 };
  });
  // Keep the camera's metric scale equal on both axes.
  Object.keys(J).forEach(k => { p[k].x = 0.3 + (p[k].x - 0.3) * 0.5 / 0.38; });
  // A left-hander is the mirror image, so left and right landmarks swap.
  if (hand === 'left') [[11, 12], [13, 14], [15, 16], [23, 24], [25, 26], [27, 28]].forEach(([a, b]) => { [p[a], p[b]] = [p[b], p[a]]; [world[a], world[b]] = [world[b], world[a]]; });
  for (let i = 0; i < 33; i++) if (!p[i]) p[i] = { ...p[i <= 10 ? 0 : i <= 22 ? (i % 2 ? 15 : 16) : (i % 2 ? 27 : 28)] };
  const yaw = (l, r) => Math.atan2(world[l].z - world[r].z, world[l].x - world[r].x) * 180 / Math.PI + rnd() * 6;
  return { t, p, r: [yaw(11, 12), yaw(23, 24)] };
}
