// Cartoon drill illustrations. A little rigged golfer is posed from a few
// angles (arm swing, wrist hinge, turn, tilt...) and each drill is a short
// list of key poses, props and captions. Poses are sampled over time and
// emitted as looping SVG (SMIL) animation, so there's no JS running while
// the art plays and it works offline.
//
// Two camera views, like the swing videos:
//   'fo'  face-on  (golfer faces you, target to the right)
//   'dtl' side-on  (golfer faces right, ball to the right)
// Fitness moves use explicit joint positions (side view).
// Everything is drawn right-handed and mirrored for lefties.

const G = 132;                      // ground line
const VB_W = 200, VB_H = 150;

const COLOR = {
  outline: '#1b2420', skin: '#f6c9a3', skin2: '#e5ad86', cheek: '#ff9c8a', hair: '#5b3b25',
  pants: '#2f4370', pants2: '#263862', belt: '#1c1f26', sole: '#3a3f47',
  shoe: '#ffffff', glove: '#ffffff', shaft: '#d9dfe6', grip: '#262b31', head: '#aeb7c1',
  ball: '#ffffff', stick: '#ff9f43', towel: '#5cc8ff', wall: '#c9ced6', chair: '#a0703f', red: '#ff5c6c', gold: '#ffce54'
};
const SHIRT = { lime: '#c8ff5c', blue: '#5cc8ff', purple: '#b18bff', orange: '#ff9f43', gold: '#ffce54', turf: '#2fd66b', red: '#ff7a85' };

const rad = (d) => d * Math.PI / 180;
const dir = (a) => [-Math.sin(rad(a)), Math.cos(rad(a))];   // 0 = down, 90 = left, 180 = up, -90 = right
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r1 = (v) => Math.round(v * 10) / 10;

// Two-bone IK: elbow/knee position between root and end. Picks the bend that
// sits farther from `away`, which keeps elbows out and knees forward.
function ik(root, end, l1, l2, away) {
  const dx = end[0] - root[0], dy = end[1] - root[1];
  let d = Math.hypot(dx, dy) || 1e-3;
  if (d > l1 + l2) { return add(root, [dx / d, dy / d], l1); }
  d = Math.max(d, Math.abs(l1 - l2) + 0.01);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = root[0] + dx / d * a, my = root[1] + dy / d * a;
  const c1 = [mx - dy / d * h, my + dx / d * h], c2 = [mx + dy / d * h, my - dx / d * h];
  const d1 = Math.hypot(c1[0] - away[0], c1[1] - away[1]), d2 = Math.hypot(c2[0] - away[0], c2[1] - away[1]);
  return d1 > d2 ? c1 : c2;
}

const CLUB_LEN = { driver: 39, iron: 35, wedge: 33, putter: 31, none: 0 };

/* ------------------------------------------------------------------ */
/* Rigs                                                                */
/* ------------------------------------------------------------------ */

const FO_DEF = { x: 0, hx: 0, tilt: 8, bend: 1, turn: 0, hip: 0, arm: 2, hinge: -6, stance: 17, step: 0, toe: 0, armR: 1, kn: 1, club: 'iron', grip: 'both', lift: 0, ball: 2 };

function rigFO(o) {
  const q = { ...FO_DEF, ...o };
  const px = 100 + q.x;
  const pY = G - 44 * (1 - 0.07 * q.kn * q.bend) - q.lift;
  const tf = [100 - q.stance + q.toe * 9, G - q.toe * 4];
  const lf = [100 + q.stance + q.step, G];
  const hw = 8.5 * (1 - 0.35 * Math.abs(q.hip));
  const thip = [px - hw, pY], lhip = [px + hw, pY];
  const L = 34 - 4 * q.bend;
  const u = [-Math.sin(rad(q.tilt)), -Math.cos(rad(q.tilt))];
  const perp = [Math.cos(rad(q.tilt)), -Math.sin(rad(q.tilt))];
  const S = add([px, pY], u, L);
  const sw = 12 * (1 - 0.5 * Math.abs(q.turn));
  const sh = add(S, [-3 * q.turn, 0]);
  const ls = add(sh, perp, sw), ts = add(sh, perp, -sw);
  const head = add(add(S, u, 13), [q.hx, 0]);
  // face-on knees: almost straight, a touch of athletic flex inward
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const lk = add(mid(lhip, lf), [-1.5 * q.kn, 0]);
  const tkm = add(mid(thip, tf), [1.5 * q.kn, 0]);
  const tk = [tkm[0] + q.toe * 8, tkm[1]];
  return { ...arms(q, S, ls, ts, [px, pY - 16]), head, S, ls, ts, thip, lhip, lk, tk, lf, tf, pelvis: [px, pY], face: 'front' };
}

const DTL_DEF = { bend: 38, kn: 22, hipX: 0, arm: -15, hinge: -19, turn: 0, toe: 0, armR: 1, club: 'iron', grip: 'both', lift: 0, ball: 0 };

function rigDTL(o) {
  const q = { ...DTL_DEF, ...o };
  const ankle = [88, G - 2];
  const knee = add(ankle, [Math.sin(rad(q.kn)), -Math.cos(rad(q.kn))], 25);
  const thighA = q.kn + 10 + q.bend * 0.25;
  const pelvis = add(add(knee, [-Math.sin(rad(thighA)), -Math.cos(rad(thighA))], 27), [q.hipX, -q.lift]);
  const u = [Math.sin(rad(q.bend)), -Math.cos(rad(q.bend))];
  const perp = [Math.cos(rad(q.bend)), Math.sin(rad(q.bend))];
  const S = add(pelvis, u, 38);
  const head = add(add(S, u, 10), [5, -2]);
  const ls = add(S, perp, 3), ts = add(S, perp, -3);
  const tf = [ankle[0] - 3 + q.toe * 4, G - 2 - q.toe * 4];
  const tk = q.toe ? add(knee, [6 * q.toe, 2 * q.toe]) : add(knee, [-3, 0]);
  return {
    ...arms({ ...q, dtl: true }, S, ls, ts, add(pelvis, [-20, 0])),
    head, S, ls, ts, thip: add(pelvis, perp, -7), lhip: add(pelvis, perp, 7), pelvis,
    lk: knee, tk, lf: ankle, tf, face: 'right'
  };
}

// Arms + club from the swing angles. `away` is a point the elbows bend away from.
function arms(q, S, ls, ts, away) {
  const R = 35 * q.armR * (1 - 0.2 * clamp((Math.abs(q.arm) - 60) / 100, 0, 1));
  const pivot = add(S, [0, 2]);
  const off = q.dtl ? 12 : 0;            // DTL hands hang slightly toward the ball
  const hands = add(pivot, dir(q.arm - off), R);
  const len = CLUB_LEN[q.club] ?? 44;
  const cd = dir(q.arm + q.hinge - (q.dtl ? 0 : 0));
  let lh = hands, th = add(hands, cd, q.grip === 'split' ? 9 : 4);
  const out = {};
  if (q.grip === 'lead') th = null;
  if (q.grip === 'cross') {
    // club held across the chest (turn drills): hands at the chest, shaft across shoulders
    lh = add(ls, [0, 6]); th = add(ts, [0, 6]);
    out.club = [add(ts, [-14, 6]), add(ls, [14, 6])];
    out.clubKind = 'bar';
  } else if (q.grip === 'chest') {
    lh = th = add(S, q.dtl ? [12, 8] : [0, 12]);
  } else if (len) {
    out.club = [add(hands, cd, -6), add(hands, cd, len)];
    out.clubKind = q.club;
  }
  if (q.grip === 'spine') {
    // club along the spine: hands behind head and low back
    lh = add(S, [-8, -6]); th = add(S, [-10, 30]);
    out.club = null;
  }
  out.lh = lh;
  out.le = ik(ls, lh, 17, 18, away);
  if (th) { out.th = th; out.te = ik(ts, th, 17, 18, away); }
  else { out.th = add(ts, [-4, 26]); out.te = add(ts, [-6, 13]); }
  return out;
}

const RIG = { fo: rigFO, dtl: rigDTL };

/* ------------------------------------------------------------------ */
/* Pose presets                                                        */
/* ------------------------------------------------------------------ */

const FO = {
  addr:  { },
  take:  { arm: 55, hinge: 35, turn: 0.35, hip: 0.15, tilt: 9, x: -1 },
  nine:  { arm: 95, hinge: 85, turn: 0.6, hip: 0.25, tilt: 10, x: -1 },
  top:   { arm: 150, hinge: 95, turn: 1, hip: 0.45, tilt: 12, x: -1, armR: 0.9 },
  down:  { arm: 70, hinge: 95, turn: 0.45, hip: -0.25, tilt: 14, x: 5 },
  imp:   { arm: -6, hinge: 10, turn: -0.1, hip: -0.45, tilt: 15, x: 7 },
  three: { arm: -80, hinge: -95, turn: -0.6, hip: -0.7, tilt: 10, x: 9, toe: 0.5 },
  fin:   { arm: -160, hinge: -125, turn: -1, hip: -1, tilt: -4, x: 11, toe: 1, armR: 0.8 },
  // short game
  chipA: { arm: -4, hinge: 6, x: 3, tilt: 3, stance: 10, club: 'wedge', kn: 1.2 },
  chipB: { arm: 28, hinge: 22, x: 3, tilt: 3, stance: 10, club: 'wedge', turn: 0.2, kn: 1.2 },
  chipT: { arm: -30, hinge: 14, x: 5, tilt: 3, stance: 10, club: 'wedge', turn: -0.35, hip: -0.3, kn: 1.2 },
  puttA: { arm: 0, hinge: 0, tilt: 2, stance: 11, club: 'putter', kn: 0.8, ball: 6 },
  puttB: { arm: 13, hinge: 0, tilt: 2, stance: 11, club: 'putter', kn: 0.8, ball: 6 },
  puttT: { arm: -15, hinge: 0, tilt: 2, stance: 11, club: 'putter', kn: 0.8, ball: 6 }
};

const DT = {
  addr: { },
  take: { arm: 60, hinge: 40, turn: 0.4 },
  top:  { bend: 36, arm: 150, hinge: 120, turn: 1 },
  pump: { bend: 37, arm: 78, hinge: 100, turn: 0.5 },
  imp:  { bend: 36, arm: -12, hinge: -22 },
  thru: { bend: 30, arm: -95, hinge: -40, kn: 18 },
  fin:  { bend: 6, kn: 8, arm: -200, hinge: -60, toe: 1 },
  stood: { bend: 22, hipX: 9, arm: -12, hinge: -22, kn: 12 }, // early extension (what NOT to do)
  tall: { bend: 2, kn: 4, arm: 0, hinge: 0, club: 'none' }
};

/* ------------------------------------------------------------------ */
/* Raw-joint poses for workouts (side view, facing right)               */
/* ------------------------------------------------------------------ */

const P = (o) => ({ ...o, face: o.face || 'right' });
const stand = P({ head: [100, 42], S: [100, 57], ls: [102, 57], ts: [98, 57], le: [100, 77], te: [99, 77], lh: [101, 95], th: [100, 95], pelvis: [100, 94], lhip: [104, 94], thip: [96, 94], lk: [101, 113], tk: [99, 113], lf: [101, G - 2], tf: [99, G - 2] });

const RAW = {
  stand,
  squat: P({ head: [110, 64], S: [104, 78], ls: [106, 78], ts: [102, 78], le: [114, 88], te: [112, 88], lh: [116, 80], th: [116, 80], pelvis: [86, 108], lhip: [90, 108], thip: [82, 108], lk: [112, 110], tk: [110, 110], lf: [100, G - 2], tf: [98, G - 2] }),
  gobletUp: P({ head: [100, 42], S: [100, 57], ls: [102, 57], ts: [98, 57], le: [108, 68], te: [106, 68], lh: [108, 62], th: [108, 62], pelvis: [100, 94], lhip: [104, 94], thip: [96, 94], lk: [101, 113], tk: [99, 113], lf: [101, G - 2], tf: [99, G - 2] }),
  rdlUp: P({ head: [100, 42], S: [100, 57], ls: [102, 57], ts: [98, 57], le: [100, 77], te: [99, 77], lh: [101, 95], th: [100, 95], pelvis: [100, 94], lhip: [104, 94], thip: [96, 94], lk: [101, 113], tk: [96, 110], lf: [101, G - 2], tf: [92, 118] }),
  rdlDown: P({ head: [138, 70], S: [124, 74], ls: [126, 74], ts: [122, 74], le: [126, 92], te: [124, 92], lh: [127, 108], th: [126, 108], pelvis: [96, 88], lhip: [98, 88], thip: [94, 88], lk: [100, 110], tk: [72, 86], lf: [101, G - 2], tf: [50, 84] }),
  lunge: P({ head: [100, 54], S: [100, 69], ls: [102, 69], ts: [98, 69], le: [108, 80], te: [106, 80], lh: [112, 74], th: [112, 74], pelvis: [100, 104], lhip: [104, 104], thip: [96, 104], lk: [122, 104], tk: [84, 124], lf: [122, G - 2], tf: [70, G - 2] }),
  lungeRot: P({ head: [102, 54], S: [101, 69], ls: [107, 70], ts: [95, 68], le: [120, 76], te: [112, 74], lh: [128, 72], th: [128, 72], pelvis: [100, 104], lhip: [104, 104], thip: [96, 104], lk: [122, 104], tk: [84, 124], lf: [122, G - 2], tf: [70, G - 2], face: 'front' }),
  plank: P({ head: [58, 98], S: [70, 104], ls: [70, 102], ts: [70, 106], le: [70, 124], te: [72, 124], lh: [86, 126], th: [88, 126], pelvis: [110, 108], lhip: [110, 106], thip: [110, 110], lk: [130, 116], tk: [130, 118], lf: [150, G - 4], tf: [150, G - 3] }),
  plankB: P({ head: [58, 97], S: [70, 103], ls: [70, 101], ts: [70, 105], le: [70, 124], te: [72, 124], lh: [86, 126], th: [88, 126], pelvis: [110, 106], lhip: [110, 104], thip: [110, 108], lk: [130, 115], tk: [130, 117], lf: [150, G - 4], tf: [150, G - 3] }),
  bridgeDown: P({ head: [48, 124], S: [62, 124], ls: [62, 122], ts: [62, 126], le: [74, 127], te: [74, 128], lh: [88, 128], th: [88, 128], pelvis: [100, 124], lhip: [100, 122], thip: [100, 126], lk: [118, 104], tk: [116, 106], lf: [128, G - 2], tf: [126, G - 2] }),
  bridgeUp: P({ head: [48, 124], S: [64, 120], ls: [64, 118], ts: [64, 122], le: [74, 127], te: [74, 128], lh: [88, 128], th: [88, 128], pelvis: [100, 104], lhip: [100, 102], thip: [100, 106], lk: [120, 98], tk: [118, 100], lf: [128, G - 2], tf: [126, G - 2] }),
  bugA: P({ head: [50, 122], S: [64, 122], ls: [64, 120], ts: [64, 124], le: [66, 106], te: [66, 106], lh: [68, 90], th: [68, 90], pelvis: [100, 122], lhip: [100, 120], thip: [100, 124], lk: [102, 100], tk: [102, 100], lf: [122, 100], tf: [122, 100] }),
  bugB: P({ head: [50, 122], S: [64, 122], ls: [64, 120], ts: [64, 124], le: [56, 110], te: [66, 106], lh: [44, 104], th: [68, 90], pelvis: [100, 122], lhip: [100, 120], thip: [100, 124], lk: [102, 100], tk: [120, 112], lf: [122, 100], tf: [142, 116] }),
  bookA: P({ head: [50, 116], S: [64, 118], ls: [64, 116], ts: [64, 120], le: [80, 118], te: [80, 120], lh: [96, 118], th: [96, 121], pelvis: [104, 120], lhip: [104, 118], thip: [104, 122], lk: [118, 106], tk: [118, 108], lf: [130, 124], tf: [130, 126] }),
  bookB: P({ head: [50, 114], S: [64, 116], ls: [64, 112], ts: [64, 120], le: [62, 98], te: [80, 120], lh: [58, 82], th: [96, 121], pelvis: [104, 120], lhip: [104, 118], thip: [104, 122], lk: [118, 106], tk: [118, 108], lf: [130, 124], tf: [130, 126] }),
  bookC: P({ head: [48, 112], S: [64, 116], ls: [62, 114], ts: [64, 120], le: [48, 116], te: [80, 120], lh: [32, 120], th: [96, 121], pelvis: [104, 120], lhip: [104, 118], thip: [104, 122], lk: [118, 106], tk: [118, 108], lf: [130, 124], tf: [130, 126] }),
  nineA: P({ head: [96, 70], S: [96, 86], ls: [100, 86], ts: [92, 86], le: [104, 104], te: [86, 104], lh: [108, 118], th: [82, 118], pelvis: [96, 122], lhip: [102, 122], thip: [90, 122], lk: [126, 120], tk: [72, 118], lf: [130, G - 2], tf: [70, G - 2], face: 'front' }),
  nineB: P({ head: [104, 70], S: [104, 86], ls: [108, 86], ts: [100, 86], le: [114, 104], te: [96, 104], lh: [118, 118], th: [92, 118], pelvis: [104, 122], lhip: [110, 122], thip: [98, 122], lk: [76, 114], tk: [130, 118], lf: [74, G - 2], tf: [132, G - 2], face: 'front' }),
  nineMid: P({ head: [100, 66], S: [100, 82], ls: [104, 82], ts: [96, 82], le: [108, 100], te: [92, 100], lh: [112, 114], th: [88, 114], pelvis: [100, 122], lhip: [106, 122], thip: [94, 122], lk: [104, 100], tk: [96, 100], lf: [112, G - 2], tf: [88, G - 2], face: 'front' })
};

/* ------------------------------------------------------------------ */
/* Drill scripts                                                       */
/* ------------------------------------------------------------------ */
// keys: [pose, moveSeconds, holdSeconds, caption?]
//   pose = preset name ('fo:top'), raw name ('raw:squat'), or an object
//   merged on top of a preset: ['fo:top', {...overrides}]
// props: static scenery; fx: dynamic extras (ball flight, band, weights)

const fo = (n, o) => ({ v: 'fo', p: { ...FO[n], ...o } });
const dt = (n, o) => ({ v: 'dtl', p: { ...DT[n], ...o } });
const raw = (n) => ({ v: 'raw', p: RAW[n] });

const fullSwingFO = (o = {}, cap = []) => [
  [fo('addr', o), 0.1, 0.5, cap[0]], [fo('top', o), 0.9, 0.25, cap[1]], [fo('down', o), 0.18, 0], [fo('imp', o), 0.1, 0.05, cap[2]], [fo('three', o), 0.12, 0], [fo('fin', o), 0.3, 0.8, cap[3]]
];
const fullSwingDT = (o = {}, cap = []) => [
  [dt('addr', o), 0.1, 0.5, cap[0]], [dt('take', o), 0.5, 0], [dt('top', o), 0.45, 0.25, cap[1]], [dt('pump', o), 0.18, 0], [dt('imp', o), 0.1, 0.05, cap[2]], [dt('thru', o), 0.12, 0], [dt('fin', o), 0.3, 0.8, cap[3]]
];

const SCRIPTS = {
  // ---------------- swing ----------------
  'wall-butt': { scene: 'home', props: [['wall', 66]], keys: [
    [dt('addr', { hipX: -4, club: 'none' }), 0.1, 0.4, 'Backside on the wall'], [dt('top', { hipX: -4, club: 'none' }), 0.9, 0.3, 'Trail glute stays on'],
    [dt('imp', { hipX: -5, club: 'none' }), 0.35, 0.2, 'Lead glute back to wall'], [dt('fin', { hipX: -5, club: 'none' }), 0.35, 1, 'Hold 2 sec']] },
  'chair-hips': { scene: 'range', props: [['chair', 62], ['ball', 146]], hit: 3, keys: fullSwingDT({ hipX: -2 }, ['Chair touches your seat', 'Turn into the chair', 'Still touching at impact', '']) },
  'sway-stick': { scene: 'home', props: [['stickV', 78]], keys: [
    [fo('addr', { club: 'none', grip: 'chest' }), 0.1, 0.4, 'Hip 2 in. from the stick'], [fo('top', { club: 'none', grip: 'chest', x: 0, arm: 0 }), 0.8, 0.5, 'Turn, don\'t slide'], [fo('addr', { club: 'none', grip: 'chest' }), 0.7, 0.3]] },
  'head-shadow': { scene: 'range', props: [['ball', 104], ['headMark']], hit: 3, keys: fullSwingFO({ hx: 0 }, ['Head over the marker', 'Head stays put', '', '']) },
  'pump': { scene: 'range', props: [['ball', 146]], hit: 6, keys: [
    [dt('addr'), 0.1, 0.4], [dt('top'), 0.8, 0.2, 'Top'], [dt('pump'), 0.35, 0.1, 'Pump 1'], [dt('top'), 0.35, 0.05], [dt('pump'), 0.35, 0.1, 'Pump 2'], [dt('top'), 0.35, 0.1, 'Then swing'], [dt('imp'), 0.28, 0.05], [dt('fin'), 0.35, 0.8]] },
  'headcover-gate': { scene: 'range', view: 'top', topDown: 'gate', keys: [] },
  'towel-arms': { scene: 'home', props: [['towelArms']], keys: [
    [fo('addr', { club: 'wedge' }), 0.1, 0.3, 'Towel under both arms'], [fo('nine', { club: 'wedge', arm: 85, hinge: 70 }), 0.7, 0.2, 'Chest turns the club'], [fo('three', { club: 'wedge', arm: -75 }), 0.8, 0.5, '9 to 3, towel stays']] },
  'lead-arm-only': { scene: 'range', props: [['ball', 104], ['tee', 104]], hit: 2, keys: [
    [fo('addr', { grip: 'lead', club: 'wedge' }), 0.1, 0.4, 'Lead hand only'], [fo('nine', { grip: 'lead', club: 'wedge' }), 0.7, 0.2, 'Arm stays long'], [fo('imp', { grip: 'lead', club: 'wedge' }), 0.3, 0.05], [fo('three', { grip: 'lead', club: 'wedge' }), 0.2, 0.7, 'Brush after the ball']] },
  'step-through': { scene: 'range', props: [['ball', 104]], hit: 3, keys: [
    [fo('addr', { stance: 4 }), 0.1, 0.4, 'Feet together'], [fo('top', { stance: 4, step: 0 }), 0.6, 0, 'Step toward target'], [fo('top', { stance: 4, step: 16 }), 0.25, 0.05, 'Plant...'],
    [fo('imp', { stance: 4, step: 16, x: 12 }), 0.2, 0.05, '...then swing'], [fo('fin', { stance: 4, step: 16, x: 14 }), 0.35, 0.8]] },
  'feet-together': { scene: 'range', props: [['ball', 102]], hit: 3, keys: fullSwingFO({ stance: 4, x: 0 }, ['Feet touching', '3/4 swing, 70%', '', 'Hold 3 sec']).map(k => { k[0].p.x = Math.min(k[0].p.x ?? 0, 3); return k; }) },
  'cross-arm-turn': { scene: 'home', keys: [
    [fo('addr', { grip: 'cross' }), 0.1, 0.3, 'Club across your chest'], [fo('top', { grip: 'cross', arm: 0, x: 0 }), 0.9, 0.4, 'Back to the target'], [fo('fin', { grip: 'cross', arm: 0, x: 4, toe: 0.6 }), 1.1, 0.5, 'Turn through']] },
  'tempo-321': { scene: 'home', keys: [
    [fo('addr'), 0.1, 0.35, 'Beep 1: go'], [fo('top'), 0.9, 0.08, 'Beep 2: top'], [fo('down'), 0.2, 0], [fo('imp'), 0.1, 0.05, 'Beep 3: hit'], [fo('fin'), 0.35, 0.8]] },
  'pause-top': { scene: 'range', props: [['ball', 146]], hit: 4, keys: [
    [dt('addr'), 0.1, 0.4], [dt('take'), 0.5, 0], [dt('top'), 0.45, 1.0, 'Hold... 1 second'], [dt('pump'), 0.32, 0, 'Lower body starts'], [dt('imp'), 0.12, 0.05], [dt('fin'), 0.4, 0.8]] },
  'plane-stick': { scene: 'range', props: [['ball', 146], ['planeStick']], hit: 5, keys: fullSwingDT({}, ['Stick on your shaft line', 'Back under the stick', 'Down under it too', '']) },
  'mirror-top': { scene: 'home', props: [['mirror']], keys: [
    [dt('addr'), 0.1, 0.9, 'Hold address 5s'], [dt('top'), 0.9, 1.0, 'Hold the top 5s'], [dt('imp'), 0.6, 1.0, 'Hold impact 5s'], [dt('addr'), 0.6, 0.2]] },
  'posture-hinge': { scene: 'home', keys: [
    [dt('tall', { grip: 'spine' }), 0.1, 0.5, 'Head, back, tailbone touch'], [dt('addr', { grip: 'spine', club: 'none' }), 1.0, 0.6, 'Hinge from the hips'], [dt('addr', { club: 'none' }), 0.5, 0.6, 'Soften knees, arms hang'], [dt('tall', { grip: 'spine' }), 0.8, 0.2]],
    fx: [['spineClub']] },
  'lead-hip-bump': { scene: 'home', props: [['wallR', 124]], keys: [
    [fo('addr', { club: 'none', grip: 'chest' }), 0.1, 0.3, 'Lead hip 4 in. from wall'], [fo('top', { club: 'none', grip: 'chest', arm: 0 }), 0.8, 0.2], [fo('top', { club: 'none', grip: 'chest', arm: 0, x: 8, turn: 0.8 }), 0.35, 0.2, 'Bump the wall first'], [fo('fin', { club: 'none', grip: 'chest', arm: 0, x: 9 }), 0.5, 0.8, 'Then rotate']] },
  'baseball-swing': { scene: 'range', keys: [
    [dt('tall', { club: 'iron', arm: -60, hinge: -30 }), 0.1, 0.3, 'Upright, chest height'], [dt('tall', { club: 'iron', arm: 140, hinge: 60 }), 0.6, 0.1], [dt('tall', { club: 'iron', arm: -120, hinge: -60 }), 0.4, 0.3, 'Swing around you'],
    [dt('addr', { bend: 20, arm: 150, hinge: 110 }), 0.6, 0.1, 'Tilt a bit more'], [dt('fin', { bend: 15 }), 0.45, 0.2], [dt('addr'), 0.5, 0.4, 'Into golf posture']] },
  'split-hand': { scene: 'home', keys: [
    [fo('addr', { grip: 'split' }), 0.1, 0.3, 'Hands 4 in. apart'], [fo('take', { grip: 'split', hinge: 40 }), 0.6, 0.15, 'Toe up'], [fo('three', { grip: 'split', arm: -55 }), 0.6, 0.4, 'Trail hand rolls over']] },
  'toe-up': { scene: 'range', props: [['ball', 104]], hit: 2, keys: [
    [fo('addr'), 0.1, 0.3], [fo('take', { hinge: 35 }), 0.55, 0.35, 'Toe to the sky'], [fo('imp'), 0.35, 0.05], [fo('three', { arm: -60 }), 0.25, 0.5, 'Toe to the sky again']] },
  'grip-check': { scene: 'home', view: 'grip', keys: [] },
  'hold-off': { scene: 'range', props: [['ball', 104]], hit: 3, keys: [
    [fo('addr'), 0.1, 0.4], [fo('top'), 0.85, 0.15], [fo('down'), 0.18, 0], [fo('imp'), 0.1, 0.05], [fo('three', { arm: -95, hinge: -75, toe: 0.3 }), 0.25, 0.9, 'Face to the sky, hold it']] },
  'tilt-setup': { scene: 'home', keys: [
    [fo('addr', { club: 'driver', stance: 22, tilt: 0 }), 0.1, 0.4, 'Set up square'], [fo('addr', { club: 'driver', stance: 22, tilt: 14, x: -2 }), 0.8, 0.9, 'Trail hand down, shoulder lower'], [fo('addr', { club: 'driver', stance: 22, tilt: 0 }), 0.7, 0.2]] },

  // ---------------- driver ----------------
  'tee-hit-up': { scene: 'range', props: [['tee', 112], ['ball', 112, 'teed'], ['tee', 126, 'front']], hit: 4, ballX: 112, keys: fullSwingFO({ club: 'driver', stance: 22, tilt: 14 }, ['Second tee 4 in. ahead', '', 'Hit up, miss the front tee', '']) },
  'driver-setup': { scene: 'home', props: [['tee', 114], ['ball', 114, 'teed']], ballX: 114, keys: [
    [fo('addr', { club: 'driver', stance: 15, tilt: 4 }), 0.1, 0.4, 'Ball off the lead heel'], [fo('addr', { club: 'driver', stance: 24, tilt: 4 }), 0.6, 0.4, 'Wider than shoulders'], [fo('addr', { club: 'driver', stance: 24, tilt: 14, x: -2 }), 0.6, 0.9, 'Trail shoulder low']] },
  'speed-whoosh': { scene: 'home', fx: [['whoosh', 2]], keys: [
    [fo('addr', { club: 'iron', hinge: -6 }), 0.1, 0.3, 'Hold it by the head'], [fo('top'), 0.6, 0.05], [fo('down'), 0.15, 0], [fo('imp'), 0.06, 0], [fo('three'), 0.06, 0, 'WHOOSH!'], [fo('fin'), 0.2, 0.7, 'Loud after the ball']] },
  'fairway-finder': { scene: 'range', view: 'fairway', keys: [] },

  // ---------------- irons ----------------
  'line-drill': { scene: 'range', props: [['line', 104]], hit: 3, divot: true, keys: fullSwingFO({ ball: -100 }, ['Ball on the line', '', 'Divot after the line', '']) },
  'towel-behind': { scene: 'range', props: [['towelGround', 82, 14], ['ball', 104]], hit: 3, keys: fullSwingFO({}, ['Towel 4 in. behind', '', 'Miss the towel', '']) },
  'nine-to-three': { scene: 'range', props: [['ball', 104], ['clock']], hit: 2, keys: [
    [fo('addr'), 0.1, 0.4], [fo('nine'), 0.65, 0.2, 'Lead arm to 9'], [fo('down', { arm: 40, hinge: 60 }), 0.15, 0], [fo('imp'), 0.1, 0.05], [fo('three'), 0.15, 0.7, 'Stop at 3']] },
  'iron-ladder': { scene: 'range', props: [['ball', 104]], hit: 3, keys: [
    [fo('addr'), 0.1, 0.3, '50%'], [fo('nine'), 0.55, 0.1], [fo('imp'), 0.2, 0], [fo('three'), 0.15, 0.3], [fo('addr'), 0.4, 0.2, '75%'], [fo('top', { arm: 128 }), 0.6, 0.1], [fo('imp'), 0.2, 0], [fo('fin', { arm: -130 }), 0.25, 0.3],
    [fo('addr'), 0.45, 0.2, '100%'], [fo('top'), 0.7, 0.1], [fo('imp'), 0.18, 0], [fo('fin'), 0.25, 0.6]] },
  'coin-compression': { scene: 'home', props: [['coin', 104]], keys: [
    [fo('addr', { club: 'wedge' }), 0.1, 0.3, 'Coin = the ball'], [fo('nine', { club: 'wedge' }), 0.6, 0.15], [fo('imp', { club: 'wedge', arm: -10, hinge: 14 }), 0.25, 0.4, 'Hands ahead, brush after'], [fo('three', { club: 'wedge' }), 0.2, 0.4]] },

  // ---------------- wedges ----------------
  'clock-wedges': { scene: 'range', props: [['ball', 104], ['clockFull']], hit: 7, keys: [
    [fo('addr', { club: 'wedge' }), 0.1, 0.25], [fo('take', { club: 'wedge', arm: 60 }), 0.45, 0.25, '7:30'], [fo('imp', { club: 'wedge' }), 0.3, 0], [fo('three', { club: 'wedge', arm: -60 }), 0.2, 0.25],
    [fo('nine', { club: 'wedge' }), 0.5, 0.25, '9:00'], [fo('imp', { club: 'wedge' }), 0.25, 0], [fo('three', { club: 'wedge' }), 0.2, 0.25],
    [fo('top', { club: 'wedge', arm: 130 }), 0.55, 0.25, '10:30'], [fo('imp', { club: 'wedge' }), 0.22, 0], [fo('fin', { club: 'wedge', arm: -140 }), 0.25, 0.5]] },
  'wedge-ladder': { scene: 'range', view: 'ladder', keys: [] },
  'landing-towel': { scene: 'range', view: 'pitch', keys: [] },

  // ---------------- chipping ----------------
  'hinge-hold': { scene: 'range', props: [['ball', 102]], hit: 2, keys: [
    [fo('chipA'), 0.1, 0.3], [fo('chipB', { hinge: 55 }), 0.5, 0.2, 'Hinge early'], [fo('chipA', { hinge: 30, arm: -2 }), 0.25, 0], [fo('chipT', { hinge: 38, arm: -32 }), 0.25, 0.8, 'Hold the hinge']] },
  'one-hand-chip': { scene: 'range', props: [['ball', 102]], hit: 2, keys: [
    [fo('chipA', { grip: 'lead', x: 5 }), 0.1, 0.4, 'Lead hand, 70% lead side'], [fo('chipB', { grip: 'lead', x: 5 }), 0.5, 0.15], [fo('chipA', { grip: 'lead', x: 6 }), 0.3, 0], [fo('chipT', { grip: 'lead', x: 7 }), 0.25, 0.7, 'Flat lead wrist']] },
  'three-club': { scene: 'range', view: 'threeClub', keys: [] },
  'up-down-9': { scene: 'range', view: 'upDown', keys: [] },
  'carpet-chip': { scene: 'home', props: [['basket', 172], ['ball', 102]], hit: 2, chip: true, keys: [
    [fo('chipA'), 0.1, 0.4, 'Basket 10 ft away'], [fo('chipB'), 0.5, 0.1], [fo('chipA'), 0.3, 0], [fo('chipT'), 0.25, 0.9, 'Soft hands']] },

  // ---------------- putting ----------------
  'gk-round': { scene: 'green', view: 'greenkeeper', keys: [] },
  'gate-putt': { scene: 'home', props: [['gate', 106]], hit: 2, roll: true, keys: [
    [fo('puttA'), 0.1, 0.4, 'Gate just wider than the putter'], [fo('puttB'), 0.6, 0.05], [fo('puttA'), 0.35, 0], [fo('puttT'), 0.3, 0.9, 'Through without a touch']] },
  'clock-putt': { scene: 'green', view: 'clockPutt', keys: [] },
  'ladder-lag': { scene: 'green', view: 'lag', keys: [] },
  'coin-putt': { scene: 'home', props: [['coin', 168]], hit: 2, roll: true, keys: [
    [fo('puttA'), 0.1, 0.4, 'Coin 6 ft away'], [fo('puttB'), 0.6, 0.05], [fo('puttA'), 0.35, 0], [fo('puttT'), 0.3, 1.1, 'Roll over the coin']] },

  // ---------------- fitness ----------------
  'open-books': { scene: 'mat', keys: [[raw('bookA'), 0.1, 0.5, 'Knees bent, arms together'], [raw('bookB'), 0.7, 0], [raw('bookC'), 0.6, 0.8, 'Open, eyes follow'], [raw('bookB'), 0.6, 0], [raw('bookA'), 0.6, 0.3]] },
  'hip-90-90': { scene: 'mat', keys: [[raw('nineA'), 0.1, 0.6, '90/90'], [raw('nineMid'), 0.6, 0.1], [raw('nineB'), 0.6, 0.6, 'Switch, no hands'], [raw('nineMid'), 0.6, 0.1], [raw('nineA'), 0.6, 0.2]] },
  'glute-bridge': { scene: 'mat', keys: [[raw('bridgeDown'), 0.1, 0.5], [raw('bridgeUp'), 0.6, 1.2, 'Squeeze 2 sec'], [raw('bridgeDown'), 0.9, 0.3, 'Lower slowly']] },
  'dead-bug': { scene: 'mat', keys: [[raw('bugA'), 0.1, 0.4, 'Low back flat'], [raw('bugB'), 0.8, 0.4, 'Opposite arm + leg'], [raw('bugA'), 0.8, 0.3]] },
  'pallof': { scene: 'home', fx: [['band', [20, 74]]], keys: [
    [fo('addr', { club: 'none', grip: 'chest', tilt: 0, bend: 0.2, kn: 0.6, arm: 0 }), 0.1, 0.5, 'Side-on to the band'], [fo('addr', { club: 'none', grip: 'chest', tilt: 0, bend: 0.2, kn: 0.6, arm: -90, armR: 1.1 }), 0.8, 1, 'Press out, don\'t twist'], [fo('addr', { club: 'none', grip: 'chest', tilt: 0, bend: 0.2, kn: 0.6, arm: 0 }), 0.8, 0.3]] },
  'woodchop': { scene: 'home', fx: [['band', [18, 30]]], keys: [
    [fo('top', { club: 'none', arm: 150, hinge: 0, x: -2 }), 0.1, 0.4, 'High on trail side'], [fo('three', { club: 'none', arm: -55, hinge: 0, x: 6, toe: 0.6 }), 0.6, 0.6, 'Hips, then torso'], [fo('top', { club: 'none', arm: 150, hinge: 0, x: -2 }), 0.9, 0.2]] },
  'goblet-squat': { scene: 'home', fx: [['bell']], keys: [[raw('gobletUp'), 0.1, 0.4], [raw('squat'), 1.0, 0.3, 'Chest up, knees out'], [raw('gobletUp'), 0.5, 0.5, 'Drive up fast']] },
  'sl-rdl': { scene: 'home', keys: [[raw('rdlUp'), 0.1, 0.4, 'Soft knee'], [raw('rdlDown'), 1.0, 0.5, 'Hinge, back leg long'], [raw('rdlUp'), 0.9, 0.4]] },
  'lunge-rotate': { scene: 'home', keys: [[raw('stand'), 0.1, 0.3], [raw('lunge'), 0.7, 0.2, 'Lunge'], [raw('lungeRot'), 0.6, 0.6, 'Rotate over front leg'], [raw('lunge'), 0.5, 0.1], [raw('stand'), 0.7, 0.3]] },
  'plank': { scene: 'mat', keys: [[raw('plank'), 0.1, 0.9, 'One straight line'], [raw('plankB'), 0.9, 0.9, 'Brace and breathe']] },
  'med-ball': { scene: 'range', props: [['wallR', 178]], fx: [['medball', 3]], keys: [
    [fo('addr', { club: 'none', grip: 'chest', tilt: 2, arm: 0 }), 0.1, 0.4, 'Side-on to the wall'], [fo('top', { club: 'none', grip: 'chest', arm: 0, x: -3 }), 0.7, 0.2, 'Load the trail hip'],
    [fo('imp', { club: 'none', grip: 'chest', arm: 0, x: 6, turn: -0.4 }), 0.2, 0], [fo('fin', { club: 'none', arm: -80, hinge: 0, x: 10 }), 0.15, 0.9, 'Explode!']] }
};

/* ------------------------------------------------------------------ */
/* Sampling                                                            */
/* ------------------------------------------------------------------ */

const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

function lerpParams(a, b, k) {
  const o = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  keys.forEach(n => {
    const x = a[n], y = b[n];
    if (typeof x === 'number' || typeof y === 'number') {
      const dx = typeof x === 'number' ? x : (FO_DEF[n] ?? DTL_DEF[n] ?? 0);
      const dy = typeof y === 'number' ? y : (FO_DEF[n] ?? DTL_DEF[n] ?? 0);
      o[n] = lerp(dx, dy, k);
    } else o[n] = k < 0.5 ? (x ?? y) : (y ?? x);
  });
  return o;
}

function lerpJoints(a, b, k) {
  const o = { face: k < 0.5 ? a.face : b.face };
  Object.keys(a).forEach(n => { if (Array.isArray(a[n]) && Array.isArray(b[n])) o[n] = [lerp(a[n][0], b[n][0], k), lerp(a[n][1], b[n][1], k)]; });
  return o;
}

function jointsFor(key) {
  if (key.v === 'raw') return { ...key.p };
  return RIG[key.v](key.p);
}

// Timeline: each key gets [moveStart, arrive, leave].
function timeline(keys) {
  let t = 0;
  return keys.map((k, i) => {
    const move = i === 0 ? 0 : k[1];
    const start = t; t += move; const arrive = t; t += k[2]; const leave = t;
    return { key: k[0], start, arrive, leave, cap: k[3] };
  });
}

function stateAt(tl, t) {
  let i = 0;
  while (i < tl.length - 1 && t >= tl[i + 1].start) i++;
  const cur = tl[i], next = tl[i + 1];
  // moving into `cur`
  if (t < cur.arrive && i > 0) {
    const prev = tl[i - 1];
    const k = ease((t - cur.start) / (cur.arrive - cur.start || 1));
    return blend(prev.key, cur.key, k);
  }
  return blend(cur.key, cur.key, 0);
}

function blend(a, b, k) {
  if (a.v === b.v && a.v !== 'raw') return RIG[a.v](lerpParams(a.p, b.p, k));
  return lerpJoints(jointsFor(a), jointsFor(b), k);
}

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

const pts = (arr) => arr.map(p => `${r1(p[0])},${r1(p[1])}`).join(' ');

// The figure as a list of shapes with stable ids, so frames can be diffed
// into SMIL animations.
const along = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const unit = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
const ptsOff = (n) => Array(n).fill('-50,-50').join(' ');

// Club head as a 6-point outline, so every frame has the same number of
// points and SMIL can tween it: a blade for irons/wedges/putter, a round
// head for the driver.
function clubHead(butt, end, kind) {
  const d = unit(butt, end), n = [d[1], -d[0]];
  const at = (a, b) => add(add(end, n, a), d, b);
  if (kind === 'driver') return pts([at(-1, -1), at(3, -2.5), at(8, -1.5), at(9, 2), at(5, 4.5), at(-1, 3)]);
  if (kind === 'putter') return pts([at(-1, -1), at(-1, 2.6), at(3, 2.8), at(9, 2.8), at(9, 0), at(3, -0.4)]);
  return pts([at(-1, -1), at(-1, 3), at(4, 3.4), at(7.5, 2.4), at(7, -0.6), at(2, -1.4)]);
}

function figureShapes(J) {
  const S = [];
  const side = J.face === 'right';
  // soft shadow under whatever is touching the ground
  const xs = [J.lf[0], J.tf[0], J.pelvis[0], J.head[0]].filter((x, i) => i < 2 || Math.max(J.pelvis[1], J.head[1]) > G - 30);
  S.push({ id: 'shadow', tag: 'ellipse', a: { cx: r1((Math.min(...xs) + Math.max(...xs)) / 2), cy: G + 1, rx: r1((Math.max(...xs) - Math.min(...xs)) / 2 + 9), ry: 2.6 }, cls: 'shadow' });

  const shoe = (f, id, cls) => ({ id, tag: 'ellipse', a: { cx: r1(f[0] + (side ? 3 : 0)), cy: r1(f[1] + 0.8), rx: side ? 6.5 : 4.8, ry: 3.3 }, cls });
  const sleeve = (s, e) => pts([s, along(s, e, 0.55)]);

  // back side of the body first
  S.push({ id: 'legT', tag: 'polyline', a: { points: pts([J.thip, J.tk, J.tf]) }, cls: 'leg2' });
  S.push(shoe(J.tf, 'shoeT', 'shoe2'));
  S.push({ id: 'armT', tag: 'polyline', a: { points: pts([J.ts, J.te, J.th]) }, cls: 'skin2' });
  S.push({ id: 'slvT', tag: 'polyline', a: { points: sleeve(J.ts, J.te) }, cls: 'sleeve2' });
  S.push({ id: 'neck', tag: 'line', a: { x1: r1(J.S[0]), y1: r1(J.S[1]), x2: r1(along(J.S, J.head, 0.6)[0]), y2: r1(along(J.S, J.head, 0.6)[1]) }, cls: 'neck' });

  // torso: a polo shirt. Side view gets a proper chest depth; face-on uses
  // the shoulder/hip points so the turn narrows it.
  const sp = unit(J.pelvis, J.S), pp = [-sp[1], sp[0]];
  const torso = side
    ? [add(J.S, pp, 6.5), add(J.S, pp, -6), add(J.pelvis, pp, -6.5), add(J.pelvis, pp, 7)]
    : [J.ls, J.ts, J.thip, J.lhip];
  S.push({ id: 'torso', tag: 'polygon', a: { points: pts(torso) }, cls: 'torso' });
  const c0 = add(J.S, sp, 1.5);
  S.push({ id: 'collar', tag: 'polygon', a: { points: pts(side ? [add(c0, pp, 3.5), add(c0, pp, -2.5), add(add(c0, sp, -5), pp, 3)] : [add(c0, pp, -4), add(c0, pp, 4), add(c0, sp, -6)]) }, cls: 'collar' });
  const b0 = side ? add(J.pelvis, pp, -6.5) : J.thip, b1 = side ? add(J.pelvis, pp, 7) : J.lhip;
  S.push({ id: 'belt', tag: 'line', a: { x1: r1(b0[0]), y1: r1(b0[1]), x2: r1(b1[0]), y2: r1(b1[1]) }, cls: 'belt' });

  S.push({ id: 'legL', tag: 'polyline', a: { points: pts([J.lhip, J.lk, J.lf]) }, cls: 'leg' });
  S.push(shoe(J.lf, 'shoeL', 'shoe'));

  // club: shaft, grip, head
  const real = J.club && J.clubKind !== 'bar';
  const off = { x1: -50, y1: -50, x2: -50, y2: -50 };
  if (J.club) {
    const [a, b] = J.club;
    S.push({ id: 'shaft', tag: 'line', a: { x1: r1(a[0]), y1: r1(a[1]), x2: r1(b[0]), y2: r1(b[1]) }, cls: real ? 'shaft' : 'bar' });
    const g = along(a, b, 0.24);
    S.push({ id: 'grip', tag: 'line', a: real ? { x1: r1(a[0]), y1: r1(a[1]), x2: r1(g[0]), y2: r1(g[1]) } : off, cls: 'grip' });
    S.push({ id: 'chead', tag: 'polygon', a: { points: real ? clubHead(a, b, J.clubKind) : ptsOff(6) }, cls: 'chead' });
  } else {
    S.push({ id: 'shaft', tag: 'line', a: off, cls: 'shaft' });
    S.push({ id: 'grip', tag: 'line', a: off, cls: 'grip' });
    S.push({ id: 'chead', tag: 'polygon', a: { points: ptsOff(6) }, cls: 'chead' });
  }

  S.push({ id: 'armL', tag: 'polyline', a: { points: pts([J.ls, J.le, J.lh]) }, cls: 'skin' });
  S.push({ id: 'slvL', tag: 'polyline', a: { points: sleeve(J.ls, J.le) }, cls: 'sleeve' });
  S.push({ id: 'handT', tag: 'circle', a: { cx: r1(J.th[0]), cy: r1(J.th[1]), r: 3.3 }, cls: 'hand' });
  S.push({ id: 'handL', tag: 'circle', a: { cx: r1(J.lh[0]), cy: r1(J.lh[1]), r: 3.6 }, cls: 'glove' });
  S.push({ id: 'head', tag: 'g', a: { transform: `translate(${r1(J.head[0])} ${r1(J.head[1])})` } });
  return S;
}

function headSVG(face, shirt) {
  const o = COLOR.outline, sk = COLOR.skin;
  const cap = `<path d="M-10.4 -2.4 Q-10.4 -12.8 0 -12.8 Q10.4 -12.8 10.4 -2.4 Z" fill="${shirt}" stroke="${o}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M0 -12.6 V-3" stroke="${o}" stroke-width=".8" opacity=".35"/><circle cy="-12.8" r="1.3" fill="${shirt}" stroke="${o}" stroke-width="1"/>`;
  if (face === 'right') {
    return `<path d="M-10 -3 Q-11.5 5 -5.5 7.5 L-4 -3 Z" fill="${COLOR.hair}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"/>
      <circle r="10" fill="${sk}" stroke="${o}" stroke-width="2"/>
      <path d="M9.2 0.6 Q12.6 2.4 9.6 4.4" fill="${sk}" stroke="${o}" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="-2" cy="1.8" r="2.6" fill="${sk}" stroke="${o}" stroke-width="1.4"/><path d="M-2.6 1 q1 .8 0 1.8" stroke="${COLOR.skin2}" stroke-width="1" fill="none"/>
      <ellipse cx="4" cy="5.4" rx="2.4" ry="1.4" fill="${COLOR.cheek}" opacity=".45"/>
      <ellipse cx="5.6" cy="1.2" rx="1.7" ry="2.1" fill="#fff"/><circle cx="6.3" cy="1.4" r="1.2" fill="${o}"/><circle cx="6.7" cy="0.9" r=".4" fill="#fff"/>
      <path d="M5.4 7 Q7.6 8 9 6.4" stroke="${o}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      ${cap}<path d="M6.6 -4.6 Q13.5 -5.8 17.4 -2.8 Q12 -1.6 6 -2.4 Z" fill="${shirt}" stroke="${o}" stroke-width="1.6" stroke-linejoin="round"/>`;
  }
  return `<circle cx="-10" cy="1.6" r="2.6" fill="${sk}" stroke="${o}" stroke-width="1.4"/><circle cx="10" cy="1.6" r="2.6" fill="${sk}" stroke="${o}" stroke-width="1.4"/>
    <circle r="10" fill="${sk}" stroke="${o}" stroke-width="2"/>
    <path d="M-9.4 -3 Q-10 2 -8.6 3.4 L-7.6 -3 Z M9.4 -3 Q10 2 8.6 3.4 L7.6 -3 Z" fill="${COLOR.hair}"/>
    <ellipse cx="-6" cy="5" rx="2.2" ry="1.3" fill="${COLOR.cheek}" opacity=".45"/><ellipse cx="6" cy="5" rx="2.2" ry="1.3" fill="${COLOR.cheek}" opacity=".45"/>
    <ellipse cx="-3.6" cy="1.4" rx="1.8" ry="2.2" fill="#fff"/><ellipse cx="3.6" cy="1.4" rx="1.8" ry="2.2" fill="#fff"/>
    <circle cx="-3.4" cy="1.7" r="1.2" fill="${o}"/><circle cx="3.8" cy="1.7" r="1.2" fill="${o}"/><circle cx="-3" cy="1.2" r=".4" fill="#fff"/><circle cx="4.2" cy="1.2" r=".4" fill="#fff"/>
    <path d="M0 3.4 q1.3 1.1 0 2" stroke="${COLOR.skin2}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    <path d="M-2.8 6.8 Q0 8.8 2.8 6.8" stroke="${o}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
    ${cap}<path d="M-10.6 -3 Q0 1.8 10.6 -3 Q0 -5.4 -10.6 -3 Z" fill="${shirt}" stroke="${o}" stroke-width="1.6" stroke-linejoin="round" style="filter:brightness(.85)"/>`;
}

function styleBlock(uid, shirt) {
  const o = COLOR.outline;
  return `<style>
    #${uid} .leg{fill:none;stroke:${COLOR.pants};stroke-width:8.5;stroke-linecap:round;stroke-linejoin:round}
    #${uid} .leg2{fill:none;stroke:${COLOR.pants2};stroke-width:8.5;stroke-linecap:round;stroke-linejoin:round}
    #${uid} .skin{fill:none;stroke:${COLOR.skin};stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
    #${uid} .skin2{fill:none;stroke:${COLOR.skin2};stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
    #${uid} .neck{stroke:${COLOR.skin2};stroke-width:5;stroke-linecap:round}
    #${uid} .sleeve{fill:none;stroke:${shirt};stroke-width:7.5;stroke-linecap:round}
    #${uid} .sleeve2{fill:none;stroke:${shirt};stroke-width:7.5;stroke-linecap:round;filter:brightness(.82)}
    #${uid} .torso{fill:${shirt};stroke:${shirt};stroke-width:7;stroke-linejoin:round}
    #${uid} .collar{fill:#fff;stroke:${o};stroke-width:1;stroke-linejoin:round}
    #${uid} .belt{stroke:${COLOR.belt};stroke-width:3.6;stroke-linecap:round}
    #${uid} .shoe{fill:${COLOR.shoe};stroke:${o};stroke-width:1.6}
    #${uid} .shoe2{fill:#e4e7ea;stroke:${o};stroke-width:1.6}
    #${uid} .glove{fill:${COLOR.glove};stroke:${o};stroke-width:1.5}
    #${uid} .hand{fill:${COLOR.skin2};stroke:${o};stroke-width:1.5}
    #${uid} .shaft{stroke:${COLOR.shaft};stroke-width:2;stroke-linecap:round}
    #${uid} .grip{stroke:${COLOR.grip};stroke-width:3.4;stroke-linecap:round}
    #${uid} .bar{stroke:${COLOR.shaft};stroke-width:3;stroke-linecap:round}
    #${uid} .chead{fill:${COLOR.head};stroke:${o};stroke-width:1.3;stroke-linejoin:round}
    #${uid} .shadow{fill:#000;opacity:.18}
    #${uid} .ol{stroke:${o} !important;fill:none !important;filter:none !important}
    #${uid} .cap{font:800 10px -apple-system,Segoe UI,Roboto,sans-serif;fill:#fff;text-anchor:middle;paint-order:stroke;stroke:${o};stroke-width:3px}
  </style>`;
}

// Ink outline: same geometry, thicker dark stroke, drawn right under each part
// so overlapping limbs stay readable.
const OUTLINE_W = { leg: 11.5, leg2: 11.5, skin: 8, skin2: 8, neck: 8, sleeve: 10.5, sleeve2: 10.5, torso: 10, shaft: 3.8, bar: 5.5 };

/* ---------------- scenery ---------------- */

function scene(kind, uid) {
  const sky = `<defs><linearGradient id="${uid}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc8f5"/><stop offset="1" stop-color="#d8f0ff"/></linearGradient></defs>
    <rect width="${VB_W}" height="${VB_H}" fill="url(#${uid}sky)"/>
    <circle cx="168" cy="24" r="11" fill="#fff6c8" opacity=".9"/>
    <g fill="#fff" opacity=".9"><ellipse cx="40" cy="26" rx="16" ry="6"/><ellipse cx="52" cy="22" rx="10" ry="6"/><ellipse cx="128" cy="40" rx="12" ry="4.5"/><ellipse cx="137" cy="37" rx="8" ry="4.5"/></g>`;
  if (kind === 'home') {
    return `<rect width="${VB_W}" height="${VB_H}" fill="#efe3d0"/>
      <rect x="140" y="22" width="44" height="40" rx="2" fill="#a9dcf7" stroke="#fff" stroke-width="3"/><path d="M162 22 v40 M140 42 h44" stroke="#fff" stroke-width="2"/>
      <rect x="138" y="62" width="48" height="4" rx="1" fill="#d8c6ab"/>
      <path d="M18 ${G - 22} q-6 -18 2 -26 q4 10 1 26 M24 ${G - 22} q8 -16 2 -30 q-6 12 -2 30" fill="#4f9e5f"/><rect x="14" y="${G - 22}" width="14" height="14" rx="2" fill="#c97b4a"/>
      <rect y="${G - 8}" width="${VB_W}" height="4" fill="#d8c6ab"/>
      <rect y="${G}" width="${VB_W}" height="${VB_H - G}" fill="#b5804f"/>
      <path d="M0 ${G + 6} H${VB_W} M40 ${G} v6 M110 ${G} v6 M170 ${G} v6 M70 ${G + 6} v12 M140 ${G + 6} v12" stroke="#9a6a3e" stroke-width="1"/>`;
  }
  if (kind === 'mat') {
    return `<rect width="${VB_W}" height="${VB_H}" fill="#e6ebf1"/>
      <rect y="70" width="${VB_W}" height="6" fill="#cfd8e2"/>
      <rect x="152" y="24" width="30" height="30" rx="3" fill="#a9dcf7" stroke="#fff" stroke-width="3"/>
      <rect y="${G}" width="${VB_W}" height="${VB_H - G}" fill="#aab5c1"/>
      <rect x="22" y="${G - 3}" width="156" height="5" rx="2.5" fill="#7d6ff0" stroke="#5a4fcf"/>`;
  }
  const green = kind === 'green';
  return `${sky}
    <path d="M0 96 Q30 80 64 92 T130 88 T200 92 V${G} H0 Z" fill="#9fd8a0"/>
    <g fill="#5aa86a"><circle cx="18" cy="92" r="9"/><circle cx="30" cy="90" r="7"/><circle cx="176" cy="88" r="10"/><circle cx="190" cy="92" r="7"/><circle cx="98" cy="90" r="5"/></g>
    <path d="M0 104 Q100 98 200 104 V${G} H0 Z" fill="${green ? '#6fcf7c' : '#7fd387'}"/>
    ${green ? '' : Array.from({ length: 6 }, (_, i) => `<path d="M${i * 40} ${G} L${i * 40 + 20} ${G} L${i * 40 + 30} 104 L${i * 40 + 12} 104 Z" fill="#fff" opacity=".07"/>`).join('')}
    <rect y="${G}" width="${VB_W}" height="${VB_H - G}" fill="${green ? '#46a85a' : '#4fae5f'}"/>
    <rect y="${G}" width="${VB_W}" height="2" fill="#3e9450"/>`;
}

function prop(p, ctx) {
  const [k, a, b] = p;
  const o = COLOR.outline;
  switch (k) {
    case 'ball': return ''; // drawn as the moving ball
    case 'tee': return b === 'front' ? `<path d="M${a - 2} ${G - 4} h4 l-1.2 4 h-1.6 Z" fill="${COLOR.gold}" stroke="${o}" stroke-width=".8"/>` : `<path d="M${a - 2.5} ${G - 6} h5 l-1.6 6 h-1.8 Z" fill="#fff" stroke="${o}" stroke-width=".8"/>`;
    case 'wall': return `<rect x="${a - 16}" y="10" width="16" height="${G - 10}" fill="${COLOR.wall}" stroke="#9aa3ad"/><path d="M${a} 10 V${G}" stroke="#5cc8ff" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    case 'wallR': return `<rect x="${a}" y="10" width="16" height="${G - 10}" fill="${COLOR.wall}" stroke="#9aa3ad"/><path d="M${a} 10 V${G}" stroke="#5cc8ff" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    case 'chair': return `<g fill="${COLOR.chair}" stroke="${o}" stroke-width="1.5" stroke-linejoin="round"><rect x="${a - 24}" y="${G - 34}" width="26" height="5" rx="2"/><rect x="${a - 24}" y="${G - 74}" width="5" height="45" rx="2"/><rect x="${a - 22}" y="${G - 29}" width="3" height="29"/><rect x="${a - 3}" y="${G - 29}" width="3" height="29"/></g>`;
    case 'stickV': return `<line x1="${a}" y1="${G}" x2="${a}" y2="${G - 92}" stroke="${COLOR.outline}" stroke-width="5.5" stroke-linecap="round"/><line x1="${a}" y1="${G}" x2="${a}" y2="${G - 92}" stroke="${COLOR.stick}" stroke-width="3.5" stroke-linecap="round"/><text x="${a - 4}" y="${G - 96}" class="cap" style="font-size:8px">no slide</text>`;
    case 'planeStick': return `<line x1="152" y1="${G}" x2="92" y2="${G - 92}" stroke="${COLOR.outline}" stroke-width="5" stroke-linecap="round"/><line x1="152" y1="${G}" x2="92" y2="${G - 92}" stroke="${COLOR.stick}" stroke-width="3" stroke-linecap="round"/>`;
    case 'towelGround': return `<rect x="${a - b}" y="${G - 3}" width="${b * 2}" height="5" rx="2" fill="${COLOR.towel}" stroke="${o}" stroke-width="1"/>`;
    case 'towelArms': return '';
    case 'line': return `<rect x="${a - 1.2}" y="${G}" width="2.4" height="${VB_H - G}" fill="#fff" opacity=".9"/><path d="M${a - 30} ${G + 9} h60" stroke="#fff" stroke-width="2" opacity=".85" stroke-dasharray="1 0"/>`;
    case 'coin': return `<ellipse cx="${a}" cy="${G - 0.5}" rx="4" ry="1.6" fill="${COLOR.gold}" stroke="${o}" stroke-width=".9"/>`;
    case 'gate': return `<path d="M${a - 12} ${G - 5} v5 M${a + 12} ${G - 5} v5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
    case 'basket': return `<g stroke="${o}" stroke-width="1.5" stroke-linejoin="round"><path d="M${a - 13} ${G - 18} h26 l-3 18 h-20 Z" fill="#c98b4a"/><path d="M${a - 10} ${G - 12} h20 M${a - 9} ${G - 6} h18" stroke="#8a5a2a"/></g>`;
    case 'mirror': return `<rect x="150" y="34" width="38" height="${G - 38}" rx="4" fill="#2c3d4a" stroke="#6d8aa0" stroke-width="2"/><path d="M158 48 l14 -10 M158 62 l22 -16" stroke="#9fc3dc" stroke-width="2" opacity=".5"/>`;
    case 'headMark': return `<circle cx="100" cy="${ctx.headY}" r="13" fill="none" stroke="${COLOR.gold}" stroke-width="2" stroke-dasharray="4 4"/>`;
    case 'clock': return `<g stroke="#ffffffcc" stroke-width="1.8" fill="none" stroke-dasharray="3 4"><path d="M52 66 A 50 50 0 0 0 100 112"/><path d="M148 66 A 50 50 0 0 1 100 112"/></g><text x="40" y="66" class="cap">9</text><text x="160" y="66" class="cap">3</text>`;
    case 'clockFull': return `<circle cx="100" cy="64" r="56" fill="none" stroke="#ffffffaa" stroke-width="1.5" stroke-dasharray="3 5"/><text x="52" y="108" class="cap" style="font-size:8px">7:30</text><text x="36" y="68" class="cap" style="font-size:8px">9</text><text x="56" y="24" class="cap" style="font-size:8px">10:30</text>`;
    default: return '';
  }
}

/* ---------------- special static scenes ---------------- */

function special(kind, shirt) {
  const o = COLOR.outline;
  const flag = (x, y) => `<path d="M${x} ${y} V${y - 34}" stroke="#eee" stroke-width="1.6"/><path d="M${x} ${y - 34} l16 5 -16 5 Z" fill="${COLOR.red}" stroke="${o}" stroke-width="1"/><ellipse cx="${x}" cy="${y}" rx="6" ry="2" fill="#081510"/>`;
  const ballAnim = (path, dur, delay = 0) => `<circle r="3" fill="#fff" stroke="${o}" stroke-width="1"><animateMotion dur="${dur}s" begin="${delay}s" repeatCount="indefinite" path="${path}" keyPoints="0;1;1" keyTimes="0;.7;1" calcMode="spline" keySplines=".2 .6 .3 1;0 0 1 1"/></circle>`;
  switch (kind) {
    case 'gate': // headcover blocker, top-down
      return `<rect width="200" height="150" fill="#4fae5f"/><path d="M0 75 H200" stroke="#ffffff80" stroke-dasharray="4 6"/>
        <text x="100" y="16" class="cap">From above</text>
        <circle cx="100" cy="75" r="4" fill="#fff" stroke="${o}"/>
        <ellipse cx="86" cy="96" rx="9" ry="6" fill="${COLOR.red}" stroke="${o}" stroke-width="1.5"/><text x="86" y="116" class="cap" style="font-size:8px">headcover</text>
        <path d="M30 118 Q 80 98 100 75 T 170 40" stroke="${COLOR.red}" stroke-width="2.5" fill="none" stroke-dasharray="5 4" opacity=".7"/>
        <path d="M30 46 Q 70 60 100 75 T 176 98" stroke="none" fill="none"/>
        <path d="M24 108 Q 70 96 100 75 Q 130 56 178 50" stroke="${COLOR.gold}" stroke-width="0" fill="none"/>
        <path d="M30 98 Q 76 88 100 75 Q 128 62 180 44" stroke="#c8ff5c" stroke-width="3" fill="none" stroke-linecap="round">
          <animate attributeName="stroke-dasharray" values="0 300;300 0;300 0" keyTimes="0;.6;1" dur="2.4s" repeatCount="indefinite"/></path>
        <text x="146" y="138" class="cap" style="fill:#c8ff5c">from the inside</text><text x="44" y="136" class="cap" style="fill:${COLOR.red};font-size:8px">over the top hits it</text>`;
    case 'grip':
      return `<rect width="200" height="150" fill="#efe3d0"/>
        <text x="100" y="18" class="cap">Look down at your lead hand</text>
        <g transform="translate(100 82)">
          <rect x="-7" y="-60" width="14" height="120" rx="6" fill="${COLOR.grip}" stroke="${o}" stroke-width="2"/>
          <path d="M-24 -26 Q-30 0 -16 22 L18 22 Q28 0 22 -24 Q0 -34 -24 -26 Z" fill="${COLOR.glove}" stroke="${o}" stroke-width="2.2"/>
          <g fill="#d9dde3" stroke="${o}" stroke-width="1.6">
            <circle cx="-12" cy="-22" r="4.5"><animate attributeName="opacity" values="1;1" dur="2s" repeatCount="indefinite"/></circle>
            <circle cx="-2" cy="-25" r="4.5"/>
            <circle cx="8" cy="-24" r="4.5"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.45;.5;1" dur="3s" repeatCount="indefinite"/></circle>
          </g>
          <path d="M-14 -4 L6 14" stroke="${o}" stroke-width="2.2" stroke-linecap="round"/>
        </g>
        <text x="100" y="140" class="cap" style="font-size:9px">Slice: see 2–3 knuckles · Hook: 1–2</text>`;
    case 'fairway':
      return `<rect width="200" height="150" fill="#3f9a52"/><path d="M70 150 L92 20 H108 L130 150 Z" fill="#79d083"/><path d="M40 150 L88 20 M160 150 L112 20" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4" opacity=".6"/>
        <text x="100" y="14" class="cap">Pick a 30-yard fairway</text>
        ${ballAnim('M100 146 Q 96 80 98 34', 2.2)}${ballAnim('M100 146 Q 110 80 106 44', 2.2, 0.8)}${ballAnim('M100 146 Q 84 80 70 50', 2.2, 1.5)}
        <text x="100" y="140" class="cap" style="font-size:9px">10+ of 14 = tour level</text>`;
    case 'ladder':
      return `<rect width="200" height="150" fill="#3f9a52"/>${[30, 40, 50, 60, 70].map((y, i) => `<path d="M${40 + i * 4} ${130 - i * 22} H${160 - i * 4}" stroke="#ffffffa0" stroke-width="1.5" stroke-dasharray="3 4"/><text x="${30 + i * 4}" y="${133 - i * 22}" class="cap" style="font-size:8px">${y}</text><circle cx="${100 + (i % 2 ? 6 : -5)}" cy="${128 - i * 22}" r="2.6" fill="#fff"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${(i * 0.15).toFixed(2)};${(i * 0.15 + 0.05).toFixed(2)};1" dur="3.5s" repeatCount="indefinite"/></circle>`).join('')}
        <text x="100" y="14" class="cap">3 balls to each number</text>`;
    case 'pitch':
      return `<rect width="200" height="150" fill="#3f9a52"/><rect y="104" width="200" height="46" fill="#4fae5f"/><ellipse cx="150" cy="118" rx="60" ry="14" fill="#79d083"/>
        <rect x="118" y="113" width="26" height="9" rx="2" fill="${COLOR.towel}" stroke="${o}" stroke-width="1" transform="skewX(-20)"/>
        ${flag(176, 118)}
        <circle r="3" fill="#fff" stroke="${o}" stroke-width="1"><animateMotion dur="2.4s" repeatCount="indefinite" path="M20 126 Q 70 20 128 117 L 150 118" keyPoints="0;.86;1;1" keyTimes="0;.5;.7;1" calcMode="linear"/></circle>
        <text x="100" y="14" class="cap">Land it on the towel</text>`;
    case 'threeClub':
      return `<rect width="200" height="150" fill="#3f9a52"/><rect y="104" width="200" height="46" fill="#4fae5f"/><ellipse cx="140" cy="118" rx="70" ry="13" fill="#79d083"/>${flag(180, 118)}
        ${[['SW', 'M20 126 Q 60 46 104 117 L 120 118', '#ff9f43', 0], ['PW', 'M20 126 Q 50 70 86 117 L 134 118', '#ffce54', 0.8], ['8i', 'M20 126 Q 40 96 62 119 L 150 118', '#5cc8ff', 1.6]].map(([n, d, c, dl]) =>
          `<path d="${d}" stroke="${c}" stroke-width="1.6" fill="none" stroke-dasharray="3 3" opacity=".7"/><circle r="3" fill="#fff" stroke="${c}" stroke-width="1.5"><animateMotion dur="2.4s" begin="${dl}s" repeatCount="indefinite" path="${d}"/></circle>`).join('')}
        <text x="44" y="58" class="cap" style="fill:#ff9f43;font-size:8px">SW</text><text x="56" y="80" class="cap" style="fill:#ffce54;font-size:8px">PW</text><text x="62" y="106" class="cap" style="fill:#5cc8ff;font-size:8px">8i</text>
        <text x="100" y="14" class="cap">Same stroke, three clubs</text>`;
    case 'upDown':
      return `<rect width="200" height="150" fill="#3f9a52"/><ellipse cx="100" cy="80" rx="62" ry="40" fill="#79d083"/>${flag(100, 82)}
        ${Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return `<circle cx="${r1(100 + Math.cos(a) * 84)}" cy="${r1(80 + Math.sin(a) * 58)}" r="2.8" fill="#fff" stroke="${o}"/>`; }).join('')}
        <text x="100" y="14" class="cap">9 lies, chip then putt out</text><text x="100" y="146" class="cap" style="font-size:9px">Scratch ≈ 5 of 9</text>`;
    case 'clockPutt':
      return `<rect width="200" height="150" fill="#57b868"/><circle cx="100" cy="78" r="40" fill="none" stroke="#ffffffa0" stroke-dasharray="3 5"/><ellipse cx="100" cy="78" rx="6" ry="5" fill="#081510"/>
        ${Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 - Math.PI / 2; const x = r1(100 + Math.cos(a) * 40), y = r1(78 + Math.sin(a) * 40); return `<circle r="3" fill="#fff" stroke="${o}"><animateMotion dur="4.2s" repeatCount="indefinite" path="M${x} ${y} L100 78" keyPoints="0;0;1;1" keyTimes="0;${(i * 0.14).toFixed(2)};${(i * 0.14 + 0.1).toFixed(2)};1" calcMode="linear"/></circle>`; }).join('')}
        <text x="100" y="14" class="cap">6 balls, 3 ft, make all 6</text>`;
    case 'lag':
      return `<rect width="200" height="150" fill="#57b868"/>${[30, 60, 90, 120].map((y, i) => `<circle cx="${178 - i * 0}" cy="${y}" r="14" fill="none" stroke="#ffffffb0" stroke-dasharray="3 4"/><text x="150" y="${y + 3}" class="cap" style="font-size:8px">${50 - i * 10}ft</text>`).join('')}
        <circle r="3" fill="#fff" stroke="${o}"><animateMotion dur="3.6s" repeatCount="indefinite" path="M20 140 L176 124 M20 140 L178 92 M20 140 L176 62 M20 140 L178 32"/></circle>
        <text x="100" y="14" class="cap">Finish inside 3 feet</text>`;
    case 'greenkeeper':
      return `<rect width="200" height="150" fill="#57b868"/><ellipse cx="150" cy="70" rx="7" ry="5.5" fill="#081510"/>${flag(150, 70)}
        <circle r="3.2" fill="#fff" stroke="${o}"><animateMotion dur="2.6s" repeatCount="indefinite" path="M30 128 Q 90 108 150 70" keyPoints="0;1;1" keyTimes="0;.75;1" calcMode="spline" keySplines=".2 .7 .3 1;0 0 1 1"/></circle>
        <text x="100" y="14" class="cap">18 stations · strokes gained</text>
        <text x="60" y="140" class="cap" style="fill:#c8ff5c;font-size:9px">"made!"</text>`;
    default: return '';
  }
}

/* ------------------------------------------------------------------ */
/* Public                                                              */
/* ------------------------------------------------------------------ */

let UID = 0;
export function hasArt(id) { return !!SCRIPTS[id]; }

/**
 * SVG markup for a drill.
 *   opts.animate  false → a single poster frame (cards, reduced motion)
 *   opts.left     mirror for left-handed golfers
 *   opts.color    shirt color key from CAT_COLOR
 *   opts.thumb    small card version: no captions, zoomed in on the golfer
 */
export function drillArt(id, { animate = true, left = false, color = 'lime', thumb = false } = {}) {
  const sc = SCRIPTS[id];
  if (!sc) return '';
  const uid = `da${++UID}`;
  const shirt = SHIRT[color] || SHIRT.lime;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = animate && !reduce;
  const vb = thumb ? '25 20 150 112.5' : `0 0 ${VB_W} ${VB_H}`;
  const open = `<svg id="${uid}" class="drill-art" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Animated illustration of the drill">${styleBlock(uid, shirt)}`;
  const flip = (inner) => left ? `<g transform="translate(${VB_W} 0) scale(-1 1)">${inner}</g>` : inner;

  if (sc.view || sc.topDown) {
    // diagrams have text baked in, so they are never mirrored
    return `${open}${special(sc.topDown || sc.view, shirt)}</svg>`;
  }

  const tl = timeline(sc.keys);
  const D = tl[tl.length - 1].leave + 0.6; // pause before looping
  const fps = 20;
  const n = anim ? Math.max(2, Math.round(D * fps)) : 1;
  // poster: the most "telling" key, the top-of-swing or second key
  const posterKey = tl[Math.min(1, tl.length - 1)];
  const times = anim ? Array.from({ length: n }, (_, i) => i / (n - 1) * D) : [posterKey.arrive];
  const frames = times.map(t => stateAt(tl, Math.min(t, tl[tl.length - 1].leave)));

  // ball / fx state per frame
  const hitT = sc.hit != null && tl[sc.hit - 1] ? tl[sc.hit - 1].arrive : null;
  const ballX0 = sc.ballX ?? (frames[0].face === 'right' ? 146 : 104);
  const ballY0 = (sc.props || []).some(p => p[0] === 'ball' && p[2] === 'teed') ? G - 9 : G - 3;
  const ballAt = (t) => {
    if (hitT == null || t < hitT) return [ballX0, ballY0];
    const k = Math.min(1, (t - hitT) / 0.9);
    if (sc.roll) return [ballX0 + k * 70, ballY0];
    if (sc.chip) return [ballX0 + k * 70, ballY0 - Math.sin(k * Math.PI) * 40 * (1 - k * 0.3)];
    if (frames[0].face === 'right') return [ballX0 + k * 10, ballY0 - k * 30 - Math.sin(k * Math.PI) * 10]; // flies away from the camera
    return [ballX0 + k * 100, ballY0 - Math.sin(k * Math.PI * 0.8) * 80];
  };

  const shapesPer = frames.map(J => figureShapes(J));
  const capPer = times.map(t => { let c = ''; tl.forEach(k => { if (k.cap != null && t >= k.start - 0.001) c = k.cap; }); return c; });

  const dur = `${r1(D)}s`;
  const animAttr = (name, vals) => {
    const uniq = new Set(vals);
    if (!anim || uniq.size === 1) return '';
    return `<animate attributeName="${name}" values="${vals.join(';')}" dur="${dur}" repeatCount="indefinite"/>`;
  };
  const animT = (vals) => (!anim || new Set(vals).size === 1) ? ''
    : `<animateTransform attributeName="transform" type="translate" values="${vals.join(';')}" dur="${dur}" repeatCount="indefinite"/>`;

  const ctx = { headY: r1(frames[0].head[1]) };
  let body = scene(sc.scene, uid) + (sc.props || []).map(p => prop(p, ctx)).join('');

  // dynamic extras behind the golfer
  (sc.fx || []).forEach(([k, a]) => {
    if (k === 'band') {
      const xs = frames.map(J => r1(J.lh[0])), ys = frames.map(J => r1(J.lh[1]));
      body += `<rect x="${a[0] - 4}" y="${a[1] - 4}" width="8" height="${G - a[1] + 4}" rx="2" fill="#555" stroke="${COLOR.outline}"/>
        <line x1="${a[0]}" y1="${a[1]}" x2="${xs[0]}" y2="${ys[0]}" stroke="${COLOR.red}" stroke-width="2.5" stroke-linecap="round">${animAttr('x2', xs)}${animAttr('y2', ys)}</line>`;
    }
  });

  // figure: outline pass then color pass
  const ids = shapesPer[0];
  const shapeSVG = (s, i, outline) => {
    if (s.tag === 'g') return '';
    if (outline && !OUTLINE_W[s.cls]) return '';
    const attrs = Object.entries(s.a).map(([k, v]) => `${k}="${v}"`).join(' ');
    const an = Object.keys(s.a).filter(k => k !== 'r').map(k => animAttr(k, shapesPer.map(f => f[i].a[k]))).join('');
    const cls = outline ? `${s.cls} ol` : s.cls;
    const ow = outline ? ` style="stroke-width:${OUTLINE_W[s.cls]}"` : '';
    return `<${s.tag} class="${cls}"${ow} ${attrs}>${an}</${s.tag}>`;
  };
  body += ids.map((s, i) => shapeSVG(s, i, true) + shapeSVG(s, i, false)).join('');
  // head (translate group)
  const headIdx = ids.findIndex(s => s.id === 'head');
  const hv = shapesPer.map(f => f[headIdx].a.transform.replace(/translate\(|\)/g, '').replace(' ', ','));
  const faceKind = frames[0].face === 'right' ? 'right' : 'front';
  body += `<g transform="translate(${hv[0].replace(',', ' ')})">${animT(hv.map(v => v.replace(',', ' ')))}${headSVG(faceKind, shirt)}</g>`;

  // fx in front
  (sc.fx || []).forEach(([k, a]) => {
    if (k === 'bell') {
      const xs = frames.map(J => r1(J.lh[0] + 2)), ys = frames.map(J => r1(J.lh[1] + 2));
      body += `<g><rect x="-6" y="-5" width="12" height="10" rx="3" fill="#3a3a44" stroke="${COLOR.outline}" stroke-width="1.5"/>${animT(xs.map((x, i) => `${x} ${ys[i]}`))}</g>`.replace('<g>', `<g transform="translate(${xs[0]} ${ys[0]})">`);
    }
    if (k === 'medball') {
      const rel = tl[a - 1] ? tl[a - 1].arrive : 0;
      const pos = times.map((t, i) => {
        const J = frames[i];
        if (t < rel) return `${r1(J.lh[0])} ${r1(J.lh[1])}`;
        const k2 = Math.min(1, (t - rel) / 0.35);
        return `${r1(lerp(J.lh[0], 172, k2))} ${r1(lerp(J.lh[1], 80, k2))}`;
      });
      body += `<g transform="translate(${pos[0]})"><circle r="6.5" fill="#8a5a3a" stroke="${COLOR.outline}" stroke-width="1.6"/><path d="M-6 0 h12" stroke="#5a3a24"/>${animT(pos)}</g>`;
    }
    if (k === 'whoosh' && anim) {
      const t0 = tl[a] ? tl[a].start : 0;
      const k0 = (t0 / D).toFixed(3), k1 = Math.min(1, (t0 + 0.45) / D).toFixed(3);
      body += `<path d="M112 120 Q 150 110 160 80" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${k0};${((+k0 + +k1) / 2).toFixed(3)};${k1};1" dur="${dur}" repeatCount="indefinite"/></path>`;
    }
    if (k === 'spineClub') {
      // club along the spine for the hinge drill: from back of head to tailbone
      const a1 = frames.map(J => `${r1(J.head[0] - 9)}`), b1 = frames.map(J => `${r1(J.head[1] - 2)}`);
      const a2 = frames.map(J => `${r1(J.pelvis[0] - 10)}`), b2 = frames.map(J => `${r1(J.pelvis[1] + 4)}`);
      const show = frames.map(J => J.lh[1] < J.S[1] + 4 ? 1 : 0);
      body += `<line x1="${a1[0]}" y1="${b1[0]}" x2="${a2[0]}" y2="${b2[0]}" stroke="${COLOR.shaft}" stroke-width="2.6" stroke-linecap="round">${animAttr('x1', a1)}${animAttr('y1', b1)}${animAttr('x2', a2)}${animAttr('y2', b2)}${animAttr('opacity', show)}</line>`;
    }
  });

  // towel under arms: little blue patches at the armpits
  if ((sc.props || []).some(p => p[0] === 'towelArms')) {
    const xs = frames.map(J => r1((J.ls[0] + J.ts[0]) / 2)), ys = frames.map(J => r1((J.ls[1] + J.ts[1]) / 2 + 9));
    body += `<g transform="translate(${xs[0]} ${ys[0]})"><rect x="-17" y="-3" width="34" height="6" rx="3" fill="${COLOR.towel}" stroke="${COLOR.outline}" stroke-width="1.2"/>${animT(xs.map((x, i) => `${x} ${ys[i]}`))}</g>`;
  }

  // ball (props with 'ball' type draw nothing static; the ball is dynamic)
  if ((sc.props || []).some(p => p[0] === 'ball')) {
    const bp = times.map(t => ballAt(t));
    const xs = bp.map(b => r1(b[0])), ys = bp.map(b => r1(b[1]));
    body += `<circle cx="${xs[0]}" cy="${ys[0]}" r="3.2" fill="#fff" stroke="${COLOR.outline}" stroke-width="1.2">${animAttr('cx', xs)}${animAttr('cy', ys)}</circle>`;
  }
  if (sc.divot && hitT != null && anim) {
    const k0 = (hitT / D).toFixed(3);
    body += `<ellipse cx="114" cy="${G + 1.5}" rx="9" ry="2" fill="#5a3d22" opacity="0"><animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${k0};${Math.min(1, +k0 + 0.02).toFixed(3)};1" dur="${dur}" repeatCount="indefinite"/></ellipse>`;
  }

  // captions (not mirrored)
  let caps = '';
  const uniqCaps = [...new Set(capPer)].filter(Boolean);
  if (uniqCaps.length && !thumb) {
    if (!anim) {
      const c = posterKey.cap || uniqCaps[0];
      caps = `<text x="100" y="${G + 13}" class="cap">${esc(c)}</text>`;
    } else {
      caps = uniqCaps.map(c => {
        const vals = capPer.map(x => x === c ? 1 : 0);
        return `<text x="100" y="${G + 13}" class="cap" opacity="${vals[0]}"><animate attributeName="opacity" values="${vals.join(';')}" dur="${dur}" repeatCount="indefinite" calcMode="discrete"/>${esc(c)}</text>`;
      }).join('');
    }
  }
  return `${open}${flip(body)}${caps}</svg>`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
