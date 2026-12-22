// Works out one smooth, believable hand path from shaky wrist readings.
//
// In a fast swing the arms blur and the tracker can throw a wrist onto a hip,
// the head or the background for several frames in a row. Three things we know
// about a golf swing sort that out:
//   1. Both hands are on one grip, so the wrists stay together. When they
//      split, one of them is wrong.
//   2. Hands can't teleport. The right readings are the ones that link up without
//      sudden jumps.
//   3. The way down roughly retraces the way back. Where nothing can be read,
//      that is the best guess for the shape.

const LW = 15, RW = 16;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
const median = (a) => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mid = (a, b) => mix(a, b, 0.5);

const TOGETHER = 0.3;      // wrists closer than this (torso lengths) agree
const SKIP = 0.07;        // price of ignoring a reading, per 1/30 s
const NOISE = 0.1;        // wobble that is normal (torso lengths)
const LONGEST_GAP = 0.4;   // seconds of real time
const FAST = 0.1, SLOW = 0.24;   // wobbles shorter than this (seconds) are smoothed out
const TRUST = 0.14;        // readings further than this from the line lose their say

// Most believable route through the wrist readings, free to skip bad frames.
// Each step is judged by how far the hands land from where they were heading:
// a real swing speeds up and turns gradually, a tracking error jumps away and
// jumps back. raw[i] = { l, r }, either can be null. `unit` is real 1/30 s per
// frame.
function route(raw, torso, unit) {
  const nodes = [], price = [0];
  raw.forEach(({ l, r }, i) => {
    const add = (q, cost, from) => nodes.push({ i, x: q.x / torso, y: q.y / torso, q, cost, from });
    const both = l && r && dist(l, r) < torso * TOGETHER;
    if (both) add(mid(l, r), 0, 'both');
    else {
      if (l) add(l, unit * 0.04 * (1 - l.v), 'l');
      if (r) add(r, unit * 0.04 * (1 - r.v), 'r');
    }
    price.push(price[i] + unit * SKIP * (both ? 1.5 : l || r ? 0.6 : 0));
  });
  const reach = Math.max(2, Math.round(LONGEST_GAP * 30 / unit));
  const skip = (i, j) => price[j] - price[i + 1];           // frames between i and j
  let best = null;
  // One state per (this reading, the one before it), so the heading is known.
  nodes.forEach((n, k) => {
    n.in = [{ sum: price[n.i] + n.cost, vx: 0, vy: 0, prev: null, node: n }];
    for (let j = k - 1; j >= 0 && n.i - nodes[j].i <= reach; j--) {
      const m = nodes[j], g = n.i - m.i; if (!g) continue;
      const vx = (n.x - m.x) / g, vy = (n.y - m.y) / g;
      let top = null, low = Infinity;
      for (const st of m.in) {
        const e = st.prev ? Math.hypot(vx - st.vx, vy - st.vy) : Math.hypot(vx, vy) * 0.5;
        const over = Math.max(0, e - NOISE), c = st.sum + 2 * over * over * g;
        if (c < low) { low = c; top = st; }
      }
      n.in.push({ sum: low + n.cost + skip(m.i, n.i), vx, vy, prev: top, node: n });
    }
    for (const st of n.in) {
      const total = st.sum + price[raw.length] - price[n.i + 1];
      if (!best || total < best.total) best = { total, st };
    }
  });
  const out = new Array(raw.length).fill(null);
  for (let st = best && best.st; st; st = st.prev) out[st.node.i] = { x: st.node.q.x, y: st.node.q.y, from: st.node.from };
  return out;
}

// Penalised smoothing: stay near the readings (weight w), keep the changes in
// acceleration small (weight lam). Gaps fill themselves with a smooth curve.
function smooth(y, w, lam) {
  const n = y.length, B = 3, D = [-1, 3, -3, 1];
  const A = Array.from({ length: n }, () => new Float64Array(B + 1)), b = new Float64Array(n);
  for (let i = 0; i < n; i++) { A[i][0] = w[i] + 1e-9; b[i] = w[i] * y[i]; }
  for (let i = 0; i + B < n; i++) {
    const L = Math.min(lam[i + 1], lam[i + 2]);
    for (let p = 0; p <= B; p++) for (let q = p; q <= B; q++) A[i + p][q - p] += L * D[p] * D[q];
  }
  for (let i = 0; i < n; i++) for (let k = 1; k <= B && i + k < n; k++) {
    const f = A[i][k] / A[i][0];
    for (let q = k; q <= B; q++) A[i + k][q - k] -= f * A[i][q];
    b[i + k] -= f * b[i];
  }
  for (let i = n - 1; i >= 0; i--) { for (let k = 1; k <= B && i + k < n; k++) b[i] -= A[i][k] * b[i + k]; b[i] /= A[i][0]; }
  return b;
}

// Position at a share (0..1) of the distance along a list of points.
function along(pts) {
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i], pts[i - 1]));
  const L = s[s.length - 1] || 1;
  return (k) => { const v = Math.max(0, Math.min(1, k)) * L; let i = 1; while (i < s.length - 1 && s[i] < v) i++; return mix(pts[i - 1], pts[i], (v - s[i - 1]) / ((s[i] - s[i - 1]) || 1)); };
}

/**
 * raw:   [{ l, r }] wrist readings, null when not trusted
 * ph:    first estimate of { address, top, impact, finish, slow }
 * Returns { path: [{x, y}], seen: [bool], used: ['both'|'l'|'r'|null] }.
 */
export function traceHands(raw, { torso, fps, ph }) {
  const n = raw.length, real = fps * (ph.slow || 1), unit = 30 / real;
  const R = route(raw, torso, unit);
  if (R.filter(Boolean).length < 6) return null;

  // Cut-off period in frames: short through the downswing, where the hands
  // really do change direction fast, longer in the slow parts.
  const lamFor = (sec) => Math.pow(Math.max(0.35, sec * real / (2 * Math.PI)), 6);
  const lam = Array.from({ length: n }, (_, i) => {
    const s = i < ph.top ? (ph.top - i) / real : i > ph.impact ? Math.max(0, (i - ph.impact) / real - 0.2) : 0;
    return lamFor(FAST + (SLOW - FAST) * Math.min(1, s / 0.25));
  });

  const w = R.map(q => q ? (q.from === 'both' ? 1 : 0.6) : 0);
  const X = R.map(q => q ? q.x : 0), Y = R.map(q => q ? q.y : 0);

  // Best guess for stretches of the downswing nobody could read: run the
  // backswing in reverse, speeding up on the way, and bend it to meet the last
  // and next good readings.
  const gapMin = Math.max(2, Math.round(0.07 * real));
  const fit = (W) => { const a = smooth(X, W, lam), b = smooth(Y, W, lam); return Array.from(a, (x, i) => ({ x, y: b[i] })); };
  let path = fit(w);
  const guess = new Array(n).fill(false);
  // Nothing readable through the bottom of the swing? At impact the hands are
  // back close to where they were at address, so pin the path there.
  const set = path[ph.address];
  let bottom = ph.impact;
  const near = Math.max(1, Math.round(0.04 * real));
  const drop = (i, dir) => { let k = i + dir * near; while (k > 0 && k < n - 1 && !R[k]) k += dir; return R[k] ? (R[i].y - R[k].y) / torso : 0; };
  for (let i = ph.top + 1; i < n - 1 && i < ph.finish; i++) {
    if (R[i]) continue;
    const a = i - 1; let b = i; while (b < n - 1 && !R[b]) b++;
    if (R[a] && R[b] && b - a > gapMin && set.y - Math.max(R[a].y, R[b].y) > torso * 0.15
      && drop(a, -1) > 0.08 && drop(b, 1) > 0.08) {      // going down before it, up after it
      const da = dist(R[a], set), db = dist(R[b], set);
      bottom = Math.max(a + 1, Math.min(b - 1, Math.round(a + (b - a) * da / (da + db || 1))));
      R[bottom] = { ...set, from: 'guess' }; X[bottom] = set.x; Y[bottom] = set.y; w[bottom] = 0.5; guess[bottom] = true;
      break;
    }
    i = b;
  }
  for (let i = ph.top; i <= bottom; i++) {
    if (R[i]) continue;
    let a = i - 1, b = i; while (a > 0 && !R[a]) a--; while (b < n - 1 && !R[b]) b++;
    if (b - a - 1 >= gapMin && R[a] && R[b] && a >= ph.address && ph.top - ph.address > 4) {
      const back = along(path.slice(ph.address, ph.top + 1));
      const D = Math.max(1, bottom - ph.top), prog = (k) => Math.pow(Math.max(0, Math.min(1, (k - ph.top) / D)), 1.9);
      const at = (k) => back(1 - prog(k));
      const ea = { x: R[a].x - at(a).x, y: R[a].y - at(a).y }, eb = { x: R[b].x - at(b).x, y: R[b].y - at(b).y };
      for (let k = a + 1; k < b; k++) {
        const g = at(k), e = mix(ea, eb, (k - a) / (b - a));
        X[k] = g.x + e.x; Y[k] = g.y + e.y; w[k] = 0.15; guess[k] = true;
      }
    }
    i = b;
  }

  // Readings that still sit off the smooth line lose their say, bit by bit.
  for (let round = 0; round < 4; round++) {
    path = fit(w.map((v, i) => {
      if (!v || guess[i]) return v;
      const e = Math.hypot(X[i] - path[i].x, Y[i] - path[i].y) / (torso * TRUST);
      return v / Math.pow(1 + e * e, 2);
    }));
  }
  const seen = R.map((q, i) => !!q && q.from !== 'guess' && Math.hypot(q.x - path[i].x, q.y - path[i].y) < torso * 0.25);
  return { path, seen, used: R.map((q, i) => seen[i] ? q.from : null) };
}

/**
 * Put the traced hands back on the golfer: both wrists ride along the path a
 * grip apart, and an elbow that belonged to a bad wrist is placed from the
 * nearest good arm shape. Edits `frames` in place.
 */
export function applyHands(frames, raw, tr, { torso, from, to }) {
  const n = frames.length;
  const good = (i, side) => raw[i] && raw[i].l && raw[i].r && tr.used[i] === 'both' && dist(raw[i].l, raw[i].r) < torso * TOGETHER ? raw[i][side] : null;
  // How each wrist sits from the middle of the grip, averaged over good frames.
  const offs = frames.map((_, i) => { const l = good(i, 'l'), r = good(i, 'r'); return l && r ? { x: (l.x - r.x) / 2, y: (l.y - r.y) / 2 } : null; });
  const span = Math.max(3, Math.round((to - from) / 12));
  const offAt = (i) => {
    for (let s = span; s < n * 2; s *= 2) {
      const L = offs.slice(Math.max(0, i - s), i + s + 1).filter(Boolean);
      if (L.length >= 3) return { x: median(L.map(q => q.x)), y: median(L.map(q => q.y)) };
    }
    return { x: 0, y: 0 };
  };
  const O = frames.map((_, i) => offAt(i));
  const Os = O.map((_, i) => { const L = O.slice(Math.max(0, i - span), i + span + 1); return { x: L.reduce((s, q) => s + q.x, 0) / L.length, y: L.reduce((s, q) => s + q.y, 0) / L.length }; });

  const arms = [[11, 13, LW, 'l', 1], [12, 14, RW, 'r', -1]];
  const bend = arms.map(([s, e, w, side]) => frames.map((f, i) => {
    const q = raw[i] && raw[i][side];
    const trusted = q && !f.p[e].f && tr.seen[i] && dist(q, { x: tr.path[i].x, y: tr.path[i].y }) < torso * 0.3;
    if (!trusted) return null;
    const a = f.p[s], ux = q.x - a.x, uy = q.y - a.y, L = ux * ux + uy * uy;
    if (L < torso * torso * 0.02) return null;
    const dx = f.p[e].x - a.x, dy = f.p[e].y - a.y;
    return { a: (dx * ux + dy * uy) / L, b: (dy * ux - dx * uy) / L, L: Math.sqrt(L) };   // elbow in the arm's own frame
  }));

  for (let i = from; i <= to; i++) {
    const p = frames[i].p, c = tr.path[i], o = Os[i];
    arms.forEach(([s, e, w, side, sign], k) => {
      const lost = !tr.used[i] || (tr.used[i] !== 'both' && tr.used[i] !== side);
      const before = p[w];
      p[w] = { x: c.x + o.x * sign, y: c.y + o.y * sign, v: before.v };
      if (lost) p[w].f = 1;
      if (bend[k][i]) return;
      let a = i - 1, b = i + 1; while (a >= 0 && !bend[k][a]) a--; while (b < n && !bend[k][b]) b++;
      const A = bend[k][a], Z = bend[k][b]; if (!A && !Z) return;
      const t = A && Z ? (i - a) / (b - a) : 0, u = A || Z, v = Z || A;
      const ka = u.a + (v.a - u.a) * t, kb = u.b + (v.b - u.b) * t, Lref = u.L + (v.L - u.L) * t;
      const sh = p[s], ux = p[w].x - sh.x, uy = p[w].y - sh.y, L = Math.hypot(ux, uy) || 1e-6, side2 = Math.min(1.5, Lref / L);
      p[e] = { x: sh.x + ka * ux - kb * uy * side2, y: sh.y + ka * uy + kb * ux * side2, v: p[e].v, f: 1 };
    });
  }
}
