// node --test swing-app/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSwing, hands } from '../js/analysis.js';
import { findSwing, clicks } from '../js/pose.js';
import { readFileSync } from 'node:fs';
import { film } from './golfer.mjs';

const run = (o, extra = {}) => { const f = film(o); const A = analyzeSwing(f.frames, { view: o.view || 'face', hand: o.hand || 'right', ...extra }); A.m = Object.fromEntries(A.metrics.map(m => [m.key, m])); A.truth = f.truth; return A; };
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: got ${a}, expected ${b} +/- ${tol}`);
const keys = (A) => A.faults.map(f => f.key);

for (const fps of [30, 60, 120]) test(`sound face-on swing at ${fps} fps: true angles, no major faults`, () => {
  const A = run({ fps });
  near(A.m.shoulder_turn.value, 90, 8, 'shoulder turn');
  near(A.m.hip_turn.value, 45, 6, 'hip turn');
  near(A.m.xfactor.value, 45, 9, 'separation');
  near(A.m.sway.value, 1, 0.8, 'sway');
  near(A.m.tempo.value, 0.8 / 0.26, 0.7, 'tempo');
  near(A.frames[A.phases.impact].t, A.truth.impact, 0.04, 'impact time');
  assert.deepEqual(A.faults.filter(f => f.sev === 2), []);
  assert.ok(A.score >= 85, `score ${A.score}`);
});

test('tempo is unbiased from both camera angles', () => {
  for (const view of ['face', 'dtl']) for (const fps of [30, 60, 120]) for (const back of [0.65, 0.8, 0.95]) {
    const A = run({ view, fps, back });
    near(A.m.tempo.value, back / 0.26, fps === 30 ? 0.75 : 0.6, `tempo ${view} ${fps}fps back ${back}`);
  }
});

test('left-hander reads the same as a right-hander', () => {
  const R = run({}), L = run({ hand: 'left' });
  for (const k of ['shoulder_turn', 'hip_turn', 'sway', 'hip_shift', 'tilt', 'reverse_spine']) near(L.m[k].value, R.m[k].value, 2.5, k);
});

test('slow-mo is recognised and real times are recovered', () => {
  for (const [fps, stretch] of [[120, 4], [240, 8]]) {
    const A = run({ fps, stretch });
    assert.equal(A.phases.slow, stretch);
    near(A.m.tempo.value, 0.8 / 0.26, 0.6, 'tempo');
    near(A.m.shoulder_turn.value, 90, 8, 'shoulder turn');
  }
});

test('practice swing first: analyses the real one', () => {
  const f = film({ practice: true });
  const sw = findSwing(f.frames.filter((_, i) => i % 6 === 0));
  near(sw.t, f.truth.impact, 0.25, 'scout peak');
  const A = analyzeSwing(f.frames, { view: 'face' });
  near(A.frames[A.phases.impact].t, f.truth.impact, 0.04, 'impact');
  near(A.frames[A.phases.top].t, f.truth.top, 0.09, 'top');
});

test('each built-in fault is found, and named correctly', () => {
  assert.ok(keys(run({ sway: 5.5 })).includes('sway'));
  assert.ok(keys(run({ shift: -1 })).includes('hang_back'));
  assert.ok(keys(run({ shoulder: 55, hip: 30 })).includes('short_turn'));
  assert.ok(keys(run({ hip: 14 })).includes('tight_hips'));
  assert.ok(keys(run({ hip: 72 })).includes('no_separation'));
  assert.ok(keys(run({ leadArmTop: 125 })).includes('bent_lead_arm'));
  assert.ok(keys(run({ leadArmThrough: 105 })).includes('chicken_wing'));
  assert.ok(keys(run({ spineTop: -12 })).includes('reverse_spine'));
  assert.ok(keys(run({ view: 'dtl', hipsIn: 5 })).includes('early_ext'));
  assert.ok(keys(run({ view: 'dtl', rise: 14 })).includes('lose_posture'));
  assert.ok(keys(run({ back: 0.4 })).includes('tempo_rushed'));
});

test('a fault lowers the score', () => {
  assert.ok(run({ sway: 6, shift: -2 }).score < run({}).score - 15);
});

test('firing order: right order passes, arms-first is caught, 30 fps is not judged', () => {
  assert.equal(run({ fps: 120 }).m.sequence.status, 'good');
  assert.ok(keys(run({ fps: 120, armsFirst: true })).includes('arms_first'));
  assert.ok(run({ fps: 30 }).m.sequence.conf < 0.45);
  assert.ok(!keys(run({ fps: 30, armsFirst: true })).includes('arms_first'));
});

test('hands lost to blur: impact readings lose confidence', () => {
  const a = run({ fps: 60 }), b = run({ fps: 60, blur: 0.09 });
  assert.ok(b.m.hands_ahead.conf < a.m.hands_ahead.conf);
});

test('no 3D data (older saved swings) still analyses', () => {
  const f = film({}); f.frames.forEach(x => { delete x.r; });
  const A = analyzeSwing(f.frames, { view: 'face' });
  assert.ok(A.metrics.some(m => m.key === 'shoulder_turn'));
  assert.ok(!A.metrics.some(m => m.key === 'sequence'));
});

test('someone standing still is not a swing', () => {
  const f = film({}); assert.throws(() => analyzeSwing(f.frames.slice(0, 35), { view: 'face' }), (e) => e.noSwing === true);
});

test('impact click is found in noise and snaps impact', () => {
  const rate = 44100, x = new Float32Array(rate * 3); let s = 3;
  for (let i = 0; i < x.length; i++) { s = (s * 16807) % 2147483647; x[i] = (s / 2147483647 - 0.5) * 0.02 + Math.sin(i / 60) * 0.1; }
  for (let i = 0; i < 300; i++) x[Math.round(1.76 * rate) + i] += Math.exp(-i / 60) * (i % 2 ? 0.8 : -0.8);
  const c = clicks(x, rate, 0, 3);
  near(c[0], 1.76, 0.004, 'click');
  const f = film({ fps: 60 });
  const A = analyzeSwing(f.frames, { view: 'face', sounds: [f.truth.impact + 0.02, 0.3] });
  assert.equal(A.phases.impactBySound, true);
  near(A.frames[A.phases.impact].t, f.truth.impact + 0.02, 0.01, 'impact');
});

/* Real slow-motion swings by a skilled golfer, as tracked by the app. Source:
   Wikimedia Commons "Suvichaya Vinijchaitham Golf Swing Slow Mo 2026" (CC0).
   Only the landmark numbers are kept. Times below were read off the video. */
const PTS = [0, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
const real = (name) => {
  const d = JSON.parse(readFileSync(new URL(`./real/${name}.json`, import.meta.url)));
  return { view: d.view, frames: d.f.map(([t, p, r]) => {
    if (!p) return { t, p: null, r };
    const out = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
    PTS.forEach((j, i) => { out[j] = { x: p[i * 3] / 1e3, y: p[i * 3 + 1] / 1e3, v: p[i * 3 + 2] / 9 }; });
    return { t, p: out, r };
  }) };
};

test('real iron swing, face-on: right moments, no invented faults', () => {
  const s = real('iron-face'), A = analyzeSwing(s.frames, { view: s.view });
  const at = (k) => A.frames[A.phases[k]].t;
  assert.ok(at('address') > 17.2, 'setup is not read from the previous shot');
  near(at('top'), 24.5, 0.5, 'top'); near(at('impact'), 26.75, 0.2, 'impact');
  assert.ok(A.phases.slow > 1, 'slow-mo spotted');
  assert.deepEqual(A.faults.filter(f => f.sev === 2), []);
  assert.ok(A.score >= 85, `score ${A.score}`);
});

test('real driver swing, down the line, clip starts on a cut: finds the swing', () => {
  const s = real('driver-dtl'), A = analyzeSwing(s.frames, { view: s.view });
  const at = (k) => A.frames[A.phases[k]].t;
  near(at('top'), 42.3, 0.8, 'top'); near(at('impact'), 44.5, 0.4, 'impact');
});

test('the same real swings squeezed to normal speed still read well', () => {
  for (const name of ['iron-face', 'driver-dtl']) for (const keep of [2, 4]) {
    const s = real(name), frames = s.frames.filter((_, i) => i % keep === 0).map(f => ({ ...f, t: f.t / 8 }));
    const A = analyzeSwing(frames, { view: s.view }), sec = (k) => A.frames[A.phases[k]].t * 8;
    const msg = `${name} at ${120 / keep} fps`;
    near(sec('top'), name === 'iron-face' ? 24.5 : 42.3, 0.9, `${msg} top`);
    near(sec('impact'), name === 'iron-face' ? 26.75 : 44.5, 0.5, `${msg} impact`);
    assert.ok(A.score >= 80, `${msg} score ${A.score}: ${A.faults.map(f => f.key + f.sev)}`);
  }
});

test('a clip with another shot before and after the swing reads only the swing', () => {
  const s = real('driver-dtl-cuts'), A = analyzeSwing(s.frames, { view: s.view });
  const at = (k) => A.frames[A.phases[k]].t;
  assert.ok(at('address') > 35.25, 'setup is not read from the previous shot');
  near(at('top'), 42.3, 0.5, 'top');
  near(at('impact'), 44.7, 0.4, 'impact');
  assert.ok(at('finish') < 51.4, 'finish is not read from the next shot');
  assert.ok(A.score >= 85, `score ${A.score}: ${A.faults.map(f => f.key + f.sev)}`);
});

// The same real swing blurred to normal speed (a phone at 30 and 60 fps), then
// tracked again. Wrist readings are then broken on purpose.
const blurred = (name) => {
  const d = JSON.parse(readFileSync(new URL(`./real/blur-${name}.json`, import.meta.url)));
  return d.f.map(([t, p, r]) => {
    const out = Array.from({ length: 33 }, () => ({ x: 0, y: 0, v: 0 }));
    d.ids.forEach((j, i) => { out[j] = { x: p[i * 3], y: p[i * 3 + 1], v: p[i * 3 + 2] }; });
    return { t, p: out, r };
  });
};
const TORSO = 0.15;
const breaks = {
  'one wrist jumps to the hip for 0.4 s': [0.4, (p) => { p[15] = { x: p[23].x, y: p[23].y + 0.03, v: 0.8 }; }],
  'one wrist flies around for 0.3 s': [0.3, (p, i) => { p[16] = { x: p[11].x + [0.05, -0.06, 0.09, -0.07][i % 4], y: p[11].y + [0.1, -0.1, 0.02][i % 3], v: 0.6 }; }],
  'both hands unreadable for 0.2 s': [0.2, (p) => { [13, 14, 15, 16].forEach(j => { p[j] = { ...p[j], v: 0.05 }; }); }]
};
for (const [what, [dur, spoil]] of Object.entries(breaks)) test(`hand path stays true and smooth when ${what}`, () => {
  for (const name of ['face30', 'face60', 'dtl30', 'dtl60']) {
    const view = name.slice(0, -2), ref = analyzeSwing(blurred(name), { view }), T = (k) => ref.frames[ref.phases[k]].t;
    const truth = new Map(ref.frames.map(f => [f.t, hands(f.p)]));
    for (const [where, c] of [['backswing', (T('address') + T('top')) / 2], ['top', T('top')]]) {
      const F = blurred(name);
      F.forEach((f, i) => { if (Math.abs(f.t - c) <= dur / 2) spoil(f.p, i); });
      const A = analyzeSwing(F, { view });
      const off = A.frames.filter(f => f.t >= T('address') && f.t <= T('finish')).map(f => Math.hypot(hands(f.p).x - truth.get(f.t).x, hands(f.p).y - truth.get(f.t).y) / TORSO);
      assert.ok(Math.max(...off) < 0.65, `${name} ${where}: path is off by ${Math.max(...off).toFixed(2)} torso lengths`);
      near(A.frames[A.phases.top].t, T('top'), 0.12, `${name} ${where} top`);
    }
  }
});

test('walking up to the camera after the shot is not mistaken for the swing', () => {
  const f = film({ view: 'dtl' }), scout = f.frames.filter((_, i) => i % 5 === 0).map(q => ({ ...q }));
  // The golfer grows as they walk in, legs leave the picture, hands flail.
  const last = scout[scout.length - 1];
  for (let i = 1; i <= 30; i++) {
    const k = 1 + i * 0.06, wave = (i % 4 < 2 ? 1 : -1) * 0.12 * k;
    scout.push({ t: last.t + i / 12, p: last.p.map((q, j) => ({ ...q, x: 0.3 + (q.x - 0.3) * k, y: 0.5 + (q.y - 0.5) * k + (j === 15 || j === 16 ? wave : 0) })) });
  }
  near(findSwing(scout).t, f.truth.impact, 0.5, 'swing');
});
