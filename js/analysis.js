// Swing analysis from 2D pose landmarks.
//
// Input frames: [{ t, p: [33 × {x, y, v}] | null }] where x is pre-scaled by
// the video aspect ratio so x and y share units (y in 0..1 of frame height).
// Landmark indices follow MediaPipe Pose (33-point) numbering.
//
// All "inch" values are estimates: we scale by typical adult body
// proportions (shoulder width ≈ 16in, hip-to-shoulder ≈ 19in). Good enough
// for coaching ranges; not a launch monitor.

import { traceHands, applyHands } from './hands.js';

export const LM = {
  nose: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16,
  lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28
};

export const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]
];

const SHOULDER_IN = 16;
const TORSO_IN = 19;

const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const deg = (r) => r * 180 / Math.PI;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function angleAt(a, b, c) {
  const v1 = { x: a.x - b.x, y: a.y - b.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
  const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1);
  return deg(Math.acos(clamp(cos, -1, 1)));
}

/* ---------------- frame cleanup ---------------- */

// Fast swings blur the arms, and the tracker sometimes snaps a wrist or elbow
// onto the club, the ball or the background for a frame or two. Cleanup, per
// landmark:
//   1. drop low-confidence points,
//   2. drop limb points that make a bone impossibly long,
//   3. drop one-off spikes (Hampel filter: far from the local median),
//   4. fill the gaps by interpolating in time (marked f: 1 so the overlay can
//      draw them faded),
//   5. zero-phase smoothing, lighter on the hands so real speed survives.
const MIN_VIS = 0.2;
const LIMBS = [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
const ARM_PTS = new Set([13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
const KEY_PTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

const median = (a) => { const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function noSwing(why) {
  const e = new Error(why);
  e.noSwing = true;
  return e;
}

// Feet stay put in a swing. If both ankles and the hips land somewhere else
// for good, the video cut to another shot or the tracker switched to another
// person, so split there and keep the part with the swing in it.
const PLANTED = [23, 24, 27, 28];
function mainScene(frames) {
  const seen = frames.filter(f => f.p), n = seen.length;
  if (n < 20) return frames;
  const torso = median(seen.map(f => dist(mid(f.p[11], f.p[12]), mid(f.p[23], f.p[24])))) || 0.2;
  const at = (a, b) => PLANTED.map(j => { const w = seen.slice(Math.max(0, a), Math.min(n, b)); return { x: median(w.map(f => f.p[j].x)), y: median(w.map(f => f.p[j].y)) }; });
  const starts = [0], ends = [];
  for (let i = 1; i < n - 8; i++) {
    const was = at(i - 5, i), now = at(i + 3, i + 9);
    const moved = was.map((q, k) => dist(q, now[k]) / torso);
    const all = moved.every((m, k) => m > (k < 2 ? 0.25 : 0.4));
    // One foot can land in the same spot by chance, so a big jump of the hips
    // and the other foot counts too.
    const most = Math.min(moved[0], moved[1]) > 0.4 && Math.max(moved[2], moved[3]) > 0.8;
    if (!all && !most) continue;
    // Skip the moment the tracker needs to lock on again.
    let k = i;
    while (k < i + 8 && !PLANTED.every((j, m) => dist(seen[k].p[j], now[m]) < torso * 0.08)) k++;
    ends.push(i); starts.push(k);
    i = k + 4;
  }
  if (!ends.length) return frames;
  ends.push(n);
  const parts = starts.map((a, k) => seen.slice(a, ends[k])).filter(w => w.length >= 12).map(w => {
    const y = w.map(f => (f.p[15].y + f.p[16].y) / 2);
    return { a: w[0].t, b: w[w.length - 1].t, travel: Math.max(...y) - Math.min(...y) };
  });
  if (!parts.length) return frames;
  const most = Math.max(...parts.map(q => q.travel));
  const best = parts.filter(q => q.travel >= most * 0.85).sort((x, y) => (y.b - y.a) - (x.b - x.a))[0];
  return frames.filter(f => f.t >= best.a && f.t <= best.b);
}

export function cleanFrames(all) {
  const frames = mainScene(all);
  const N = frames.length;
  const torsoOk = (p) => p && [11, 12, 23, 24].every(j => p[j].v >= MIN_VIS);
  const valid = frames.filter(f => torsoOk(f.p)).length;
  if (valid < Math.max(8, N * 0.25)) {
    throw noSwing("We couldn't see a golfer in this video. Film your whole body, club and ball, about 10 feet away, in good light.");
  }
  if (valid < Math.max(8, N * 0.6)) {
    throw new Error('We could not see your whole body clearly enough. Film with your full body in frame, in good light, about 10 feet away.');
  }
  const J = frames.find(f => f.p).p.length;
  // ok[i][j]: is landmark j in frame i trustworthy?
  const ok = frames.map(f => Array.from({ length: J }, (_, j) => !!f.p && f.p[j].v >= MIN_VIS));
  const P = frames.map(f => f.p);

  // Body scale for absolute thresholds.
  const torsoLens = [];
  P.forEach((p, i) => { if (torsoOk(p)) torsoLens.push(dist(mid(p[11], p[12]), mid(p[23], p[24]))); });
  const scale = median(torsoLens) || 0.25;

  // 2. bone length gate (2D projections shrink, they never grow much)
  LIMBS.forEach(([a, b]) => {
    const lens = [];
    for (let i = 0; i < N; i++) if (ok[i][a] && ok[i][b]) lens.push(dist(P[i][a], P[i][b]));
    if (lens.length < 5) return;
    const m = median(lens);
    for (let i = 0; i < N; i++) if (ok[i][a] && ok[i][b] && dist(P[i][a], P[i][b]) > m * 1.6) ok[i][b] = false;
  });

  // 3. Hampel spike filter over a ±3 frame window
  const W = 3;
  for (let j = 0; j < J; j++) {
    for (const ax of ['x', 'y']) {
      const flag = [];
      for (let i = 0; i < N; i++) {
        if (!ok[i][j]) continue;
        const win = [];
        for (let k = Math.max(0, i - W); k <= Math.min(N - 1, i + W); k++) if (ok[k][j]) win.push(P[k][j][ax]);
        if (win.length < 4) continue;
        const med = median(win);
        const mad = median(win.map(v => Math.abs(v - med))) * 1.4826;
        if (Math.abs(P[i][j][ax] - med) > Math.max(3 * mad, scale * 0.35)) flag.push(i);
      }
      flag.forEach(i => { ok[i][j] = false; });
    }
  }

  // 4. per-landmark interpolation over time
  const out = frames.map(f => ({ t: f.t, r: f.r || null, p: Array.from({ length: J }, () => ({ x: 0, y: 0, v: 0 })) }));
  let filledKey = 0;
  for (let j = 0; j < J; j++) {
    const idx = [];
    for (let i = 0; i < N; i++) if (ok[i][j]) idx.push(i);
    for (let i = 0; i < N; i++) {
      const o = out[i].p[j];
      if (ok[i][j]) { const q = P[i][j]; o.x = q.x; o.y = q.y; o.v = q.v; continue; }
      if (KEY_PTS.includes(j)) filledKey++;
      o.f = 1;
      if (!idx.length) { o.x = 0; o.y = 0; o.v = 0; continue; }
      // nearest trusted samples either side
      let lo = -1, hi = -1;
      for (const k of idx) { if (k < i) lo = k; else { hi = k; break; } }
      if (lo >= 0 && hi >= 0) {
        const a = P[lo][j], b = P[hi][j];
        const k = (frames[i].t - frames[lo].t) / (frames[hi].t - frames[lo].t || 1);
        o.x = a.x + (b.x - a.x) * k; o.y = a.y + (b.y - a.y) * k; o.v = Math.min(a.v, b.v);
      } else {
        const q = P[lo >= 0 ? lo : hi][j]; o.x = q.x; o.y = q.y; o.v = q.v;
      }
    }
  }

  // 5. zero-phase smoothing. Dense (fast-motion) clips get a wider kernel on
  // the body; arms always get the light one so hand speed isn't flattened.
  const dt = (frames[N - 1].t - frames[0].t) / Math.max(1, N - 1);
  const dense = dt < 0.03;
  const kBody = dense ? [1, 2, 3, 2, 1] : [1, 2, 1];
  const kArm = dense ? [1, 2, 1] : [1];
  const res = out.map((f, i) => ({ t: f.t, r: f.r, p: f.p.map((q, j) => {
    const k = ARM_PTS.has(j) ? kArm : kBody;
    const h = k.length >> 1;
    let sx = 0, sy = 0, sw = 0;
    for (let d = -h; d <= h; d++) {
      const r = out[i + d]; if (!r) continue;
      const w = k[d + h]; sx += r.p[j].x * w; sy += r.p[j].y * w; sw += w;
    }
    const o = { x: sx / sw, y: sy / sw, v: q.v };
    if (q.f) o.f = 1;
    return o;
  }) }));
  // Wrists as first read, for tracing the hand path.
  res.wrists = frames.map((_, i) => ({ l: ok[i][15] ? P[i][15] : null, r: ok[i][16] ? P[i][16] : null }));
  res.quality = {
    pct: Math.round(100 * (1 - filledKey / (N * KEY_PTS.length))),
    fps: Math.round(1 / Math.max(1e-3, dt))
  };
  return res;
}

export const hands = (p) => mid(p[LM.lw], p[LM.rw]);
export const hipC = (p) => mid(p[LM.lh], p[LM.rh]);
export const shC = (p) => mid(p[LM.ls], p[LM.rs]);

/* ---------------- phase detection ---------------- */

// Real downswings take about a quarter of a second. A clip where the hands
// both move slowly and take much longer than that is slow motion, so work out
// how much time was stretched (2x, 4x, 8x).
function slowFactor(peakSpeed, torso, tDown) {
  const v = peakSpeed / torso;              // torso lengths per second
  // Full-speed hands do 12-25 torso lengths a second.
  if (v > 12 || tDown < 0.5) return 1;
  const k = tDown / 0.27;
  return [2, 4, 8].reduce((a, b) => Math.abs(Math.log(b / k)) < Math.abs(Math.log(a / k)) ? b : a);
}

export function detectPhases(frames, { sounds = [], slow = null, skip = [] } = {}) {
  const N = frames.length;
  const H = frames.map(f => hands(f.p));
  const fps = (N - 1) / Math.max(0.1, frames[N - 1].t - frames[0].t);
  const sc = slow || 1;                      // stretch every time constant with the clip
  // Speed over ~50ms so dense (60 fps) clips aren't dominated by jitter.
  const lag = Math.max(1, Math.round(fps * 0.05 * sc));
  const speed = H.map((h, i) => {
    const a = Math.max(0, i - lag);
    return i === 0 ? 0 : dist(h, H[a]) / Math.max(1e-3, frames[i].t - frames[a].t);
  });

  // Someone standing in frame isn't a swing: the hands have to travel a good
  // way up and down relative to the body.
  const torso = median(frames.map(f => dist(hipC(f.p), shC(f.p)))) || 0.2;
  const ys = H.map(h => h.y);
  if (Math.max(...ys) - Math.min(...ys) < torso * 0.7) {
    throw noSwing("We found a person but no golf swing. Trim the clip to one full swing, from address to finish.");
  }

  // The downswing: hands at their fastest between a high point and a low point.
  // Speed alone isn't enough. In slow motion, a wrist that flickers for a frame
  // at the top looks quicker than the real downswing, so a burst only counts if
  // the hands actually drop a long way around it.
  const span = Math.max(...ys) - Math.min(...ys);
  const around = (peak) => {
    // Top: highest hands before the peak. Once we know the clip's real speed,
    // only look back as far as a downswing can last, so the finish of a
    // practice swing can't be mistaken for the top.
    const from = slow ? frames[peak].t - 0.8 * sc : -Infinity;
    let top = peak;
    for (let i = peak; i >= 0 && frames[i].t >= from; i--) {
      if (H[i].y <= H[top].y) top = i;
      // Hands well below the high point again: that's the takeaway, so
      // anything earlier belongs to another swing.
      else if (H[i].y - H[top].y > span * 0.75) break;
    }
    // Impact: lowest hands between top and a little after the peak.
    let end = Math.min(N - 1, peak + Math.max(2, Math.round(fps * 0.12 * sc)));
    // Slow-mo not worked out yet: follow the hands for as long as they drop.
    if (!slow) while (end < N - 1 && H[end + 1].y > H[end].y) end++;
    let impact = Math.min(N - 1, top + 1);
    for (let i = top + 1; i <= end; i++) if (H[i].y > H[impact].y) impact = i;
    return { peak, top, impact, drop: H[impact].y - H[top].y };
  };
  // Fastest first; skip the clip edges, where the tracker is still locking on.
  const bursts = [];
  for (let i = 1; i < N - 1; i++) if (speed[i] >= speed[i - 1] && speed[i] >= speed[i + 1]) bursts.push(i);
  bursts.sort((m, n) => speed[n] - speed[m]);
  const tries = bursts.slice(0, 60).map(around);
  const real = tries.filter(q => q.drop > span * 0.6);
  const swing = real.find(q => !skip.some(t => Math.abs(t - frames[q.impact].t) < 0.15 * sc)) || real[0] || tries[0] || around(Math.min(1, N - 1));
  const peak = swing.peak;
  let { top, impact } = swing;

  // With a driver the hands bottom out just before the ball, still moving
  // toward it. Seen from the front, carry on a hair toward where they started.
  if (slow) {
    const start = H[Math.max(0, top - Math.round(fps * 0.9 * sc))], away = H[top].x - start.x;
    const until = Math.min(N - 2, impact + Math.round(fps * 0.012 * sc));
    if (Math.abs(away) > torso * 0.5) while (impact < until && (H[impact].x - start.x) * Math.sign(away) > torso * 0.03) impact++;
  }

  if (!slow) {
    const k = slowFactor(speed[peak], torso, frames[impact].t - frames[top].t);
    return detectPhases(frames, { sounds, slow: k, skip });
  }

  // The hands often float at the top. The real turnaround is where they are
  // slowest while still near their highest point.
  const nearTop = H[top].y + torso * 0.06;
  for (let i = top, a = top; i < impact && H[i].y <= nearTop && frames[i].t - frames[a].t < 0.12 * sc; i++) {
    if (speed[Math.min(N - 1, i + (lag >> 1))] < speed[Math.min(N - 1, top + (lag >> 1))] * 0.9) top = i;
  }

  // If we heard the ball, trust the sound over blurry hands. Range noise is
  // everywhere, so only a click very close to our own estimate counts, and
  // slow-mo sound is stretched, so skip it there.
  let impactBySound = false;
  if (sc === 1 && sounds.length) {
    const near = sounds.filter(t => Math.abs(t - frames[impact].t) <= 0.08);
    if (near.length) {
      const t = near.reduce((a, b) => Math.abs(b - frames[impact].t) < Math.abs(a - frames[impact].t) ? b : a);
      let k = impact;
      for (let i = top + 1; i < N; i++) if (Math.abs(frames[i].t - t) < Math.abs(frames[k].t - t)) k = i;
      impact = k; impactBySound = true;
    }
  }

  // Address: walk back from the top until the hands stop moving.
  // Takeaways start slowly, so the "still" threshold has to be low or the
  // backswing gets clipped and tempo reads as rushed.
  const still = speed[peak] * 0.03;
  let address = top;
  while (address > 0 && (speed[address] > still || H[address].y < H[top].y + (H[impact].y - H[top].y) * 0.8)) address--;
  // That finds clear movement. The first inches of a takeaway are slower
  // still, so keep going back while the (averaged) hands are creeping. Capped,
  // so a waggle before the swing doesn't count as backswing.
  const w = Math.max(1, Math.round(fps * 0.04 * sc));
  const avg = (i) => { let x = 0, y = 0, n = 0; for (let k = Math.max(0, i - w); k <= Math.min(N - 1, i + w); k++) { x += H[k].x; y += H[k].y; n++; } return { x: x / n, y: y / n }; };
  const stepN = Math.max(1, Math.round(fps * 0.1 * sc)), cap = address - Math.round(fps * 0.25 * sc);
  while (address > Math.max(0, cap) && dist(avg(address), avg(Math.max(0, address - stepN))) > torso * 0.012) address--;

  // Even so, the start is always spotted late: from down the line the hands
  // first move straight away from the camera. A backswing speeds up and slows
  // down about evenly, so the arm's halfway angle gives a second estimate of
  // the start. Move halfway toward it when it says we were late.
  const reach = H[address].y - shC(frames[address].p).y;
  const armAngle = (i) => deg(Math.acos(clamp((H[i].y - shC(frames[i].p).y) / (reach || 1), -1, 1)));
  const half = armAngle(top) / 2;
  for (let i = address; i < top; i++) if (armAngle(i) >= half) {
    const even = 2 * i - top;
    if (even < address) address = Math.max(0, Math.round((address + even) / 2));
    break;
  }

  // Finish: highest hands after impact. It has to be a separate moment from
  // impact; if the clip stops right after impact we say so instead of
  // stacking the two phases on the same frame.
  const minGap = Math.max(1, Math.round(fps * 0.15 * sc));
  let finish = Math.min(N - 1, impact + minGap);
  for (let i = finish; i < N; i++) if (H[i].y < H[finish].y) finish = i;
  const finishClipped = finish - impact < minGap || H[finish].y > (H[top].y + H[impact].y) / 2;

  if (!(address < top && top < impact && impact <= finish) || impact - top < 1 || top - address < 2) {
    // Could be a cut in the video or someone walking in. Try the next burst.
    if (skip.length < 4) return detectPhases(frames, { sounds, skip: [...skip, frames[impact].t] });
    throw noSwing('We could not find a full swing in this clip. Trim it to one swing, from address to finish, and try again.');
  }

  const ph = { address, top, impact, finish, finishClipped, slow: sc, impactBySound };
  // In-between checkpoints: hands at chest height going back, halfway down,
  // and hands at chest height going through.
  const chest = (i) => shC(frames[i].p).y * 0.75 + hipC(frames[i].p).y * 0.25;
  for (let i = address + 1; i < top; i++) if (H[i].y <= chest(i)) { ph.halfway = i; break; }
  const midY = (H[top].y + H[impact].y) / 2;
  for (let i = top + 1; i < impact; i++) if (H[i].y >= midY) { ph.delivery = i; break; }
  for (let i = impact + 1; i < finish; i++) if (H[i].y <= chest(i)) { ph.release = i; break; }
  return ph;
}

// Find the swing, trace one smooth hand path through it (hands.js), then find
// the swing again from the cleaned-up hands. Returns the phases.
export function steadyHands(frames, { sounds = [], traced = false } = {}) {
  if (traced) return detectPhases(frames, { sounds });
  const N = frames.length, wrists = frames.wrists || frames.map(f => ({ l: f.p[15].f ? null : f.p[15], r: f.p[16].f ? null : f.p[16] }));
  const torso = median(frames.map(f => dist(hipC(f.p), shC(f.p)))) || 0.2;
  const fps = (N - 1) / Math.max(0.1, frames[N - 1].t - frames[0].t);
  let ph = null, err = null;
  try { ph = detectPhases(frames, { sounds }); } catch (e) { err = e; }
  const orig = frames.map(f => f.p);
  for (let round = 0; round < 2; round++) {
    const guess = ph || { address: 0, top: Math.round(N * 0.5), impact: Math.round(N * 0.6), finish: N - 1, slow: 1 };
    const tr = traceHands(wrists, { torso, fps, ph: guess });
    if (!tr) break;
    frames.forEach((f, i) => { f.p = orig[i].slice(); });
    // After the finish a hand often comes off the club, so leave that alone.
    applyHands(frames, wrists, tr, { torso, from: 0, to: ph ? Math.min(N - 1, ph.finish + 1) : N - 1 });
    try { ph = detectPhases(frames, { sounds }); err = null; } catch (e) { if (!ph) { err = e; break; } frames.forEach((f, i) => { f.p = orig[i]; }); break; }
  }
  if (!ph) throw err;
  return ph;
}

/* ---------------- body turn (3D) ---------------- */

// Shoulder and hip turn over time, in degrees away from address, positive in
// the backswing. Null when the tracker gave no 3D data (old saved swings and
// the sample swing).
export function turnSeries(frames, ph) {
  const series = [0, 1].map(k => {
    const raw = frames.map(f => f.r ? f.r[k] : null);
    if (raw.filter(v => v == null || !isFinite(v)).length > raw.length * 0.3) return null;
    for (let i = 0; i < raw.length; i++) if (raw[i] == null || !isFinite(raw[i])) raw[i] = i ? raw[i - 1] : raw.find(v => v != null);
    // unwrap across +/-180
    const u = [raw[0]];
    for (let i = 1; i < raw.length; i++) { let d = raw[i] - raw[i - 1]; while (d > 180) d -= 360; while (d < -180) d += 360; u.push(u[i - 1] + d); }
    // de-spike, then smooth
    const m = u.map((_, i) => median(u.slice(Math.max(0, i - 2), i + 3)));
    const w = [1, 2, 3, 2, 1];
    return m.map((_, i) => { let s = 0, n = 0; w.forEach((q, d) => { const v = m[i + d - 2]; if (v != null) { s += v * q; n += q; } }); return s / n; });
  });
  if (!series[0] || !series[1]) return null;
  const base = (a) => median(a.slice(Math.max(0, ph.address - 3), ph.address + 2));
  const sb = base(series[0]), hb = base(series[1]);
  const sign = Math.sign(series[0][ph.top] - sb) || 1;
  return { sh: series[0].map(v => (v - sb) * sign), hip: series[1].map(v => (v - hb) * sign) };
}

// Blend the 3D turn with what the picture shows (shoulders look narrower as
// they turn). When the two disagree we say so by lowering the confidence.
function blendTurn(three, flat) {
  const ok3 = three != null && three > 5 && three < 150;
  if (ok3 && flat != null) {
    const gap = Math.abs(three - flat);
    // Past ~80 degrees the picture can't tell any more, so lean on 3D.
    const k = flat > 78 ? 0.75 : 0.5;
    return { v: three * k + flat * (1 - k), conf: gap < 15 ? 0.9 : gap < 28 ? 0.65 : 0.4 };
  }
  if (ok3) return { v: three, conf: 0.5 };
  if (flat != null) return { v: flat, conf: 0.55 };
  return null;
}

// Order in which hips, chest and arms hit top speed on the way down. Good
// players fire them in that order. Needs real frame rate: at 30 fps the whole
// downswing is only ~7 frames.
function sequence(frames, ph, turn, lead, fps) {
  if (!turn) return null;
  const arm = frames.map(f => { const h = hands(f.p), s = f.p[lead.s]; return deg(Math.atan2(h.y - s.y, h.x - s.x)); });
  for (let i = 1; i < arm.length; i++) { while (arm[i] - arm[i - 1] > 180) arm[i] -= 360; while (arm[i] - arm[i - 1] < -180) arm[i] += 360; }
  const real = fps * ph.slow;
  const h = Math.max(1, Math.round(real * 0.02));
  const lo = ph.top, hi = Math.min(frames.length - 1 - h, ph.impact + Math.round(real * 0.03));
  const peak = (a) => {
    let bi = lo, bv = -1;
    for (let i = Math.max(h, lo); i <= hi; i++) {
      const v = Math.abs(a[i + h] - a[i - h]) / (frames[i + h].t - frames[i - h].t) * ph.slow;
      if (v > bv) { bv = v; bi = i; }
    }
    return { t: (frames[bi].t - frames[ph.impact].t) * 1000 / ph.slow, v: Math.round(bv) };
  };
  return { hips: peak(turn.hip), chest: peak(turn.sh), arms: peak(arm), frameMs: 1000 / real, conf: real >= 100 ? 0.75 : real >= 48 ? 0.55 : 0.2 };
}

/* ---------------- metric helpers ---------------- */

function grade(value, ideal, warn) {
  if (value >= ideal[0] && value <= ideal[1]) return 'good';
  if (value >= warn[0] && value <= warn[1]) return 'warn';
  return 'bad';
}

// What each measurement belongs to and how much it matters to ball flight.
const META = {
  tempo: ['tempo', 1.2], sequence: ['tempo', 1.3],
  spine: ['setup', 1], knee: ['setup', 0.6], tilt: ['setup', 0.7], stance: ['setup', 0.6],
  head_move: ['backswing', 1], sway: ['backswing', 1.4], shoulder_turn: ['backswing', 1.2], hip_turn: ['backswing', 0.9],
  xfactor: ['backswing', 1], lead_arm: ['backswing', 0.8], reverse_spine: ['backswing', 1.2], head_height: ['backswing', 0.8], top_plane: ['backswing', 1],
  down_path: ['downswing', 1.8], early_ext: ['downswing', 1.6],
  hip_shift: ['impact', 1.5], head_impact: ['impact', 1.1], posture_hold: ['impact', 1.3], hands_ahead: ['impact', 1.2],
  lead_arm_through: ['finish', 1], finish_balance: ['finish', 0.8]
};
export const CATEGORIES = { setup: 'Setup', backswing: 'Backswing', downswing: 'Downswing', impact: 'Impact', finish: 'Finish', tempo: 'Tempo' };
// Below this we show the number but never call it a fault or score it.
export const MIN_CONF = 0.45;

function metric(key, label, value, unit, ideal, warn, phase, extra = {}) {
  return { key, label, value: Math.round(value * 10) / 10, unit, ideal, warn, status: grade(value, ideal, warn), phase, cat: META[key][0], conf: 1, ...extra };
}

// 0..100 for one measurement: full marks in range, sliding down outside it.
function points(m) {
  if (typeof m.value !== 'number') return m.status === 'good' ? 100 : m.status === 'warn' ? 68 : 35;
  const [a, b] = m.ideal, [c, d] = m.warn;
  if (m.value >= a && m.value <= b) return 100;
  const over = m.value < a ? (a - m.value) / Math.max(1e-6, a - c) : (m.value - b) / Math.max(1e-6, d - b);
  const k = isFinite(over) ? over : 2;
  return k <= 1 ? 100 - 35 * k : Math.max(20, 65 - 25 * (k - 1));
}

function scoreSwing(metrics) {
  const used = metrics.filter(m => m.conf >= MIN_CONF);
  const mean = (list) => { const w = list.reduce((s, m) => s + META[m.key][1] * m.conf, 0); return w ? list.reduce((s, m) => s + points(m) * META[m.key][1] * m.conf, 0) / w : null; };
  const cats = {};
  Object.keys(CATEGORIES).forEach(k => { const v = mean(used.filter(m => m.cat === k)); if (v != null) cats[k] = Math.round(v); });
  // A plain average hides one big fault among ten good numbers, so the three
  // weakest areas carry extra weight.
  const worst = used.map(points).sort((a, b) => a - b).slice(0, 3);
  const all = mean(used) ?? 60;
  const total = all * 0.6 + (worst.reduce((a, b) => a + b, 0) / Math.max(1, worst.length)) * 0.4;
  return { total: clamp(Math.round(total), 30, 99), cats };
}

/* ---------------- line geometry for plane checks ---------------- */

// Signed perpendicular distance of P from line A→B. Positive = "above" the
// line on screen (smaller y), independent of line direction.
export function aboveLine(P, A, B) {
  const dx = B.x - A.x, dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  const d = (dx * (P.y - A.y) - dy * (P.x - A.x)) / len;
  // For a rightward line, points above (smaller y) give a negative cross.
  return dx >= 0 ? -d : d;
}

export function estimateBall(p0) {
  const h = hands(p0), hip = hipC(p0);
  const bdir = Math.sign(h.x - hip.x) || 1;
  const ground = Math.max(p0[LM.la].y, p0[LM.ra].y) + 0.01;
  return { x: h.x + bdir * (ground - h.y) * 0.5, y: ground };
}

/* ---------------- main ---------------- */

export function analyzeSwing(rawFrames, { view, hand = 'right', ball = null, cleaned = false, traced = true, sounds = [] }) {
  // `cleaned`: frames already went through cleanFrames (re-analysis after the
  // ball is tapped), so don't smooth them a second time.
  const frames = cleaned ? rawFrames : cleanFrames(rawFrames);
  const ph = steadyHands(frames, { sounds, traced: cleaned && traced });
  const fps = (frames.length - 1) / Math.max(0.1, frames[frames.length - 1].t - frames[0].t);
  const realFps = fps * ph.slow;
  // How sure are we of a reading? Share of the points it uses that were really
  // seen (not filled in) within ~1/30s of that moment.
  const span = Math.max(1, Math.round(realFps * 0.033));
  const seen = (i, pts) => {
    let n = 0, ok = 0;
    for (let k = Math.max(0, i - span); k <= Math.min(frames.length - 1, i + span); k++) pts.forEach(j => { n++; if (!frames[k].p[j].f) ok++; });
    return ok / n;
  };
  const BODY = [LM.ls, LM.rs, LM.lh, LM.rh], WR = [LM.lw, LM.rw];
  // Impact lasts well under a frame at 30 fps, so readings there are looser.
  const atImpact = realFps >= 100 ? 1 : realFps >= 48 ? 0.85 : 0.65;
  const turn = turnSeries(frames, ph);
  const A = frames[ph.address].p, T = frames[ph.top].p, I = frames[ph.impact].p;
  const lead = hand === 'left'
    ? { s: LM.rs, e: LM.re, w: LM.rw, h: LM.rh, k: LM.rk, a: LM.ra }
    : { s: LM.ls, e: LM.le, w: LM.lw, h: LM.lh, k: LM.lk, a: LM.la };
  const trail = hand === 'left'
    ? { s: LM.ls, e: LM.le, w: LM.lw, h: LM.lh, k: LM.lk, a: LM.la }
    : { s: LM.rs, e: LM.re, w: LM.rw, h: LM.rh, k: LM.rk, a: LM.ra };

  // Movements are measured against the feet, so a hand-held camera that drifts
  // doesn't read as a sway. The trail foot comes up after the top; use the
  // lead foot from there on.
  const near = (i, j, ax) => median(frames.slice(Math.max(0, i - 2), i + 3).map(f => f.p[j][ax]));
  const camera = (i) => {
    const feet = i <= ph.top ? [lead.a, trail.a] : [lead.a];
    const d = (ax) => feet.reduce((q, j) => q + near(i, j, ax) - near(ph.address, j, ax), 0) / feet.length;
    return { x: d('x'), y: d('y') };
  };
  const moved = (at, i) => { const c = camera(i), a = at(frames[ph.address].p), b = at(frames[i].p); return { x: b.x - a.x - c.x, y: b.y - a.y - c.y }; };
  // Middle of the head, not the nose: the nose swings around when the face
  // turns even if the head stays put.
  const headAt = (p) => p[7] && p[8] && p[7].v > 0.3 && p[8].v > 0.3 ? mid(p[7], p[8]) : p[LM.nose];

  const metrics = [];
  const tBack = (frames[ph.top].t - frames[ph.address].t) / ph.slow;
  const tDown = Math.max(0.01, frames[ph.impact].t - frames[ph.top].t) / ph.slow;
  const tempo = tBack / tDown;
  metrics.push(metric('tempo', 'Tempo (back : down)', tempo, ':1', [2.6, 3.5], [2.2, 4.0], 'top',
    { detail: `${(tBack).toFixed(2)}s back · ${(tDown).toFixed(2)}s down${ph.slow > 1 ? ' (slow-mo, not scored)' : ''}`,
      // One frame of error on a 0.25s downswing is a big share of the ratio.
      conf: ph.slow > 1 ? 0.4 : ph.impactBySound ? 0.95 : clamp(1.05 - 3 / (realFps * tDown), 0.3, 0.9) }));

  const geo = { view, hand, phases: ph, lead, trail };
  const spineTo = (p, d) => deg(Math.atan2((shC(p).x - hipC(p).x) * d, hipC(p).y - shC(p).y));

  const topFrom = Math.min(ph.top, ph.halfway ?? Math.max(ph.address, ph.top - Math.round(fps * 0.2 * ph.slow)));
  // On real swings the 3D turn often sags once the arms cover the chest near
  // the top. A backswing only ever turns further, so a big sag means the
  // tracker lost it, and anything built on its timing can't be trusted.
  const sag = turn ? Math.max(...turn.sh.slice(topFrom, ph.top + 1)) - turn.sh[ph.top] : 0;
  const addTurn = (flatSh, flatHip) => {
    // Take the fullest turn on the way up, not the turn at the top: hips start
    // back before the hands finish, and see the note on sag above.
    const full = (a) => a && Math.max(...a.slice(topFrom, ph.top + 1));
    const sh = blendTurn(full(turn && turn.sh), flatSh), hip = blendTurn(full(turn && turn.hip), flatHip);
    if (sh) metrics.push(metric('shoulder_turn', 'Shoulder turn', sh.v, '°', [72, 112], [60, 125], 'top', { detail: 'estimated', conf: sh.conf }));
    if (hip) metrics.push(metric('hip_turn', 'Hip turn', hip.v, '°', [30, 62], [20, 74], 'top', { detail: 'estimated', conf: hip.conf }));
    if (sh && hip) metrics.push(metric('xfactor', 'Chest vs hip turn', sh.v - hip.v, '°', [28, 65], [18, 78], 'top', { detail: 'how much more your chest turns', conf: Math.min(sh.conf, hip.conf) * 0.9 }));
  };
  const addSequence = () => {
    const q = sequence(frames, ph, turn, lead, fps);
    if (!q) return;
    // Within a frame and a half counts as a tie, not a wrong order.
    const tol = q.frameMs * 1.5 + 12;
    if (sag > 18 || ph.slow > 1) q.conf = Math.min(q.conf, 0.3);
    const late = q.hips.t > q.chest.t + tol || q.hips.t > q.arms.t + tol, armsEarly = q.arms.t < q.chest.t - tol;
    const order = [['Hips', q.hips.t], ['Chest', q.chest.t], ['Arms', q.arms.t]].sort((a, b) => a[1] - b[1]).map(o => o[0]);
    const n = (late ? 1 : 0) + (armsEarly ? 1 : 0);
    metrics.push({ key: 'sequence', cat: 'tempo', label: 'Firing order', value: n ? order.join(' › ') : 'Hips › Chest › Arms', unit: '', ideal: 'Hips, chest, arms', status: n === 0 ? 'good' : n === 1 ? 'warn' : 'bad',
      phase: 'delivery', conf: q.conf, detail: q.conf < MIN_CONF ? (realFps >= 48 ? 'not clear enough in this clip to score' : 'film at 60 fps or more to score this') : 'which part hits top speed first', raw: q });
  };

  if (view === 'face') {
    const sw0 = dist(A[LM.ls], A[LM.rs]) || 0.1;
    const toIn = (v) => v / sw0 * SHOULDER_IN;
    // Target direction: hands travel away from target in the backswing.
    const dirT = Math.sign(hands(A).x - hands(T).x) || 1;
    geo.dirT = dirT;

    const headBack = toIn(moved(headAt, ph.top).x * dirT);
    metrics.push(metric('head_move', 'Head movement (backswing)', headBack, 'in', [-3, 1.5], [-5, 2.5], 'top',
      { detail: headBack < 0 ? 'moved away from target' : 'moved toward target', conf: seen(ph.top, [LM.nose]) }));

    const hipSway = toIn(-moved(hipC, ph.top).x * dirT);
    metrics.push(metric('sway', 'Hip sway (backswing)', hipSway, 'in', [-1.5, 2.5], [-3, 4], 'top',
      { detail: hipSway > 0 ? 'away from target' : 'toward target', conf: seen(ph.top, BODY) }));

    const hipShift = toIn(moved(hipC, ph.impact).x * dirT);
    metrics.push(metric('hip_shift', 'Hip shift at impact', hipShift, 'in', [1.5, 6.5], [0.5, 8], 'impact',
      { detail: 'toward target (weight shift)', conf: seen(ph.impact, BODY) * atImpact }));

    const headImp = toIn(moved(headAt, ph.impact).x * dirT);
    metrics.push(metric('head_impact', 'Head at impact', headImp, 'in', [-5, 1], [-7, 2.5], 'impact',
      { detail: headImp > 0 ? 'ahead of address' : 'behind address', conf: seen(ph.impact, [LM.nose]) * atImpact }));

    const hw0 = dist(A[LM.lh], A[LM.rh]) || 0.1;
    const flat = (l, r, w) => {
      const widths = frames.slice(topFrom, ph.top + 1).map(f => dist(f.p[l], f.p[r])).sort((a, b) => a - b);
      return deg(Math.acos(clamp(widths[widths.length >> 2] / w, 0, 1)));
    };
    addTurn(flat(LM.ls, LM.rs, sw0), flat(LM.lh, LM.rh, hw0));

    // Spine lean at the top, seen from the front. Leaning toward the target
    // there (reverse spine) is hard on the lower back.
    const lean = -spineTo(T, dirT);
    metrics.push(metric('reverse_spine', 'Spine lean at top', lean, '°', [-2, 20], [-8, 28], 'top',
      { detail: lean < 0 ? 'toward target' : 'away from target', conf: seen(ph.top, BODY) }));

    // Read on the way up, from chest height to near the top. At the very top
    // the lead elbow hides behind the head and a straight arm looks bent.
    const upTo = topFrom + Math.max(1, Math.round((ph.top - topFrom) * 0.6));
    const leadArm = median(frames.slice(topFrom, upTo + 1).map(f => angleAt(f.p[lead.s], f.p[lead.e], f.p[lead.w])));
    metrics.push(metric('lead_arm', 'Lead arm in backswing', leadArm, '°', [145, 180], [128, 180], 'halfway',
      { detail: '180° = fully straight', conf: seen(topFrom, [lead.s, lead.e, lead.w]) * 0.85 }));

    const tilt = deg(Math.atan2(A[trail.s].y - A[lead.s].y, Math.abs(A[trail.s].x - A[lead.s].x)));
    metrics.push(metric('tilt', 'Shoulder tilt at setup', tilt, '°', [3, 16], [0, 20], 'address', { detail: 'trail shoulder lower' }));

    const stance = dist(A[LM.la], A[LM.ra]) / sw0;
    metrics.push(metric('stance', 'Stance width', stance, '×', [0.95, 1.75], [0.75, 2.1], 'address', { detail: 'compared with shoulders', conf: seen(ph.address, [LM.la, LM.ra]) }));

    const ahead = toIn(moved(hands, ph.impact).x * dirT);
    metrics.push(metric('hands_ahead', 'Hands at impact', ahead, 'in', [0, 8], [-2.5, 11], 'impact',
      { detail: ahead < 0 ? 'behind where they started' : 'ahead of where they started', // Without the sound of the strike, impact is a guess to within a frame or
      // two, and the hands cover inches in that time.
        conf: seen(ph.impact, WR) * atImpact * (ph.impactBySound ? 0.9 : 0.5) }));

    if (ph.release != null) {
      // Lowest lead-arm angle between just after impact and chest height.
      let a = 180;
      const from = Math.min(ph.release, ph.impact + Math.max(1, Math.round(realFps * 0.02)));
      for (let i = from; i <= ph.release; i++) a = Math.min(a, angleAt(frames[i].p[lead.s], frames[i].p[lead.e], frames[i].p[lead.w]));
      metrics.push(metric('lead_arm_through', 'Lead arm after impact', a, '°', [142, 180], [122, 180], 'release',
        { detail: '180° = fully straight', conf: seen(ph.release, [lead.s, lead.e, lead.w]) * atImpact * 0.85 }));
    }
    if (!ph.finishClipped) {
      const F = frames[ph.finish].p;
      const over = toIn((hipC(F).x - F[lead.a].x) * dirT);
      metrics.push(metric('finish_balance', 'Hips over lead foot at finish', over, 'in', [-5, 4], [-9, 7], 'finish',
        { detail: over < 0 ? 'behind your lead foot' : 'past your lead foot', conf: seen(ph.finish, [LM.lh, LM.rh, lead.a]) }));
    }
    addSequence();

    geo.sw0 = sw0;
    geo.addrHips = [A[LM.lh], A[LM.rh]];
    geo.addrNose = A[LM.nose];
  } else {
    const torso = dist(hipC(A), shC(A)) || 0.1;
    const toIn = (v) => v / torso * TORSO_IN;
    const bdir = Math.sign(hands(A).x - hipC(A).x) || 1;
    geo.bdir = bdir;

    const spineAt = (p) => deg(Math.atan2(Math.abs(shC(p).x - hipC(p).x), hipC(p).y - shC(p).y));
    const spineA = spineAt(A), spineI = spineAt(I);
    metrics.push(metric('spine', 'Spine angle at setup', spineA, '°', [27, 48], [24, 54], 'address', { detail: 'forward bend from vertical' }));
    metrics.push(metric('posture_hold', 'Posture held at impact', spineI - spineA, '°', [-5, 6], [-9, 10], 'impact',
      { detail: spineI < spineA ? 'stood up' : 'went lower', conf: seen(ph.impact, BODY) * atImpact }));

    const hipToBall = toIn(moved(hipC, ph.impact).x * bdir);
    metrics.push(metric('early_ext', 'Hips toward ball at impact', hipToBall, 'in', [-3, 1.5], [-5, 3], 'impact', { conf: seen(ph.impact, [LM.lh, LM.rh]) * atImpact }));

    const knee = 180 - (angleAt(A[LM.lh], A[LM.lk], A[LM.la]) + angleAt(A[LM.rh], A[LM.rk], A[LM.ra])) / 2;
    metrics.push(metric('knee', 'Knee flex at setup', knee, '°', [12, 32], [7, 40], 'address'));

    const headRise = toIn(-moved(headAt, ph.top).y);
    metrics.push(metric('head_height', 'Head height (backswing)', headRise, 'in', [-2, 2], [-3.5, 3.5], 'top',
      { detail: headRise > 0 ? 'rose' : 'dipped', conf: seen(ph.top, [LM.nose]) }));
    addTurn(null, null);

    // Swing plane lines from the ball: through the hands (shaft plane) and
    // through the shoulders (shoulder / "Hogan" plane).
    const B = ball || estimateBall(A);
    const handsA = hands(A), shoulders = shC(A);
    geo.ball = B;
    geo.shaftPlane = [B, handsA];
    geo.shoulderPlane = [B, shoulders];
    geo.addrHipBack = (bdir > 0 ? Math.min : Math.max)(A[LM.lh].x, A[LM.rh].x) - bdir * torso * 0.12;
    geo.addrSpine = [hipC(A), shC(A)];
    geo.addrNoseY = A[LM.nose].y;

    const topAboveShoulder = toIn(aboveLine(hands(T), B, shoulders));
    const topAboveShaft = toIn(aboveLine(hands(T), B, handsA));
    let topZone = 'on';
    if (topAboveShoulder > 2) topZone = 'steep';
    else if (topAboveShaft < -2) topZone = 'flat';
    metrics.push({ key: 'top_plane', label: 'Hands at top', value: topZone === 'on' ? 'On plane' : topZone === 'steep' ? 'Above plane' : 'Below plane',
      unit: '', ideal: 'Between lines', status: topZone === 'on' ? 'good' : (Math.max(topAboveShoulder, -topAboveShaft) > 5 ? 'bad' : 'warn'), phase: 'top', zone: topZone, cat: 'backswing', conf: seen(ph.top, WR) * 0.9 });

    // Downswing delivery: hands halfway between top and impact height.
    const dIdx = ph.delivery ?? ph.top + 1;
    const D = frames[dIdx].p;
    const downAbove = toIn(aboveLine(hands(D), B, shoulders));
    const downBelowShaft = toIn(-aboveLine(hands(D), B, handsA));
    let pathVal = 0, pathZone = 'on';
    if (downAbove > 0) { pathVal = downAbove; pathZone = 'over'; }
    else if (downBelowShaft > 4) { pathVal = -downBelowShaft; pathZone = 'under'; }
    metrics.push({ key: 'down_path', label: 'Downswing path', value: pathZone === 'on' ? 'In the slot' : pathZone === 'over' ? 'Over the top' : 'Under plane',
      unit: '', ideal: 'Between lines', status: pathZone === 'on' ? 'good' : (Math.abs(pathVal) > 4 ? 'bad' : 'warn'), phase: 'delivery', zone: pathZone, raw: Math.round(pathVal * 10) / 10,
      cat: 'downswing', conf: seen(dIdx, WR) * (realFps >= 48 ? 0.95 : 0.7) });
  }

  const faults = deriveFaults(metrics, view);
  const { total: score, cats } = scoreSwing(metrics);
  metrics.forEach(m => { m.conf = Math.round(m.conf * 100) / 100; });
  return { frames, phases: ph, metrics, faults, score, cats, geo, turn, realFps: Math.round(realFps), quality: frames.quality || rawFrames.quality || null };
}

// Ball-flight-causing faults outrank setup nits at equal severity.
const FAULT_WEIGHT = { over_top: 3.2, early_ext: 3, hang_back: 2.5, arms_first: 2.2, sway: 2, lose_posture: 2, reverse_spine: 2, flip: 1.8, short_turn: 1.5, lunge: 1.5, too_inside: 1.5, no_separation: 1.4, tight_hips: 1.3 };
export const rankFaults = (list) => list.slice().sort((a, b) => (b.sev * 10 + (FAULT_WEIGHT[b.key] || 1)) - (a.sev * 10 + (FAULT_WEIGHT[a.key] || 1)));

function deriveFaults(metrics, view) {
  const by = Object.fromEntries(metrics.map(m => [m.key, m]));
  const out = [];
  const add = (key, m) => { if (m && m.status !== 'good' && m.conf >= MIN_CONF) out.push({ key, sev: m.status === 'bad' && m.conf >= 0.6 ? 2 : 1, metric: m.key, conf: m.conf }); };

  const t = by.tempo;
  if (t && t.status !== 'good') add(t.value < t.ideal[0] ? 'tempo_rushed' : 'tempo_slow', t);

  add('arms_first', by.sequence);
  if (by.shoulder_turn && by.shoulder_turn.value < by.shoulder_turn.ideal[0]) add('short_turn', by.shoulder_turn);
  if (by.hip_turn && by.hip_turn.value < by.hip_turn.ideal[0]) add('tight_hips', by.hip_turn);
  // A short shoulder turn already explains low separation; don't list it twice.
  if (by.xfactor && by.xfactor.value < by.xfactor.ideal[0] && !out.some(f => f.key === 'short_turn')) add('no_separation', by.xfactor);

  if (view === 'face') {
    if (by.reverse_spine && by.reverse_spine.value < by.reverse_spine.ideal[0]) add('reverse_spine', by.reverse_spine);
    if (by.hands_ahead && by.hands_ahead.value < by.hands_ahead.ideal[0]) add('flip', by.hands_ahead);
    add('chicken_wing', by.lead_arm_through);
    if (by.finish_balance && by.finish_balance.value < by.finish_balance.ideal[0]) add('off_balance', by.finish_balance);
    if (by.sway && by.sway.value > by.sway.ideal[1]) add('sway', by.sway);
    if (by.hip_shift && by.hip_shift.value < by.hip_shift.ideal[0]) add('hang_back', by.hip_shift);
    add('head_move', by.head_move);
    if (by.head_impact && by.head_impact.value > by.head_impact.ideal[1]) add('lunge', by.head_impact);
    add('bent_lead_arm', by.lead_arm);
    add('poor_tilt', by.tilt);
  } else {
    add('posture', by.spine);
    if (by.early_ext && by.early_ext.value > by.early_ext.ideal[1]) add('early_ext', by.early_ext);
    if (by.posture_hold && by.posture_hold.value < by.posture_hold.ideal[0]) add('lose_posture', by.posture_hold);
    add('knee_flex', by.knee);
    add('head_height', by.head_height);
    const tp = by.top_plane, dp = by.down_path;
    if (dp && dp.zone === 'over') add('over_top', dp);
    if (dp && dp.zone === 'under') add('too_inside', dp);
    if (tp && tp.zone === 'steep') add('steep_top', tp);
    if (tp && tp.zone === 'flat') add('flat_top', tp);
  }
  return rankFaults(out);
}
