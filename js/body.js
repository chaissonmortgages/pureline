// The link between the swing and the gym: which physical qualities each swing
// fault leans on, a 5-minute self-test for those qualities, and the workout
// picker that turns both into exercises.
//
// The fault-to-body links follow the ideas golf fitness coaches use (hip
// rotation and glutes for sway/slide, squat and hinge for early extension and
// so on). They are likely causes, not a diagnosis, which is why the self-test
// matters: it separates "my body can't" from "my technique doesn't".

export const NEEDS = {
  tspine:  { label: 'Upper-back turn', short: 'Turn', why: 'lets your chest turn fully without your hips or arms cheating' },
  hiprot:  { label: 'Hip rotation', short: 'Hips', why: 'lets you turn into each hip instead of sliding' },
  glutes:  { label: 'Glute strength', short: 'Glutes', why: 'holds your hips back and drives you onto your lead side' },
  core:    { label: 'Core control', short: 'Core', why: 'keeps your posture while everything else moves fast' },
  balance: { label: 'Single-leg stability', short: 'Stability', why: 'gives you a solid lead leg to post up on' },
  squat:   { label: 'Squat and ankles', short: 'Squat', why: 'keeps your heels down and hips back through impact' },
  hinge:   { label: 'Hip hinge', short: 'Hinge', why: 'sets your posture at address and keeps it' },
  sep:     { label: 'Hip and chest separation', short: 'Separation', why: 'lets your hips start down while your chest waits' },
  scap:    { label: 'Upper-back strength', short: 'Upper back', why: 'keeps your arms wide and connected to your chest' },
  power:   { label: 'Rotational power', short: 'Power', why: 'turns a good move into clubhead speed' }
};

// How much each fault leans on each quality (3 = main suspect).
export const FAULT_NEEDS = {
  sway: { hiprot: 3, glutes: 2, balance: 2 },
  hang_back: { balance: 3, glutes: 2, hiprot: 2 },
  head_move: { core: 2, tspine: 2, hiprot: 1 },
  lunge: { core: 2, sep: 2, balance: 1 },
  short_turn: { tspine: 3, hiprot: 2 },
  tight_hips: { hiprot: 3, glutes: 1 },
  no_separation: { sep: 3, tspine: 2, core: 1 },
  reverse_spine: { core: 3, hiprot: 2, tspine: 1 },
  bent_lead_arm: { tspine: 2, scap: 2 },
  chicken_wing: { scap: 3, tspine: 1, balance: 1 },
  flip: { balance: 2, core: 2, glutes: 1 },
  off_balance: { balance: 3, glutes: 2 },
  arms_first: { sep: 3, core: 2, power: 1 },
  tempo_rushed: { sep: 2, core: 1 },
  tempo_slow: { power: 3, glutes: 1 },
  posture: { hinge: 3, core: 1 },
  early_ext: { squat: 3, glutes: 3, hiprot: 2, hinge: 1 },
  lose_posture: { core: 3, glutes: 2, hinge: 2 },
  knee_flex: { squat: 2, hinge: 1 },
  head_height: { core: 2, squat: 1, hinge: 1 },
  over_top: { sep: 3, tspine: 2, hiprot: 1 },
  too_inside: { hiprot: 2, core: 1, sep: 1 },
  steep_top: { tspine: 2, scap: 1 },
  flat_top: { tspine: 1, scap: 1 },
  poor_tilt: { core: 1 }
};

/* ---------------- 5-minute self-test ---------------- */

// sided tests ask which side is limited. `lead`/`trail` rows say which faults
// a one-sided limit points at, for the notes on exercises.
export const SCREEN = [
  { id: 'trunk', need: ['tspine'], sided: true, name: 'Seated turn', art: 'seated',
    how: ['Sit tall on a chair, knees and feet together, club across your shoulders.', 'Turn as far as you can each way without your knees moving.', 'Picture a clock on the floor with 12 in front of you.'],
    pass: 'The club points at least halfway to straight ahead (past 45°)' },
  { id: 'hipir', need: ['hiprot'], sided: true, name: 'Hip rotation', art: 'hipturn',
    how: ['Sit on a chair with your knees bent and touching.', 'Keep the knees together and swing one foot out to the side as far as it goes.', 'Repeat on the other side. "Left" means the left foot.'],
    pass: 'Your shin swings out about 40° or more, with no hip lift' },
  { id: 'squat', need: ['squat'], sided: false, name: 'Deep squat', art: 'squat',
    how: ['Feet shoulder width, club held straight up overhead.', 'Squat as deep as you can with your heels down.'],
    pass: 'Hips get below your knees, heels stay down, club stays over your feet' },
  { id: 'toe', need: ['hinge'], sided: false, name: 'Toe touch', art: 'toe',
    how: ['Feet together, legs straight.', 'Reach slowly for your toes.'],
    pass: 'Your fingertips touch your toes without bending your knees' },
  { id: 'bridge', need: ['glutes'], sided: true, name: 'One-leg bridge', art: 'sl_bridge',
    how: ['Lie on your back, knees bent, arms crossed.', 'Lift your hips, then straighten one leg and hold 10 seconds.', 'Swap. "Left" means the left foot is on the floor.'],
    pass: 'Hips stay high and level for 10 seconds, no hamstring cramp' },
  { id: 'balance', need: ['balance'], sided: true, name: 'One-leg balance', art: 'sl_balance',
    how: ['Stand on one leg next to a wall or counter.', 'Get steady, then close your eyes and count.', 'Open your eyes if you wobble, and swap legs.'],
    pass: 'You hold 10 seconds with your eyes closed' },
  { id: 'side', need: ['core'], sided: true, name: 'Side plank', art: 'side_plank',
    how: ['On your forearm, feet stacked, body in a straight line.', 'Hold as long as you keep the line. "Left" means the left arm is down.'],
    pass: 'You hold 30 seconds without your hips dropping' },
  { id: 'sep', need: ['sep'], sided: false, name: 'Hips only', art: 'hip_iso',
    how: ['Get in golf posture, arms crossed on your chest.', 'Turn just your hips back and forth, keeping your chest facing the ball.'],
    pass: 'Your belt turns both ways and your chest stays quiet' }
];
// Sided answers: ok | left | right | both.   Plain answers: ok | some | no
export const SCREEN_LEVEL = { ok: 0, left: 1, right: 1, some: 1, both: 2, no: 2 };
const testFor = (need) => SCREEN.find(t => t.need.includes(need));

// The self-test result for one quality: null when it hasn't been tested.
export function screenLevel(screen, need) {
  const t = testFor(need), a = t && screen && screen.answers && screen.answers[t.id];
  return a ? SCREEN_LEVEL[a] : null;
}

/* ---------------- needs ---------------- */

/**
 * Rank what the body needs, from the swing faults and the self-test.
 * faults: [{ key, sev }] ranked most important first.
 * Returns [{ need, score, level, faults: [keys] }], biggest need first.
 */
export function bodyNeeds({ faults = [], screen = null, profile = null } = {}) {
  const N = {};
  const get = (k) => N[k] || (N[k] = { need: k, score: 0, level: screenLevel(screen, k), faults: [] });
  faults.forEach((f, i) => {
    const map = FAULT_NEEDS[f.key]; if (!map) return;
    const rank = 1 / (1 + i * 0.35), sev = f.sev === 2 ? 1 : 0.6;
    Object.entries(map).forEach(([k, w]) => { const n = get(k); n.score += w * rank * sev; if (w >= 2) n.faults.push(f.key); });
  });
  // A quality that tests fine is probably not the cause; one that fails is.
  Object.values(N).forEach(n => { n.score *= n.level === 0 ? 0.4 : n.level === 1 ? 1.4 : n.level === 2 ? 1.9 : 1; });
  // A failed test is worth training even with no matching swing fault yet.
  Object.keys(NEEDS).forEach(k => { const l = screenLevel(screen, k); if (l) get(k).score += l * 0.9; });
  if (profile && profile.weakness === 'driving') get('power').score += 1;
  // Nothing to go on: a sensible all-round golf base.
  if (!Object.keys(N).length) [['tspine', 2], ['hiprot', 2], ['glutes', 1.6], ['core', 1.6], ['balance', 1.2], ['power', 1.2]].forEach(([k, v]) => { get(k).score = v; });
  return Object.values(N).sort((a, b) => b.score - a.score);
}

/**
 * Is a fault more likely the body or the technique?
 * Returns { verdict: 'body'|'technique'|'mixed'|'untested', limits: [needs], clear: [needs] }.
 */
export function faultCause(key, screen) {
  const main = Object.entries(FAULT_NEEDS[key] || {}).filter(([, w]) => w >= 2).map(([k]) => k);
  const tested = main.filter(k => screenLevel(screen, k) != null);
  const limits = tested.filter(k => screenLevel(screen, k) > 0), clear = tested.filter(k => screenLevel(screen, k) === 0);
  const verdict = !tested.length ? 'untested' : !limits.length ? 'technique' : limits.length >= clear.length ? 'body' : 'mixed';
  return { verdict, limits, clear };
}

/* ---------------- exercise picker ---------------- */

// What each Swing Fit exercise trains (3 = main job).
const TRAINS = {
  open_book: { tspine: 3 }, thread_needle: { tspine: 3 }, worlds_greatest: { tspine: 2, hiprot: 2 }, club_rot: { tspine: 2, sep: 1 }, cat_cow: { tspine: 1 },
  hip_9090: { hiprot: 3 }, hip_flexor: { hiprot: 2, hinge: 1 }, deep_squat: { squat: 3, hiprot: 1 }, ankle_rock: { squat: 3 }, wall_hinge: { hinge: 3, glutes: 1 }, hip_iso: { sep: 3, hiprot: 1 },
  mb_throw: { power: 3, sep: 2 }, cable_chop: { power: 2, sep: 2, core: 1 }, band_chop: { power: 2, sep: 2, core: 1 }, db_chop: { power: 2, sep: 1, core: 1 }, overspeed: { power: 3 },
  landmine_rot: { power: 2, sep: 1, core: 1 }, band_punch: { power: 2, sep: 2, balance: 1 }, skater: { balance: 2, power: 2, glutes: 1 }, broad_jump: { power: 2, glutes: 1 },
  jump_squat: { power: 2, squat: 1 }, box_jump: { power: 2, glutes: 1 }, kb_swing: { power: 2, glutes: 2, hinge: 2 }, mb_slam: { power: 1, core: 1 },
  glute_bridge: { glutes: 2 }, sl_bridge: { glutes: 3, balance: 1 }, trapbar_dl: { glutes: 2, hinge: 2 }, db_dl: { glutes: 2, hinge: 2 }, db_rdl: { hinge: 3, glutes: 2 },
  goblet_squat: { squat: 3, glutes: 1 }, bw_squat: { squat: 3 }, split_db: { glutes: 2, balance: 2 }, split_squat: { glutes: 2, balance: 2 }, db_step_up: { glutes: 2, balance: 2 }, step_up: { glutes: 2, balance: 2 },
  goblet_lat: { balance: 2, hiprot: 2, glutes: 1 }, lat_lunge: { balance: 2, hiprot: 2 }, sl_rdl: { balance: 3, hinge: 2, glutes: 1 }, sl_rdl_db: { balance: 3, hinge: 2, glutes: 2 }, sl_balance: { balance: 3 },
  pallof_cable: { core: 3, sep: 1 }, pallof_band: { core: 3, sep: 1 }, dead_bug: { core: 3 }, bird_dog: { core: 2, balance: 1 }, side_plank: { core: 3 }, plank: { core: 2 }, plank_tap: { core: 2 }, suitcase: { core: 2, balance: 1 },
  cable_row: { scap: 3 }, db_row: { scap: 3 }, band_row: { scap: 3 }, prone_w: { scap: 3 }, pull_apart: { scap: 2 }, lat_pd: { scap: 2 }, farmer: { scap: 1, core: 1 }, pushup: { scap: 1, core: 1 }, db_bench: { scap: 1 }
};
const MOBILITY = ['open_book', 'thread_needle', 'worlds_greatest', 'club_rot', 'cat_cow', 'hip_9090', 'hip_flexor', 'deep_squat', 'ankle_rock', 'hip_iso', 'wall_hinge'];
const POWER = ['mb_throw', 'cable_chop', 'band_chop', 'db_chop', 'overspeed', 'landmine_rot', 'band_punch', 'skater', 'broad_jump', 'jump_squat', 'box_jump', 'kb_swing', 'mb_slam'];
const CORE = ['pallof_cable', 'pallof_band', 'dead_bug', 'bird_dog', 'side_plank', 'plank', 'plank_tap', 'suitcase', 'sl_balance'];
export const kindOf = (id) => MOBILITY.includes(id) ? 'mob' : POWER.includes(id) ? 'pow' : CORE.includes(id) ? 'core' : 'str';
// Loosen up, then fast work while fresh, then strength, then core.
const ORDER = { mob: 0, pow: 1, str: 2, core: 3 };
// What each day is made of, in the order slots are filled (short sessions stop early).
const DAYS = [
  ['mob', 'str', 'core', 'mob', 'str', 'pow', 'core', 'mob'],
  ['mob', 'pow', 'str', 'core', 'str', 'mob', 'pow', 'str']
];

/**
 * Pick one session. usable(id) applies equipment and injury limits.
 * Returns [{ id, need, fault }] in training order; need is the main reason.
 */
export function pickSession({ needs, day = 0, count = 5, usable, loaded = () => false }) {
  const weight = Object.fromEntries(needs.map(n => [n.need, n.score]));
  const why = Object.fromEntries(needs.map(n => [n.need, n.faults[0] || null]));
  const taken = new Set();
  const build = (d) => {
    const got = {}, out = [];
    for (const kind of DAYS[d]) {
      if (out.length >= count) break;
      let best = null;
      for (const id of Object.keys(TRAINS)) {
        if (kindOf(id) !== kind || taken.has(id) || !usable(id)) continue;
        // Already-covered needs count for less, so one weak spot doesn't
        // fill the whole session with near-identical moves.
        let s = 0, top = null, tv = -1;
        Object.entries(TRAINS[id]).forEach(([k, v]) => { const p = v * (weight[k] || 0) / (1 + (got[k] || 0) * 0.45); s += p; if (p > tv) { tv = p; top = k; } });
        s += loaded(id) ? 0.4 : 0;
        if (!best || s > best.s) best = { id, s, need: top };
      }
      if (!best) continue;
      taken.add(best.id);
      Object.entries(TRAINS[best.id]).forEach(([k, v]) => { got[k] = (got[k] || 0) + v / 2; });
      out.push({ id: best.id, need: best.need, fault: weight[best.need] ? why[best.need] : null });
    }
    return out;
  };
  // Day B avoids day A's picks where it can, so build A first either way.
  const a = build(0);
  const session = day % 2 === 0 ? a : build(1);
  return session.sort((x, y) => ORDER[kindOf(x.id)] - ORDER[kindOf(y.id)]);
}
export const trains = (id) => TRAINS[id] || {};
