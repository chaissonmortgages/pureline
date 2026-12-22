// node --test swing-app/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSwing } from '../js/analysis.js';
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
