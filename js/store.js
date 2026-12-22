// Local persistence. Everything lives on the device; the only thing that
// leaves it is the metrics summary sent to the AI coach proxy.

const KEY = 'pureline_v1';
const GK_KEY = 'greenkeeper_v1';
const MAX_SWINGS = 12;

function defaults() {
  return {
    profile: null,           // set by onboarding
    xp: 0,
    swings: [],              // newest first
    drillLog: [],            // { id, date, sets, xp }
    plan: null,              // { weekOf, days: [...] }
    planDone: {},            // 'YYYY-MM-DD:kind:id' -> true
    screen: null,            // body check: { date, answers: { testId: answer } }
    settings: { coachUrl: '/api/coach', sound: true }
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    const d = Object.assign(defaults(), JSON.parse(raw));
    d.settings = Object.assign(defaults().settings, d.settings || {});
    return d;
  } catch (e) {
    return defaults();
  }
}

export const S = load();

export function save() {
  // Trim stored pose data if we're approaching the localStorage quota.
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      return;
    } catch (e) {
      const withFrames = S.swings.filter(s => s.frames);
      if (!withFrames.length) return;
      delete withFrames[withFrames.length - 1].frames;
    }
  }
}

export function resetAll() {
  localStorage.removeItem(KEY);
  location.reload();
}

export function addSwing(swing) {
  S.swings.unshift(swing);
  if (S.swings.length > MAX_SWINGS) S.swings.length = MAX_SWINGS;
  save();
}

/* ---------------- XP / levels (shared with Greenkeeper) ---------------- */

const LEVEL_TITLES = [
  'Range Rookie', 'Weekend Warrior', 'Fairway Finder', 'Ball Striker', 'Grinder',
  'Low Capper', 'Club Champion', 'Scratch Hunter', 'Tour Ready', 'Pureline Legend'
];

function puttingXP() {
  try { return JSON.parse(localStorage.getItem(GK_KEY))?.profile?.totalXP || 0; }
  catch (e) { return 0; }
}

export function totalXP() { return S.xp + puttingXP(); }

const xpNeeded = (lvl) => 150 + (lvl - 1) * 75;

export function levelInfo() {
  let level = 1, rem = totalXP();
  while (rem >= xpNeeded(level)) { rem -= xpNeeded(level); level++; }
  return {
    level, into: rem, need: xpNeeded(level),
    title: LEVEL_TITLES[Math.min(level, LEVEL_TITLES.length) - 1]
  };
}

export function addXP(n) {
  const before = levelInfo().level;
  S.xp += n;
  save();
  return { gained: n, leveledUp: levelInfo().level > before };
}

/* ---------------- helpers ---------------- */

export function dateKey(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function streakDays(extra = []) {
  const days = new Set([
    ...extra,
    ...S.drillLog.map(l => l.day),
    ...S.swings.map(s => s.day)
  ]);
  let n = 0;
  const d = new Date();
  if (!days.has(dateKey(d))) d.setDate(d.getDate() - 1); // today not done yet doesn't break it
  while (days.has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
