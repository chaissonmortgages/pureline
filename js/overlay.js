// Draws coaching graphics over the swing: skeleton, swing-plane lines,
// reference lines from address, hand path and live angle readouts.

import { BONES, LM, hands, hipC, shC } from './analysis.js';

const C = {
  lime: '#c8ff5c', turf: '#2fd66b', blue: '#5cc8ff', red: '#ff5c6c',
  gold: '#ffce54', purple: '#b18bff', white: 'rgba(255,255,255,0.85)'
};

function line(ctx, a, b, color, w = 2, dash = null) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = w;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  ctx.restore();
}

// Extend segment A→B across the canvas in both directions from A.
function extend(a, b, W, H) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const k = (W + H) * 2 / (Math.hypot(dx, dy) || 1);
  return [a, [a[0] + dx * k, a[1] + dy * k]];
}

function tag(ctx, x, y, text, color) {
  ctx.save();
  ctx.font = '600 12px -apple-system, Segoe UI, Roboto, sans-serif';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = 'rgba(6,14,10,0.78)';
  ctx.strokeStyle = color; ctx.lineWidth = 1;
  const r = 9;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y - 11, w, 22, r) : ctx.rect(x, y - 11, w, 22);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x + 7, y + 4);
  ctx.restore();
}

function angleArc(ctx, a, b, c, color) {
  const a1 = Math.atan2(a[1] - b[1], a[0] - b[0]);
  const a2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
  let d = a2 - a1;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(b[0], b[1], 22, a1, a1 + d, d < 0); ctx.stroke();
  ctx.restore();
}

// Pose at an exact time, blended between the two nearest tracked frames, so
// the skeleton glides with the video instead of jumping frame to frame.
export function frameIndexAt(frames, t) {
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (frames[m].t <= t) lo = m; else hi = m - 1; }
  return lo;
}

export function poseAt(frames, t) {
  const i = frameIndexAt(frames, t);
  const a = frames[i], b = frames[i + 1];
  if (!b || t <= a.t) return a.p;
  const k = Math.min(1, (t - a.t) / (b.t - a.t || 1));
  return a.p.map((q, j) => {
    const r = b.p[j];
    const o = { x: q.x + (r.x - q.x) * k, y: q.y + (r.y - q.y) * k, v: q.v };
    if (q.f || r.f) o.f = 1;
    return o;
  });
}

export function drawOverlay(ctx, W, H, aspect, A, t, opts) {
  const { frames, geo, phases } = A;
  const p = poseAt(frames, t);
  if (!p) return;
  // opts.view = {z, x, y} zooms and pans. Geometry is projected straight to
  // screen space so lines stay crisp and the same thickness at any zoom.
  const v = opts.view || { z: 1, x: 0, y: 0 };
  const Wz = W * v.z, Hz = H * v.z;
  const P = (q) => [q.x / aspect * Wz + v.x, q.y * Hz + v.y];

  // ---------- reference lines ----------
  if (opts.lines) {
    if (geo.view === 'dtl') {
      const B = P(geo.ball);
      const shaft = extend(B, P(geo.shaftPlane[1]), Wz, Hz);
      const shoulder = extend(B, P(geo.shoulderPlane[1]), Wz, Hz);
      // shaded "slot" between the planes
      ctx.save();
      ctx.fillStyle = 'rgba(200,255,92,0.07)';
      ctx.beginPath();
      ctx.moveTo(...shaft[0]); ctx.lineTo(...shaft[1]); ctx.lineTo(...shoulder[1]); ctx.closePath();
      ctx.fill();
      ctx.restore();
      line(ctx, ...shaft, C.lime, 2.5);
      line(ctx, ...shoulder, C.gold, 2.5);
      ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(B[0], B[1], 5, 0, 7); ctx.fill(); ctx.restore();

      // butt line at address (early extension check)
      const bx = geo.addrHipBack / aspect * Wz + v.x;
      line(ctx, [bx, P(geo.addrSpine[0])[1] - Hz * 0.12], [bx, P(geo.addrSpine[0])[1] + Hz * 0.2], C.blue, 2, [6, 6]);
      // address spine line (ghost) + head height line
      line(ctx, ...extend(P(geo.addrSpine[0]), P(geo.addrSpine[1]), Wz * 0.12, Hz * 0.12), 'rgba(92,200,255,0.5)', 2, [4, 6]);
      const ny = geo.addrNoseY * Hz + v.y - Hz * 0.045;
      line(ctx, [P(geo.addrSpine[1])[0] - Wz * 0.08, ny], [P(geo.addrSpine[1])[0] + Wz * 0.22, ny], 'rgba(255,255,255,0.35)', 1.5, [3, 5]);

      // current spine line
      const hc = P(hipC(p)), sc = P(shC(p));
      line(ctx, hc, sc, C.blue, 3);
    } else {
      // Face-on: sway lines at address hip edges, head box.
      const hipsX = geo.addrHips.map(q => P(q)[0]);
      const outer = [Math.min(...hipsX) - Wz * 0.015, Math.max(...hipsX) + Wz * 0.015];
      const y0 = P(geo.addrHips[0])[1] - Hz * 0.1, y1 = y0 + Hz * 0.42;
      outer.forEach(x => line(ctx, [x, y0], [x, y1], C.blue, 2, [6, 6]));
      const n = P(geo.addrNose);
      const r = geo.sw0 / aspect * Wz * 0.32;
      ctx.save(); ctx.strokeStyle = C.gold; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(n[0], n[1], r, 0, 7); ctx.stroke(); ctx.restore();
      // shoulder line
      line(ctx, P(p[LM.ls]), P(p[LM.rs]), C.gold, 2.5);
      line(ctx, P(p[LM.lh]), P(p[LM.rh]), C.purple, 2.5);
    }
  }

  // ---------- hand path ----------
  // Drawn as a smooth curve through the traced hand positions, up to the
  // current moment. Dotted where the hands couldn't be read and are estimated.
  if (opts.path) {
    const endT = Math.min(t, frames[phases.finish].t);
    const guessed = (i) => !!(frames[i].p[LM.lw].f && frames[i].p[LM.rw].f);
    const seg = (from, to, color) => {
      const pts = [], est = [];
      for (let i = from; i <= to && i < frames.length; i++) { if (frames[i].t > endT) break; pts.push(P(hands(frames[i].p))); est.push(guessed(i)); }
      if (frames[to] && frames[to].t > endT && endT > frames[from].t) { pts.push(P(hands(p))); est.push(est[est.length - 1]); }
      if (pts.length < 2) return;
      ctx.strokeStyle = color;
      // Ignore one-frame flickers so the dotted parts read as clean stretches.
      for (let i = 1; i < est.length - 1; i++) if (est[i - 1] === est[i + 1]) est[i] = est[i - 1];
      let at = pts[0], dotted = est[0];
      const start = () => { ctx.setLineDash(dotted ? [2, 7] : []); ctx.beginPath(); ctx.moveTo(...at); };
      start();
      for (let i = 1; i < pts.length - 1; i++) {
        if (est[i] !== dotted) { ctx.stroke(); dotted = est[i]; start(); }
        at = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], ...at);
      }
      ctx.lineTo(...pts[pts.length - 1]);
      ctx.stroke();
    };
    ctx.save(); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    seg(phases.address, phases.top, 'rgba(255,255,255,0.75)');
    seg(phases.top, phases.impact, C.red);
    seg(phases.impact, phases.finish, 'rgba(255,255,255,0.3)');
    ctx.restore();
  }

  // ---------- skeleton ----------
  // Points the tracker lost (blur) and we filled in are drawn faded so you
  // can tell measured from estimated.
  if (opts.skeleton) {
    ctx.save();
    ctx.shadowColor = 'rgba(200,255,92,0.6)'; ctx.shadowBlur = 8;
    BONES.forEach(([a, b]) => line(ctx, P(p[a]), P(p[b]), (p[a].f || p[b].f) ? 'rgba(200,255,92,0.35)' : 'rgba(200,255,92,0.9)', 3, (p[a].f || p[b].f) ? [4, 4] : null));
    ctx.restore();
    [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].forEach(i => {
      const [x, y] = P(p[i]);
      ctx.globalAlpha = p[i].f ? 0.4 : 1;
      ctx.fillStyle = '#081712'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
      ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  // ---------- live angle readouts ----------
  if (opts.angles) {
    if (geo.view === 'dtl') {
      const hc = hipC(p), sc = shC(p);
      const sp = Math.round(Math.atan2(Math.abs(sc.x - hc.x), hc.y - sc.y) * 180 / Math.PI);
      const [x, y] = P(hc);
      tag(ctx, x + 10, y - 22, `Spine ${sp}°`, C.blue);
    } else {
      const lead = geo.lead;
      const a = P(p[lead.s]), b = P(p[lead.e]), c = P(p[lead.w]);
      angleArc(ctx, a, b, c, C.lime);
      const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
      const ang = Math.round(Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)))) * 180 / Math.PI);
      tag(ctx, b[0] + 12, b[1], `Lead arm ${ang}°`, C.lime);
      const ls = P(p[LM.ls]), rs = P(p[LM.rs]);
      const tilt = Math.round(Math.abs(Math.atan2(ls[1] - rs[1], Math.abs(ls[0] - rs[0])) * 180 / Math.PI));
      tag(ctx, Math.max(ls[0], rs[0]) + 10, (ls[1] + rs[1]) / 2 - 26, `Shoulders ${tilt}°`, C.gold);
    }
  }
}

// Label for the current moment. Phase moments get a small time window so
// Impact shows as a moment, not a range.
export function phaseAt(phases, frames, t) {
  const at = (k) => phases[k] != null && Math.abs(frames[phases[k]].t - t) <= 0.035;
  if (at('impact')) return 'Impact';
  if (!phases.finishClipped && t >= frames[phases.finish].t - 0.02) return 'Finish';
  if (t > frames[phases.impact].t) return 'Follow-through';
  if (phases.delivery != null && t >= frames[phases.delivery].t) return 'Delivery';
  if (Math.abs(frames[phases.top].t - t) <= 0.06) return 'Top';
  if (t > frames[phases.top].t) return 'Downswing';
  if (t > frames[phases.address].t + 0.03) return 'Backswing';
  return 'Address';
}

// The one phase chip to light up: the nearest phase moment, if we're close.
export function nearestPhase(phases, frames, t, keys) {
  let best = null, bd = Infinity;
  keys.forEach(k => {
    if (phases[k] == null) return;
    const d = Math.abs(frames[phases[k]].t - t);
    if (d < bd) { bd = d; best = k; }
  });
  return bd <= 0.08 ? best : null;
}
