// Turns swing measurements into coaching. Tries the Claude-backed proxy
// first; falls back to the on-device rules coach if it's unreachable so the
// app always gives an answer.

import { FAULTS, SHOT_SHAPES, WEAKNESSES, SKILLS, DRILLS, recommend } from './drills.js';
import { NEEDS, faultCause, bodyNeeds, screenLevel } from './body.js';
import { S } from './store.js';

const TIMEOUT_MS = 45000;

// ctx: { prev: last swing from the same angle, screen: body check, workout:
// [exercise names], putting: weakest putt length }
const needRows = (analysis, profile, ctx) => bodyNeeds({ faults: analysis.faults, screen: ctx.screen, profile }).slice(0, 4);

function payloadFor(analysis, profile, ctx) {
  const faultKeys = analysis.faults.map(f => f.key);
  const candidates = recommend({ faults: faultKeys, profile, limit: 14 });
  return {
    profile: {
      hand: profile.hand,
      skill: SKILLS[profile.skill]?.label || profile.skill,
      shotShape: SHOT_SHAPES[profile.shotShape]?.label || profile.shotShape,
      weakness: WEAKNESSES[profile.weakness]?.label || profile.weakness
    },
    view: analysis.geo.view === 'dtl' ? 'down-the-line' : 'face-on',
    score: analysis.score,
    metrics: analysis.metrics.map(m => ({
      key: m.key, label: m.label, value: m.value, unit: m.unit,
      ideal: Array.isArray(m.ideal) ? `${m.ideal[0]} to ${m.ideal[1]}${m.unit}` : m.ideal,
      status: m.status, detail: m.detail || '',
      confidence: m.conf == null || m.conf >= 0.7 ? 'good' : m.conf >= 0.45 ? 'rough' : 'too low to judge'
    })),
    areaScores: analysis.cats,
    previousSwing: ctx.prev ? { score: ctx.prev.score, date: ctx.prev.day, metrics: ctx.prev.metrics.map(m => ({ key: m.key, value: m.value, status: m.status })) } : null,
    body: needRows(analysis, profile, ctx).map(n => ({ quality: NEEDS[n.need].label, selfTest: { null: 'not tested', 0: 'passed', 1: 'partly limited', 2: 'limited' }[n.level] })),
    workout: ctx.workout || [],
    puttingWeakness: ctx.putting ? `${ctx.putting.label}: makes ${ctx.putting.made}%, expected ${ctx.putting.bench}%` : null,
    detectedFaults: analysis.faults.map(f => ({ key: f.key, title: FAULTS[f.key].title, severity: f.sev === 2 ? 'major' : 'minor', likelyCause: { body: 'physical limit (failed self-test)', technique: 'technique (body tests fine)', mixed: 'mixed', untested: 'unknown, body not tested' }[faultCause(f.key, ctx.screen).verdict] })),
    drillCatalog: candidates.map(d => ({ id: d.id, name: d.name, where: d.where, fixes: d.fixes }))
  };
}

export async function getCoaching(analysis, profile, ctx = {}) {
  const url = S.settings.coachUrl;
  if (url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payloadFor(analysis, profile, ctx)),
        signal: ctrl.signal
      });
      if (res.ok) {
        const r = await res.json();
        if (r && r.headline && Array.isArray(r.priorities)) {
          r.drillIds = (r.drillIds || []).filter(id => DRILLS.some(d => d.id === id));
          if (!r.drillIds.length) r.drillIds = localCoach(analysis, profile, ctx).drillIds;
          return { ...r, source: 'ai' };
        }
      }
    } catch (e) { /* fall through to on-device coach */ }
    finally { clearTimeout(timer); }
  }
  return { ...localCoach(analysis, profile, ctx), source: 'local' };
}

export async function coachStatus() {
  const url = S.settings.coachUrl;
  if (!url) return false;
  try {
    const res = await fetch(url, { method: 'GET' });
    return res.ok;
  } catch (e) { return false; }
}

/* ---------------- on-device coach ---------------- */

export function localCoach(analysis, profile, ctx = {}) {
  const faults = analysis.faults;
  const top = faults.slice(0, 3);
  const goods = analysis.metrics.filter(m => m.status === 'good' && (m.conf ?? 1) >= 0.6);
  const s = analysis.score;

  const headline = s >= 88 ? 'Tour-like positions. Polish and repeat.'
    : s >= 75 ? `Solid base. Fix ${top.length === 1 ? 'one thing' : 'two things'} and it clicks.`
    : s >= 60 ? 'Real gains available. Start with the first fix.'
    : 'Big upside. One fix at a time.';

  const summary = top.length
    ? `Your biggest opportunity is ${FAULTS[top[0].key].title.toLowerCase()}${top[1] ? `, followed by ${FAULTS[top[1].key].title.toLowerCase()}` : ''}. ` +
      `${FAULTS[top[0].key].why} Fix this first and the other issues often clean up on their own.`
    : 'Every checkpoint we measured is inside the tour range. Keep reinforcing it with tempo and pressure drills.';

  const strengths = goods.slice(0, 3).map(m =>
    `${m.label}: ${typeof m.value === 'number' ? `${m.value}${m.unit}` : m.value}, right in the target range.`);

  const priorities = top.map(f => {
    const F = FAULTS[f.key];
    const m = analysis.metrics.find(x => x.key === f.metric);
    const mv = m && typeof m.value === 'number' ? ` (measured ${m.value}${m.unit}, target ${m.ideal[0]}–${m.ideal[1]}${m.unit})` : '';
    return { faultKey: f.key, title: F.title, whatWeSee: F.what + mv, whyItMatters: F.why, feel: F.feel };
  });

  const tips = [];
  top.forEach(f => tips.push(FAULTS[f.key].feel));
  const shape = SHOT_SHAPES[profile?.shotShape];
  if (shape) tips.push(shape.tips[0]);
  const weak = WEAKNESSES[profile?.weakness];
  if (weak) tips.push(weak.tip);

  const drills = recommend({ faults: faults.map(f => f.key), profile, limit: 6 });
  return {
    bodyLink: bodyLine(analysis, profile, ctx),
    headline, summary, strengths, priorities,
    tips: tips.slice(0, 4),
    drillIds: drills.map(d => d.id),
    weeklyFocus: top[0] ? `This week: ${FAULTS[top[0].key].title}` : 'This week: tempo and strike'
  };
}

// One or two sentences tying the swing to the workout.
function bodyLine(analysis, profile, ctx) {
  const rows = needRows(analysis, profile, ctx), a = rows[0], b = rows[1];
  if (!a) return '';
  const list = `${NEEDS[a.need].label.toLowerCase()}${b ? ` and ${NEEDS[b.need].label.toLowerCase()}` : ''}`;
  if (!analysis.faults.length) return `Nothing in this swing points at a physical limit, so the workout builds ${list} to keep it that way.`;
  const t = FAULTS[analysis.faults[0].key].title;
  const cause = faultCause(analysis.faults[0].key, ctx.screen).verdict;
  return `${t} often comes with limited ${list}. ` + (
    cause === 'body' ? 'Your body check agrees, so the workout matters as much as the drills here.'
    : cause === 'technique' ? 'Your body check says you can move well enough, so put the drills first and use the workout to back them up.'
    : cause === 'mixed' ? 'Your body check was mixed, so do both the drills and the workout.'
    : 'The 5-minute body check will tell you whether it is your body or your technique.');
}
