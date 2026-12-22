// Weekly schedule built from the golfer's profile, latest swing faults and
// fitness plans. Range days attack faults with PRACTICE drills, home days
// build the feel with HOME drills, short-game days cover wedges, chipping and
// putting (Greenkeeper), and swing workouts train the body behind the faults.

import { recommend, drillById } from './drills.js';
import { dateKey } from './store.js';

const DAY_SLOTS = {
  1: [2], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6]
};
const DAY_TYPES = {
  1: ['range'], 2: ['range', 'short'], 3: ['range', 'home', 'short'],
  4: ['range', 'home', 'short', 'range'], 5: ['range', 'home', 'short', 'fitness', 'range'],
  6: ['range', 'home', 'short', 'fitness', 'range', 'home'],
  7: ['range', 'home', 'short', 'fitness', 'range', 'home', 'short']
};
export const DAY_META = {
  range:   { label: 'Range Session',   icon: 'flag',  blurb: 'Groove the fixes with a ball and real feedback.' },
  home:    { label: 'Home Feel Session', icon: 'home', blurb: 'No range needed. Build the feel in the living room.' },
  short:   { label: 'Short Game',      icon: 'target', blurb: 'Wedges, chipping and putting, where scores drop.' },
  fitness: { label: 'Golf Fitness',    icon: 'bolt',  blurb: 'Train what your swing needs.' },
  rest:    { label: 'Rest Day',        icon: 'moon',  blurb: 'Recover. Maybe watch your last swing review.' }
};

// Which putting drill trains the distance that is costing the most strokes.
const PUTT_FOR = { short: 'gate-putt', breaking: 'clock-putt', lag: 'ladder-lag' };

function monday(d = new Date()) {
  const m = new Date(d);
  m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

/**
 * faults:  fault keys, most important first.
 * fitness: { hasPlans(), sessionsOn(dateKey) } or null. With no plan set up,
 *          the week gets its own swing workouts.
 * weakPutt: 'short' | 'breaking' | 'lag' | null, from Greenkeeper.
 */
export function buildPlan(profile, faults = [], { fitness = null, weakPutt = null } = {}) {
  const days = Math.max(1, Math.min(7, profile.days || 4));
  const start = monday();
  const practice = recommend({ faults, profile, where: 'practice', limit: 8 });
  const home = recommend({ faults, profile, where: 'home', limit: 8 });
  const rot = (arr, n) => arr.length ? arr[n % arr.length] : null;
  const wedges = ['clock-wedges', 'wedge-ladder', 'landing-towel'];
  const chips = ['hinge-hold', 'three-club', 'up-down-9', 'one-hand-chip'];
  const putts = ['gk-round', 'ladder-lag', 'clock-putt', 'gate-putt'];
  if (weakPutt) { const w = PUTT_FOR[weakPutt]; putts.splice(putts.indexOf(w), 1); putts.unshift(w); }

  const slots = DAY_SLOTS[days], types = DAY_TYPES[days];
  const planned = !!(fitness && fitness.hasPlans());
  // Two swing workouts a week (one if they only have a day), on the days that
  // are already at home first.
  const wantFit = new Set(planned ? [] : ['fitness', 'home', 'short', 'range']
    .flatMap(t => types.map((x, i) => x === t ? i : -1).filter(i => i >= 0)).slice(0, days > 1 ? 2 : 1));

  const week = [];
  let rangeN = 0, homeN = 0, shortN = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const key = dateKey(d);
    const sessions = planned ? fitness.sessionsOn(key) : [];
    const slot = slots.indexOf(i);
    let type = slot >= 0 ? types[slot] : 'rest';
    if (type === 'fitness' && planned && !sessions.length) type = 'home';
    if (type === 'rest' && sessions.length) type = 'fitness';
    const work = sessions.length > 0 || wantFit.has(slot);
    const blocks = [];
    const drill = (id, mins) => blocks.push({ kind: 'drill', id, mins });
    if (type === 'range') {
      blocks.push({ kind: 'fit', id: 'warmup', mins: 10, label: 'Warm-up' });
      [0, 1].forEach(k => { const x = rot(practice, rangeN * 2 + k); if (x) drill(x.id, x.mins); });
      if (profile.weakness === 'driving') drill(rangeN % 2 ? 'fairway-finder' : 'tee-hit-up', 15);
      else drill(rangeN % 2 ? 'iron-ladder' : 'line-drill', 12);
      blocks.push({ kind: 'swing', id: 'film', mins: 3, label: 'Film one swing to track progress' });
      rangeN++;
    } else if (type === 'home') {
      // A workout day gets fewer drills so it still fits in an evening.
      (work ? [0, 1] : [0, 1, 2]).forEach(k => { const x = rot(home, homeN * 3 + k); if (x) drill(x.id, x.mins); });
      if (!work) drill('tempo-321', 6);
      homeN++;
    } else if (type === 'short') {
      drill(rot(wedges, shortN), 15);
      if (!work) drill(rot(chips, shortN), 12);
      drill(rot(putts, shortN), 15);
      shortN++;
    }
    sessions.forEach(s => blocks.push({ kind: 'fit', id: `plan-${s.planId}`, planId: s.planId, pid: s.pid, mins: s.mins, label: `${s.title} workout` }));
    if (wantFit.has(slot)) blocks.push({ kind: 'fit', id: 'swing', pid: 'swing', mins: 35, label: 'Swing Fix workout' });
    // de-dupe within a day
    const seen = new Set();
    const uniq = blocks.filter(b => { const k = b.kind + b.id; if (seen.has(k)) return false; seen.add(k); return true; });
    week.push({ date: key, type, blocks: uniq, mins: uniq.reduce((s, b) => s + (b.mins || 0), 0) });
  }
  return { v: 2, weekOf: dateKey(start), builtFrom: faults.slice(0, 3), days: week };
}

export function planIsCurrent(plan) {
  return plan && plan.v === 2 && plan.weekOf === dateKey(monday());
}

export function blockTitle(b) {
  return b.label || drillById(b.id)?.name || b.id;
}
