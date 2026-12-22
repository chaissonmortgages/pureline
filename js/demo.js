// Synthetic down-the-line swing used for "Try a sample swing" and for
// re-watching saved swings (which keep landmarks but not video).

const ASPECT = 9 / 16;

// Keyframes in width-fraction x / height-fraction y. Joints not listed
// carry over from the previous keyframe.
const K = [
  { t: 0.0, j: { nose: [.66, .36], ls: [.595, .40], rs: [.565, .415], le: [.62, .52], re: [.60, .52], lw: [.63, .62], rw: [.63, .62],
    lh: [.37, .57], rh: [.35, .57], lk: [.45, .73], rk: [.43, .73], la: [.41, .89], ra: [.39, .89] } },
  { t: 0.7, j: {} },
  { t: 1.05, j: { ls: [.61, .43], rs: [.53, .39], le: [.53, .47], re: [.50, .47], lw: [.50, .52], rw: [.50, .52], lh: [.38, .57], rh: [.345, .565] } },
  { t: 1.55, j: { nose: [.655, .36], ls: [.62, .45], rs: [.50, .37], le: [.45, .30], re: [.40, .30], lw: [.36, .22], rw: [.36, .22], lh: [.39, .57], rh: [.34, .56] } },
  { t: 1.72, j: { ls: [.61, .44], rs: [.53, .39], le: [.62, .36], re: [.58, .37], lw: [.684, .42], rw: [.684, .42], lh: [.42, .565], rh: [.38, .56] } },
  { t: 1.85, j: { nose: [.64, .37], ls: [.58, .42], rs: [.55, .41], le: [.62, .51], re: [.60, .50], lw: [.64, .61], rw: [.64, .61], lh: [.44, .56], rh: [.41, .555], lk: [.47, .72] } },
  { t: 2.3, j: { nose: [.50, .27], ls: [.44, .33], rs: [.52, .34], le: [.36, .26], re: [.40, .28], lw: [.30, .20], rw: [.30, .20], lh: [.42, .56], rh: [.46, .57], lk: [.45, .73], rk: [.50, .76] } },
  { t: 2.8, j: {} }
];

const IDX = { nose: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28 };

function resolvedKeys() {
  const out = [];
  let cur = {};
  K.forEach(k => { cur = { ...cur, ...k.j }; out.push({ t: k.t, j: cur }); });
  return out;
}

const ease = (k) => k * k * (3 - 2 * k);

function poseAt(t, keys) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const k = ease(Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1))));
  const p = new Array(33);
  Object.entries(IDX).forEach(([name, idx]) => {
    const [x0, y0] = a.j[name], [x1, y1] = b.j[name];
    p[idx] = { x: (x0 + (x1 - x0) * k) * ASPECT, y: y0 + (y1 - y0) * k, v: 1 };
  });
  // Fill the face / hand / foot points we don't animate individually.
  for (let f = 1; f <= 10; f++) p[f] = { ...p[0] };
  [17, 19, 21].forEach(f => { p[f] = { ...p[15] }; });
  [18, 20, 22].forEach(f => { p[f] = { ...p[16] }; });
  p[29] = p[31] = { ...p[27] };
  p[30] = p[32] = { ...p[28] };
  return p;
}

export function makeDemoSwing() {
  const keys = resolvedKeys();
  const fps = 30, dur = 2.8;
  const frames = [];
  for (let i = 0; i <= dur * fps; i++) {
    const t = i / fps;
    const p = poseAt(t, keys).map(q => ({
      x: q.x + (Math.random() - 0.5) * 0.002, y: q.y + (Math.random() - 0.5) * 0.002, v: 1
    }));
    frames.push({ t, p });
  }
  return { frames, aspect: ASPECT, duration: dur, view: 'dtl' };
}

/* ---------------- stand-in "video" for landmark-only playback ---------------- */

export function drawStage(ctx, W, H, aspect, p, view) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c1a14');
  g.addColorStop(0.62, '#10251b');
  g.addColorStop(0.63, '#173d27');
  g.addColorStop(1, '#0d2a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // faint range-mat grid for depth
  ctx.strokeStyle = 'rgba(200,255,92,0.05)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const y = H * 0.63 + i * i * H * 0.006;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  if (!p) return;
  const P = (i) => [p[i].x / aspect * W, p[i].y * H];
  const limb = (a, b, w) => {
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(...P(a)); ctx.lineTo(...P(b)); ctx.stroke();
  };
  ctx.strokeStyle = '#2a3b33';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = H / 100;
  // torso as a filled quad
  ctx.fillStyle = '#2a3b33';
  ctx.beginPath();
  [11, 12, 24, 23].forEach((i, n) => n ? ctx.lineTo(...P(i)) : ctx.moveTo(...P(i)));
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = u * 5.5; ctx.stroke();
  limb(23, 25, u * 4.6); limb(25, 27, u * 3.8); limb(24, 26, u * 4.6); limb(26, 28, u * 3.8);
  limb(11, 13, u * 3.4); limb(13, 15, u * 3); limb(12, 14, u * 3.4); limb(14, 16, u * 3);
  // head
  const [hx, hy] = P(0);
  ctx.beginPath(); ctx.arc(hx - (view === 'dtl' ? u * 1.2 : 0), hy, u * 3.6, 0, Math.PI * 2); ctx.fill();
  // club: from hands, continuing the forearm line
  const hx2 = (p[15].x + p[16].x) / 2, hy2 = (p[15].y + p[16].y) / 2;
  const ex = (p[13].x + p[14].x) / 2, ey = (p[13].y + p[14].y) / 2;
  let dx = hx2 - ex, dy = hy2 - ey; const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const L = 0.3;
  ctx.strokeStyle = '#9aa7a0'; ctx.lineWidth = u * 0.7;
  ctx.beginPath();
  ctx.moveTo(hx2 / aspect * W, hy2 * H);
  ctx.lineTo((hx2 + dx * L) / aspect * W, (hy2 + dy * L) * H);
  ctx.stroke();
}
