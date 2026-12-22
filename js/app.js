import { S, save, resetAll, addSwing, addXP, levelInfo, dateKey, streakDays } from './store.js';
import {
  CATEGORIES, CAT_COLOR, DRILLS, FAULTS, SHOT_SHAPES, WEAKNESSES, SKILLS,
  drillById, recommend, repsFor
} from './drills.js';
import { analyzeSwing, rankFaults, CATEGORIES as AREAS, MIN_CONF } from './analysis.js';
import { loadPose, loadVideo, extractPose, impactSounds, MAX_SECONDS } from './pose.js';
import { drawOverlay, phaseAt, nearestPhase, poseAt } from './overlay.js';
import { makeDemoSwing, drawStage } from './demo.js';
import { getCoaching, coachStatus, localCoach } from './coach.js';
import { buildPlan, planIsCurrent, blockTitle, DAY_META } from './plan.js';
import { drillArt, hasArt } from './drillart.js';
import { Fitness } from './fitness.js';
import { NEEDS, SCREEN, faultCause, screenLevel, bodyNeeds } from './body.js';

/* =====================================================================
   Helpers
   ===================================================================== */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (n, cls = '') => `<svg class="${cls}"><use href="#i-${n}"/></svg>`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const unitLabel = (d, n) => d.unit === 'sec' ? `${n}s` : d.unit === 'balls' ? `${n} balls` : `${n} reps`;

function toast(html, ms = 2400) {
  const t = $('#toast');
  t.innerHTML = html;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

function award(xp, what) {
  const r = addXP(xp);
  toast(`${icon('spark')} <span>${esc(what)} · <b>+${xp} XP</b>${r.leveledUp ? ` · Level ${levelInfo().level}!` : ''}</span>`);
}

function latestSwing() { return S.swings[0] || null; }

// What to work on: the latest swing from each camera angle together, since
// each angle sees faults the other can't. The sample swing only counts until
// there is a real one.
function focusFaults() {
  const real = S.swings.filter(s => !s.demo), pool = real.length ? real : S.swings;
  const best = new Map();
  ['dtl', 'face'].forEach(v => (pool.find(s => s.view === v)?.faults || []).forEach(f => {
    if (FAULTS[f.key] && !(best.get(f.key)?.sev >= f.sev)) best.set(f.key, f);
  }));
  return rankFaults([...best.values()]);
}
function currentFaults() { return focusFaults().map(f => f.key); }
const weakPutt = () => window.Greenkeeper?.stats?.().weak || null;

function ensurePlan(force = false) {
  if (!S.profile) return;
  if (force || !planIsCurrent(S.plan)) {
    const old = planIsCurrent(S.plan) ? S.plan : null, today = dateKey();
    S.plan = buildPlan(S.profile, currentFaults(), { fitness: Fitness, weakPutt: weakPutt()?.cat });
    // Rebuilding mid-week changes what's ahead, never what was already done.
    if (old) S.plan.days = S.plan.days.map((d, n) => {
      if (d.date > today) return d;
      if (d.date < today) return old.days[n];
      const done = old.days[n].blocks.filter((b, i) => S.planDone[doneKey(old.days[n], i)]);
      const has = (b) => done.some(x => x.kind === b.kind && (x.id === b.id || (x.pid && x.pid === b.pid)));
      const blocks = [...done, ...d.blocks.filter(b => !has(b))];
      return { ...d, blocks, mins: blocks.reduce((t, b) => t + (b.mins || 0), 0), type: d.type === 'rest' && blocks.length ? old.days[n].type : d.type };
    });
    save();
  }
}

/* =====================================================================
   Router
   ===================================================================== */

let current = 'home';
const RENDER = {};

function go(view, opts = {}) {
  current = view;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
  const tabbed = ['home', 'analyze', 'drills', 'plan', 'profile'].includes(view);
  $('#tabbar').classList.toggle('hidden', !tabbed);
  $$('#tabbar button').forEach(b => b.classList.toggle('active', b.dataset.tab === view));
  if (view !== 'review') Review.stop();
  if (RENDER[view]) RENDER[view](opts);
  window.scrollTo(0, 0);
}

$$('#tabbar button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));

/* =====================================================================
   Onboarding
   ===================================================================== */

const shapeSVG = (k) => {
  const paths = {
    slice: 'M50 42 Q50 12 84 4', fade: 'M50 42 Q50 10 64 4', straight: 'M50 42 L50 4',
    draw: 'M50 42 Q50 10 36 4', hook: 'M50 42 Q50 12 16 4', both: 'M50 42 Q50 12 78 6 M50 42 Q50 12 22 6'
  };
  return `<svg class="shape" viewBox="0 0 100 46"><path d="${paths[k]}" fill="none" stroke="#c8ff5c" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 6"/><circle cx="50" cy="42" r="3.5" fill="#fff"/></svg>`;
};

const OB = { step: 0, draft: {} };
const OB_STEPS = [
  {
    key: 'name', valid: () => true,
    html: () => `
      <div class="ob-welcome-art">${heroArt()}</div>
      <div class="kicker">AI swing coach</div>
      <h1>See your swing.<br>Fix it for good.</h1>
      <p class="lead">Film a swing and Pureline measures your angles, draws your swing plane, and builds the drills and practice plan to fix what's holding you back.</p>
      <input class="ob-input" id="ob-name" placeholder="Your first name (optional)" value="${esc(OB.draft.name || '')}" autocomplete="given-name">`
  },
  {
    key: 'hand', valid: () => !!OB.draft.hand,
    html: () => `
      <div class="kicker">Step 1 of 5</div>
      <h1>Which way do you swing?</h1>
      <p class="lead">We use this to mirror the angle checks and the lines drawn on your video.</p>
      <div class="opt-grid">
        ${opt('hand', 'right', 'Right-handed', 'Lead side is your left')}
        ${opt('hand', 'left', 'Left-handed', 'Lead side is your right')}
      </div>`
  },
  {
    key: 'skill', valid: () => !!OB.draft.skill,
    html: () => `
      <div class="kicker">Step 2 of 5</div>
      <h1>What's your handicap?</h1>
      <p class="lead">This sets how hard the drills are and how many reps you get.</p>
      <div class="opt-grid">
        ${Object.entries(SKILLS).map(([k, v]) => opt('skill', k, v.label, { beginner: 'Just getting started', high: 'Breaking 100', mid: 'Breaking 90', low: 'Breaking 80', scratch: 'Par is the target' }[k])).join('')}
      </div>`
  },
  {
    key: 'shotShape', valid: () => !!OB.draft.shotShape,
    html: () => `
      <div class="kicker">Step 3 of 5</div>
      <h1>What's your usual ball flight?</h1>
      <p class="lead">Your typical full shot, not your best one.</p>
      <div class="opt-grid">
        ${Object.entries(SHOT_SHAPES).map(([k, v]) => opt('shotShape', k, v.label, '', shapeSVG(k))).join('')}
      </div>`
  },
  {
    key: 'weakness', valid: () => !!OB.draft.weakness,
    html: () => `
      <div class="kicker">Step 4 of 5</div>
      <h1>Where are you losing the most shots?</h1>
      <p class="lead">Be honest. That's where the fastest strokes come from.</p>
      <div class="opt-grid">
        ${Object.entries(WEAKNESSES).map(([k, v]) => opt('weakness', k, v.label, '')).join('')}
      </div>`
  },
  {
    key: 'days', valid: () => !!OB.draft.days,
    html: () => `
      <div class="kicker">Step 5 of 5</div>
      <h1>How many days a week can you practice?</h1>
      <p class="lead">Include home sessions. Ten minutes in the living room counts.</p>
      <div class="days-picker" id="ob-days">
        ${[1, 2, 3, 4, 5, 6, 7].map(n => `<button data-n="${n}" class="${OB.draft.days === n ? 'active' : ''}">${n}</button>`).join('')}
      </div>
      <p class="lead" style="font-size:13px">We'll mix range sessions, home feel drills, short game and golf fitness.</p>`
  },
  {
    key: 'starter', valid: () => true, final: true,
    html: () => {
      const p = OB.draft;
      const shape = SHOT_SHAPES[p.shotShape], weak = WEAKNESSES[p.weakness];
      const drills = recommend({ faults: [], profile: p, limit: 4 });
      return `
      <div class="kicker">Your starting point</div>
      <h1>${p.name ? esc(p.name) + ', here' : 'Here'}'s where we start.</h1>
      <div class="card">
        <div class="card-label">Fixing your ${esc(shape.label.toLowerCase())}</div>
        <ul class="tip-list">${shape.tips.map(t => `<li>${icon('spark')}<span>${esc(t)}</span></li>`).join('')}</ul>
      </div>
      <div class="card">
        <div class="card-label">Your weakness: ${esc(weak.label)}</div>
        <ul class="tip-list"><li>${icon('target')}<span>${esc(weak.tip)}</span></li></ul>
      </div>
      <div class="section-title">Starter drills</div>
      <div class="drill-grid">${drills.map(d => drillCard(d, p)).join('')}</div>
      <div class="card" style="text-align:center">
        <p style="margin:0 0 12px;color:var(--text-1);font-size:14px">Film a swing and the AI will point out the exact positions to fix.</p>
        <button class="primary-btn" id="ob-film">${icon('camera')} Film my first swing</button>
        <button class="text-btn" id="ob-skip" style="color:var(--text-1)">Explore the app first</button>
      </div>`;
    }
  }
];

function opt(field, val, title, sub, art = '') {
  return `<button class="opt ${OB.draft[field] === val ? 'sel' : ''}" data-field="${field}" data-val="${val}">${art}<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
}

function heroArt() {
  return `<svg viewBox="0 0 300 230">
    <defs><linearGradient id="ha" x1="0" x2="1"><stop offset="0" stop-color="#c8ff5c" stop-opacity="0"/><stop offset="1" stop-color="#c8ff5c"/></linearGradient></defs>
    <path d="M250 210 L70 40" stroke="#c8ff5c" stroke-width="2.5" opacity=".8"/>
    <path d="M250 210 L120 20" stroke="#ffce54" stroke-width="2.5" opacity=".8"/>
    <path d="M250 210 L70 40 L120 20 Z" fill="#c8ff5c" opacity=".07"/>
    <path d="M214 176 C160 150 110 60 140 30" fill="none" stroke="url(#ha)" stroke-width="4" stroke-linecap="round"/>
    <g stroke="#c8ff5c" stroke-width="3" stroke-linecap="round" fill="none" opacity=".95">
      <path d="M150 70 L135 120 L125 160 L118 200"/><path d="M135 120 L146 160 L140 200"/>
      <path d="M150 70 L180 105 L205 160"/><path d="M150 70 L172 112 L205 160"/>
    </g>
    <circle cx="160" cy="55" r="11" fill="none" stroke="#c8ff5c" stroke-width="3"/>
    <circle cx="250" cy="210" r="5" fill="#fff"/>
    <g fill="#081712" stroke="#c8ff5c" stroke-width="2"><circle cx="150" cy="70" r="4"/><circle cx="135" cy="120" r="4"/><circle cx="205" cy="160" r="4"/><circle cx="125" cy="160" r="4"/></g>
  </svg>`;
}

function renderOnboard() {
  const st = OB_STEPS[OB.step];
  $('#ob-steps').innerHTML = `<div class="ob-step">${st.html()}</div>`;
  $('#ob-progress').style.width = `${(OB.step / (OB_STEPS.length - 1)) * 100}%`;
  $('#ob-back').style.visibility = OB.step === 0 ? 'hidden' : 'visible';
  $('.ob-nav').style.display = st.final ? 'none' : 'flex';
  $('#ob-next').textContent = OB.step === 0 ? "Let's go" : 'Continue';
  $('#ob-next').disabled = !st.valid();
  $('#ob-next').style.opacity = st.valid() ? 1 : 0.45;

  const refreshNext = () => { $('#ob-next').disabled = !st.valid(); $('#ob-next').style.opacity = st.valid() ? 1 : 0.45; };
  $$('.opt', $('#ob-steps')).forEach(b => b.addEventListener('click', () => {
    OB.draft[b.dataset.field] = b.dataset.val;
    $$('.opt', $('#ob-steps')).forEach(o => o.classList.toggle('sel', o === b));
    refreshNext();
  }));
  $$('#ob-days button').forEach(b => b.addEventListener('click', () => {
    OB.draft.days = Number(b.dataset.n);
    $$('#ob-days button').forEach(o => o.classList.toggle('active', o === b));
    refreshNext();
  }));
  const name = $('#ob-name');
  if (name) name.addEventListener('input', () => { OB.draft.name = name.value.trim(); });
  $$('.drill-card', $('#ob-steps')).forEach(c => c.addEventListener('click', () => openDrill(c.dataset.id)));
  if (st.final) {
    finishOnboarding();
    $('#ob-film').addEventListener('click', () => go('analyze'));
    $('#ob-skip').addEventListener('click', () => go('home'));
  }
}

function finishOnboarding() {
  S.profile = { ...OB.draft, created: new Date().toISOString() };
  ensurePlan(true);
  save();
}

$('#ob-next').addEventListener('click', () => {
  if (!OB_STEPS[OB.step].valid()) return;
  OB.step = Math.min(OB_STEPS.length - 1, OB.step + 1);
  renderOnboard();
});
$('#ob-back').addEventListener('click', () => { OB.step = Math.max(0, OB.step - 1); renderOnboard(); });
RENDER.onboard = () => renderOnboard();

/* =====================================================================
   Home
   ===================================================================== */

function scoreColor(s) { return s >= 85 ? 'var(--lime)' : s >= 70 ? 'var(--gold)' : 'var(--red)'; }

function scoreRing(score, size = 104) {
  const C = 289;
  return `<div class="score-ring" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 104 104" style="width:${size}px;height:${size}px"><circle cx="52" cy="52" r="46" class="sr-bg"/>
    <circle cx="52" cy="52" r="46" class="sr-fg" style="stroke:${scoreColor(score)};stroke-dashoffset:${C}" data-off="${C * (1 - score / 100)}"/></svg>
    <div class="sr-num"><b>${score}</b><small>SWING</small></div></div>`;
}
function animateRings(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.sr-fg', root).forEach(c => { c.style.strokeDashoffset = c.dataset.off; });
  }));
}

RENDER.home = () => {
  const p = S.profile;
  const lv = levelInfo();
  $('#home-level-num').textContent = lv.level;
  $('#home-level-ring').style.strokeDashoffset = 94.25 * (1 - lv.into / lv.need);
  const hr = new Date().getHours();
  const part = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
  const streak = streakDays(Fitness.days());
  $('#home-greet').innerHTML = `${part}${p.name ? `, <b>${esc(p.name)}</b>` : ''}${streak > 1 ? ` · ${streak}-day streak 🔥` : ''}`;

  const sw = latestSwing();
  if (sw) {
    $('#home-hero').innerHTML = `
      <div class="card hero-score">
        ${scoreRing(sw.score)}
        <div class="hero-text">
          <h2>${esc(sw.report.headline)}</h2>
          <p>${esc(sw.view === 'dtl' ? 'Down the line' : 'Face on')} · ${fmtDate(sw.date)}</p>
          <button class="primary-btn sm" data-swing="${sw.id}">View breakdown</button>
        </div>
      </div>`;
    $('#home-hero [data-swing]').addEventListener('click', () => openSaved(sw.id));
    animateRings($('#home-hero'));
  } else {
    $('#home-hero').innerHTML = `
      <div class="card cta-hero">
        <svg class="cta-art" viewBox="0 0 120 120"><circle cx="60" cy="60" r="44" fill="none" stroke="rgba(200,255,92,.18)" stroke-width="8"/><path d="M28 92 L92 28" stroke="#c8ff5c" stroke-width="3"/><path d="M28 92 L70 18" stroke="#ffce54" stroke-width="3"/><circle cx="28" cy="92" r="5" fill="#fff"/></svg>
        <h2>Get your swing score</h2>
        <p>Film one swing. The AI maps 33 body points, draws your plane lines and finds your #1 fix.</p>
        <button class="primary-btn" id="hero-film">${icon('camera')} Analyze my swing</button>
      </div>`;
    $('#hero-film').addEventListener('click', () => go('analyze'));
  }

  // today's session
  ensurePlan();
  const today = S.plan.days.find(d => d.date === dateKey());
  const meta = DAY_META[today.type];
  $('#home-today').innerHTML = `
    <div class="card">
      <div class="card-label">Today <button class="link" data-go-plan>Full week</button></div>
      <div class="today-head">
        <div class="today-icon">${icon(meta.icon)}</div>
        <div><h3>${meta.label}</h3><small>${today.blocks.length ? `${today.mins} min · ${today.blocks.length} blocks` : meta.blurb}</small></div>
      </div>
      ${today.blocks.length ? blockList(today) : ''}
    </div>`;
  $('[data-go-plan]').addEventListener('click', () => go('plan'));
  wireBlocks($('#home-today'), today, () => RENDER.home());

  // focus
  const faults = focusFaults();
  $('#home-focus').innerHTML = faults.length ? `
    <div class="card">
      <div class="card-label">Your fix list <button class="link" data-foryou>Drills for these</button></div>
      <div class="focus-chips">${faults.slice(0, 4).map(f => `<button class="focus-chip ${f.sev === 1 ? 'minor' : ''}" data-fault="${f.key}"><i></i>${esc(FAULTS[f.key].title)}</button>`).join('')}</div>
      ${S.screen ? '' : `<button class="ghost-btn full" data-check style="margin-top:12px">${icon('user')} Is it your body or your technique? 5-min check</button>`}
    </div>` : '';
  $('#home-focus [data-check]')?.addEventListener('click', () => openBodyCheck(() => RENDER.home()));
  $$('#home-focus [data-fault], #home-focus [data-foryou]').forEach(b => b.addEventListener('click', () => go('drills', { cat: 'foryou' })));

  $('#home-recent').innerHTML = S.swings.length > 1 ? `<div class="section-title">Recent swings</div><div class="swing-list" style="margin-top:12px">${S.swings.slice(1, 4).map(swingRow).join('')}</div>` : '';
  wireSwingRows($('#home-recent'));
};

$$('.quick-tile').forEach(t => t.addEventListener('click', () => {
  const g = t.dataset.go;
  if (g === 'putting') openPutting();
  else if (g === 'workout') Fitness.startSwing();
  else go(g);
}));
$('#home-level').addEventListener('click', () => go('profile'));

function swingRow(s) {
  return `<div class="swing-row" data-swing="${s.id}">
    <div class="swing-thumb" style="background-image:url('${s.thumb || ''}')"></div>
    <div class="sw-main"><div class="sw-title">${s.view === 'dtl' ? 'Down the line' : 'Face on'} · ${fmtDate(s.date)}</div>
    <div class="sw-sub">${s.faults.length ? esc(s.faults.slice(0, 2).map(f => FAULTS[f.key].title).join(' · ')) : 'No major faults'}</div></div>
    <div class="sw-score" style="color:${scoreColor(s.score)}">${s.score}</div></div>`;
}
function wireSwingRows(root) { $$('[data-swing]', root).forEach(r => r.addEventListener('click', () => openSaved(r.dataset.swing))); }

/* =====================================================================
   Plan blocks (shared by Home + Plan)
   ===================================================================== */

const doneKey = (day, i) => `${day.date}:${day.blocks[i].kind}:${day.blocks[i].id}`;

function blockList(day) {
  return `<div class="block-list">${day.blocks.map((b, i) => {
    const done = !!S.planDone[doneKey(day, i)];
    let sub = `${b.mins} min`;
    if (b.kind === 'drill') { const d = drillById(b.id); if (d) sub = `${d.sets} × ${unitLabel(d, repsFor(d, S.profile))} · ${d.where === 'home' ? 'Home' : 'Practice'} · ${b.mins} min`; }
    if (b.kind === 'fit') sub = `${b.id === 'warmup' ? 'Loosen up' : b.pid === 'swing' ? 'Trains what your swing needs' : 'From your fitness plan'} · ${b.mins} min`;
    return `<div class="block-row ${done ? 'done' : ''}" data-i="${i}">
      <button class="chk" data-chk="${i}" aria-label="Mark done" style="background:none">${icon('check')}</button>
      <div class="br-main"><div class="br-title">${esc(blockTitle(b))}</div><div class="br-sub">${esc(sub)}</div></div>
      ${icon('next')}</div>`;
  }).join('')}</div>`;
}

function wireBlocks(root, day, rerender) {
  $$('.block-row', root).forEach(row => {
    const i = Number(row.dataset.i), b = day.blocks[i];
    row.addEventListener('click', (e) => {
      if (e.target.closest('[data-chk]')) {
        toggleBlock(day, i);
        rerender();
        return;
      }
      const ctx = { day, i, onDone: rerender };
      if (b.kind === 'drill') openDrill(b.id, ctx);
      else if (b.kind === 'fit') {
        if (b.id === 'warmup') Fitness.startWarmup();
        else if (b.planId) Fitness.startPlan(b.planId);
        else Fitness.startSwing();
      }
      else if (b.kind === 'swing') go('analyze');
    });
  });
}

function toggleBlock(day, i, forceOn = false) {
  const k = doneKey(day, i);
  if (S.planDone[k] && !forceOn) delete S.planDone[k];
  else S.planDone[k] = true;
  save();
  const allDone = day.blocks.every((_, j) => S.planDone[doneKey(day, j)]);
  if (allDone && !S.planDone[`${day.date}:all`]) {
    S.planDone[`${day.date}:all`] = true;
    save();
    award(25, 'Session complete');
  }
}

/* =====================================================================
   Analyze (capture)
   ===================================================================== */

let captureView = 'dtl';

const GUIDE = {
  dtl: {
    art: `<svg viewBox="0 0 100 130"><rect x="38" y="96" width="24" height="30" rx="4" fill="none" stroke="#5cc8ff" stroke-width="2"/><circle cx="50" cy="111" r="5" fill="none" stroke="#5cc8ff" stroke-width="2"/>
      <path d="M50 96 L50 70" stroke="rgba(92,200,255,.5)" stroke-dasharray="3 3"/><g stroke="#c8ff5c" stroke-width="3" stroke-linecap="round" fill="none"><circle cx="50" cy="16" r="6"/><path d="M50 22 L50 46 M50 46 L42 64 M50 46 L58 64 M50 28 L64 40"/></g><circle cx="70" cy="62" r="2.5" fill="#fff"/><path d="M50 62 L50 4" stroke="rgba(255,255,255,.15)" stroke-dasharray="2 4"/></svg>`,
    tips: ['Stand behind your hands, with the phone pointing down your target line', 'Phone at hand height, about 10 ft back', 'Whole body, club and ball in frame', 'One swing per clip, address to finish', 'Bright light, and 60 fps or slo-mo if your camera has it, keeps fast hands sharp']
  },
  face: {
    art: `<svg viewBox="0 0 100 130"><rect x="38" y="96" width="24" height="30" rx="4" fill="none" stroke="#5cc8ff" stroke-width="2"/><circle cx="50" cy="111" r="5" fill="none" stroke="#5cc8ff" stroke-width="2"/>
      <g stroke="#c8ff5c" stroke-width="3" stroke-linecap="round" fill="none"><circle cx="50" cy="16" r="6"/><path d="M50 22 L50 46 M50 46 L40 66 M50 46 L60 66 M36 30 L64 30 M44 30 L50 44 L56 30"/></g><circle cx="50" cy="70" r="2.5" fill="#fff"/></svg>`,
    tips: ['Phone facing your chest, square to you', 'Phone at hand height, about 10 ft away', 'Ball in the middle of the frame', 'One swing per clip, address to finish', 'Bright light, and 60 fps or slo-mo if your camera has it, keeps fast hands sharp']
  }
};

RENDER.analyze = (opts = {}) => {
  if (opts.view) captureView = opts.view;
  $$('#view-seg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.view === captureView));
  const g = GUIDE[captureView];
  $('#cam-guide').innerHTML = `<div class="cg-art">${g.art}</div><ul>${g.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  const err = opts.error ? `<div class="card err-card"><div class="card-label" style="color:var(--red)">${opts.noSwing ? 'No swing found' : "Couldn't analyze that one"}</div><p style="margin:0;font-size:14px;color:var(--text-1);line-height:1.5">${esc(opts.error)}</p></div>` : '';
  $('#analyze-history').innerHTML = err + (S.swings.length ? `<div class="section-title" style="margin-top:6px">Swing history</div><div class="swing-list" style="margin-top:12px">${S.swings.map(swingRow).join('')}</div>` : '');
  wireSwingRows($('#analyze-history'));
};

$$('#view-seg .seg-btn').forEach(b => b.addEventListener('click', () => { captureView = b.dataset.view; RENDER.analyze(); }));
['#file-record', '#file-upload'].forEach(sel => $(sel).addEventListener('change', (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (f) runAnalysis({ file: f, view: captureView });
}));
$('#btn-demo').addEventListener('click', () => runAnalysis({ demo: true, view: 'dtl' }));

/* =====================================================================
   Processing pipeline
   ===================================================================== */

function setProc(step, pct) {
  const order = ['model', 'track', 'phases', 'coach'];
  const si = order.indexOf(step);
  $$('#proc-steps li').forEach(li => {
    const i = order.indexOf(li.dataset.step);
    li.className = i < si ? 'done' : i === si ? 'active' : '';
  });
  if (pct != null) {
    $('#proc-ring').style.strokeDashoffset = 327 * (1 - pct);
    $('#proc-pct').textContent = `${Math.round(pct * 100)}%`;
  }
}
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Saved swings keep landmarks compactly: [ms, [[x, y, filled?], ...]].
// A third entry holds the shoulder and hip turn read from the 3D model.
function packFrames(frames) { return frames.map(f => [Math.round(f.t * 1000), f.p.map(q => q.f ? [+q.x.toFixed(4), +q.y.toFixed(4), 1] : [+q.x.toFixed(4), +q.y.toFixed(4)]), ...(f.r ? [f.r.map(Math.round)] : [])]); }
function unpackFrames(packed) { return packed.map(([t, p, r]) => ({ t: t / 1000, r: r || null, p: p.map(([x, y, f]) => f ? { x, y, v: 1, f: 1 } : { x, y, v: 1 }) })); }

async function runAnalysis({ file, demo, view }) {
  go('processing');
  $('#proc-title').textContent = 'Reading your swing';
  setProc('model', 0);
  const video = $('#proc-video');
  try {
    let raw, aspect, videoFile = null, sounds = [];
    if (demo) {
      for (let p = 0; p <= 0.85; p += 0.05) { setProc(p < 0.1 ? 'model' : 'track', p); await wait(70); }
      const d = makeDemoSwing();
      raw = d.frames; aspect = d.aspect;
    } else {
      await loadVideo(video, file);
      let from = 0;
      if (video.duration > MAX_SECONDS + 0.5) {
        from = await pickStart(video.src, video.duration);
        if (from == null) { go('analyze'); return; }
      }
      await loadPose();
      setProc('track', 0.05);
      const r = await extractPose(video, (p) => setProc('track', 0.05 + p * 0.8), from);
      sounds = await impactSounds(file, r.window);
      raw = r.frames; aspect = r.aspect; videoFile = file;
    }
    setProc('phases', 0.88);
    await wait(250);
    const A = analyzeSwing(raw, { view, hand: S.profile.hand, sounds });
    setProc('coach', 0.93);
    $('#proc-title').textContent = 'Your coach is reviewing';
    const prev = prevSwing(view, demo);
    // The workout shown with the review: this swing's faults come first.
    pendingFaults = demo && S.swings.some(s => !s.demo) ? null : A.faults;
    const workout = Fitness.preview().map(x => x.name);
    const report = await getCoaching(A, S.profile, { prev, screen: S.screen, workout, putting: weakPutt() });
    pendingFaults = null;
    setProc('coach', 1);

    const rec = {
      id: String(Date.now()), date: new Date().toISOString(), day: dateKey(), view, demo: !!demo,
      v: 3, score: A.score, cats: A.cats, metrics: A.metrics, faults: A.faults, sounds, report, aspect, quality: A.quality,
      frames: packFrames(A.frames), thumb: await makeThumb(A, aspect, demo ? null : video)
    };
    addSwing(rec);
    ensurePlan(true);
    addXP(40);
    Review.open(rec, { A, videoURL: videoFile ? video.src : null });
    toast(`${icon('spark')} <span>Swing analyzed · <b>+40 XP</b></span>`);
  } catch (e) {
    pendingFaults = null;
    if (!e.noSwing) console.error(e);
    go('analyze', { error: e.message || 'Something went wrong while analyzing the video.', noSwing: !!e.noSwing });
  }
}

let pendingFaults = null;

// Last swing from the same angle (samples only compare with samples).
function prevSwing(view, demo, beforeId = null) {
  const i = beforeId ? S.swings.findIndex(s => s.id === beforeId) + 1 : 0;
  return S.swings.slice(i).find(s => s.view === view && !!s.demo === !!demo) || null;
}

// Long clip: ask where the swing starts instead of guessing from the first 20s.
function pickStart(src, duration) {
  return new Promise((resolve) => {
    let picked = null;
    const max = Math.max(0, duration - 3);
    openSheet(`
      <h2 style="margin:0 0 6px">Where's your swing?</h2>
      <p class="sh-note">This clip is ${Math.round(duration)} seconds. Slide to a second or two before you start your swing. We'll read the next ${MAX_SECONDS} seconds.</p>
      <video class="pick-video" id="pick-video" playsinline muted preload="auto" src="${src}#t=0.1"></video>
      <input type="range" id="pick-at" min="0" max="${max}" step="0.25" value="0" aria-label="Start time">
      <div class="pick-time" id="pick-time">0:00</div>
      <button class="primary-btn" id="pick-go">Read from here</button>`, () => resolve(picked));
    const v = $('#pick-video'), r = $('#pick-at');
    r.addEventListener('input', () => {
      const t = Number(r.value);
      $('#pick-time').textContent = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
      if (!v.seeking) v.currentTime = t;
    });
    v.addEventListener('seeked', () => { if (Math.abs(v.currentTime - Number(r.value)) > 0.3) v.currentTime = Number(r.value); });
    $('#pick-go').addEventListener('click', () => { picked = Number(r.value); closeSheet(); });
  });
}

async function makeThumb(A, aspect, video) {
  try {
    const c = document.createElement('canvas');
    const H = 128, W = Math.round(H * aspect);
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const f = A.frames[A.phases.top];
    const v = framePx(golferFrame(A, aspect), W, H);
    ctx.translate(v.x, v.y); ctx.scale(v.z, v.z);
    if (video) {
      // wait for the seek so the thumbnail is the top of the swing, not a stale frame
      await new Promise(r => { video.addEventListener('seeked', r, { once: true }); video.currentTime = f.t; setTimeout(r, 1500); });
      ctx.drawImage(video, 0, 0, W, H);
    }
    else drawStage(ctx, W, H, aspect, f.p, A.geo.view);
    return c.toDataURL('image/jpeg', 0.6);
  } catch (e) { return ''; }
}

/* =====================================================================
   Review player
   ===================================================================== */

// Box around the golfer over the whole swing, with room for the club, so a
// golfer filmed small fills the frame. {z, cx, cy}: zoom and centre (0..1).
function golferFrame(A, aspect) {
  const F = A.frames, ph = A.phases;
  const xs = [], ys = [];
  for (let i = ph.address; i <= ph.finish; i++) F[i].p.forEach((q, j) => { if (j === 0 || j >= 11) { xs.push(q.x / aspect); ys.push(q.y); } });
  // 2nd–98th percentile so one stray point can't blow the box open
  const pct = (a, k) => { const s = a.slice().sort((m, n) => m - n); return s[Math.round(k * (s.length - 1))]; };
  let x0 = pct(xs, 0.02), x1 = pct(xs, 0.98), y0 = pct(ys, 0.02), y1 = pct(ys, 0.98);
  const h = y1 - y0;
  // The club reaches about half a body height past the hands.
  y0 -= h * 0.3; y1 += h * 0.06; x0 -= h * 0.35 / aspect; x1 += h * 0.35 / aspect;
  const z = Math.min(1 / (x1 - x0), 1 / (y1 - y0), 3);
  return { z: z > 1.12 ? z : 1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

// Zoom state -> pixel transform for a W×H box, keeping the picture covering it.
function framePx(fr, W, H) {
  const h = 0.5 / fr.z;
  const cx = Math.max(h, Math.min(1 - h, fr.cx)), cy = Math.max(h, Math.min(1 - h, fr.cy));
  return { z: fr.z, x: W / 2 - fr.z * cx * W, y: H / 2 - fr.z * cy * H, W, H, cx, cy };
}

const Review = {
  rec: null, A: null, aspect: 9 / 16, mode: 'stage', t: 0,
  playing: false, rate: 0.5, raf: 0, last: 0,
  seeking: false, seekTarget: null, dragging: false,
  ov: { lines: true, skeleton: true, path: true, angles: true },
  fit: { z: 1, cx: 0.5, cy: 0.5 }, zoom: { z: 1, cx: 0.5, cy: 0.5 }, gestureEnd: 0,

  view() {
    const st = $('#stage');
    const v = framePx(this.zoom, st.clientWidth, st.clientHeight);
    this.zoom.cx = v.cx; this.zoom.cy = v.cy;
    return v;
  },

  // Zoom/pan from view v0 so the picture under screen point (sx0, sy0) ends
  // up at (sx1, sy1). Covers pinch, drag-to-pan and the +/- buttons.
  moveView(v0, z, sx0, sy0, sx1 = sx0, sy1 = sy0) {
    z = Math.max(1, Math.min(5, z));
    const ux = (sx0 - v0.x) / (v0.z * v0.W), uy = (sy0 - v0.y) / (v0.z * v0.H);
    this.zoom = { z, cx: (v0.W / 2 - sx1 + z * ux * v0.W) / (z * v0.W), cy: (v0.H / 2 - sy1 + z * uy * v0.H) / (z * v0.H) };
    this.applyView();
  },

  // Frame button: framed on the golfer <-> whole video.
  toggleFit() {
    if (this.zoom.z > 1.01) this.zoom = { z: 1, cx: 0.5, cy: 0.5 };
    else this.zoom = this.fit.z > 1 ? { ...this.fit } : { z: 2, cx: this.fit.cx, cy: this.fit.cy };
    this.applyView();
  },

  applyView() {
    const v = this.view();
    $('#review-video').style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
    $('#stage').classList.toggle('zoomed', v.z > 1.01);
    $('#zoom-fit').classList.toggle('active', v.z > 1.01);
    if (!this.playing) this.draw();
  },

  open(rec, { A = null, videoURL = null } = {}) {
    this.stop();
    this.rec = rec;
    this.aspect = rec.aspect;
    try {
      this.A = A || (rec.frames ? analyzeSwing(unpackFrames(rec.frames), { view: rec.view, hand: S.profile.hand, ball: rec.ball, cleaned: true, traced: rec.v >= 3, sounds: rec.sounds || [] }) : null);
      // Saved before the hand path was traced: fix it once and keep the result.
      if (this.A && !A && !(rec.v >= 3)) {
        const N = this.A;
        Object.assign(rec, { v: 3, score: N.score, cats: N.cats, metrics: N.metrics, faults: N.faults, frames: packFrames(N.frames) });
        if (rec.report?.source !== 'ai') rec.report = { ...localCoach(N, S.profile, { screen: S.screen }), source: 'local' };
        save();
      }
    } catch (e) { this.A = null; }
    this.mode = videoURL ? 'video' : 'stage';
    this.seeking = false; this.seekTarget = null; this.dragging = false;
    const v = $('#review-video');
    if (videoURL) { v.src = videoURL; v.style.display = ''; v.playbackRate = this.rate; }
    else { v.removeAttribute('src'); v.load(); v.style.display = 'none'; }
    go('review');
  },

  bounds() {
    const F = this.A.frames, ph = this.A.phases;
    return { start: Math.max(F[0].t, F[ph.address].t - 0.25), end: Math.min(F[F.length - 1].t, F[ph.finish].t + 0.4) };
  },

  // Seeking a phone video is slow. Dragging the scrubber fires dozens of
  // seeks a second, and stacking them is what froze the picture. Only one
  // seek runs at a time; while it runs we just remember the latest target,
  // and the overlay is drawn when the frame actually lands.
  seekTime(t) {
    this.pause();
    const b = this.bounds();
    this.t = Math.max(b.start, Math.min(b.end, t));
    if (this.mode !== 'video') { this.draw(); return; }
    this.seekTarget = this.t;
    if (!this.seeking) this.flushSeek();
    this.drawUI();
  },

  flushSeek() {
    if (this.seekTarget == null) return;
    const v = $('#review-video');
    this.seeking = true;
    const t = this.seekTarget; this.seekTarget = null;
    v.currentTime = t;
    // safety net: some browsers skip `seeked` for a no-op seek
    clearTimeout(this.seekTimer);
    this.seekTimer = setTimeout(() => { if (this.seeking) this.onSeeked(); }, 800);
  },

  onSeeked() {
    clearTimeout(this.seekTimer);
    this.seeking = false;
    if (this.seekTarget != null) { this.flushSeek(); return; }
    if (!this.playing && this.A) { this.t = $('#review-video').currentTime; this.draw(); }
  },

  play() {
    if (!this.A) return;
    const b = this.bounds();
    if (this.t >= b.end - 0.02 || this.t < b.start) this.t = b.start;
    this.playing = true;
    $('#stage-play').innerHTML = icon('pause');
    cancelAnimationFrame(this.raf);
    this.last = performance.now();
    if (this.mode === 'video') {
      const v = $('#review-video');
      v.playbackRate = this.rate;
      if (Math.abs(v.currentTime - this.t) > 0.02) v.currentTime = this.t;
      v.play().catch(() => this.pause());
      // Sync the overlay to the exact frame on screen when the browser can tell us.
      if (v.requestVideoFrameCallback) {
        const onFrame = (now, meta) => {
          if (!this.playing) return;
          this.t = meta.mediaTime;
          if (this.t >= this.bounds().end) this.pause();
          this.draw();
          if (this.playing) v.requestVideoFrameCallback(onFrame);
        };
        v.requestVideoFrameCallback(onFrame);
        return;
      }
    }
    this.loop();
  },

  pause() {
    this.playing = false;
    $('#stage-play').innerHTML = icon('play');
    if (this.mode === 'video') $('#review-video').pause();
  },

  stop() { this.pause(); cancelAnimationFrame(this.raf); },

  loop() {
    const now = performance.now();
    if (this.playing) {
      const b = this.bounds();
      if (this.mode === 'video') this.t = $('#review-video').currentTime;
      else this.t += (now - this.last) / 1000 * this.rate;
      if (this.t >= b.end) { this.t = b.end; this.pause(); }
    }
    this.last = now;
    this.draw();
    if (this.playing) this.raf = requestAnimationFrame(() => this.loop());
  },

  phaseKeys() {
    const ph = this.A.phases;
    return ['address', 'halfway', 'top', 'delivery', 'impact', 'release', 'finish'].filter(k => ph[k] != null && !(k === 'finish' && ph.finishClipped));
  },

  drawUI() {
    const { frames, phases } = this.A;
    $('#stage-phase').textContent = phaseAt(phases, frames, this.t);
    const b = this.bounds();
    if (!this.dragging) $('#scrub').value = Math.round((this.t - b.start) / (b.end - b.start || 1) * 1000);
    const near = nearestPhase(phases, frames, this.t, this.phaseKeys());
    $$('#phase-chips button').forEach(btn => btn.classList.toggle('active', btn.dataset.ph === near));
  },

  draw() {
    if (!this.A) return;
    const cv = $('#review-canvas');
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const v = this.view();
    if (this.mode === 'stage') {
      ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.z, v.z);
      drawStage(ctx, W, H, this.aspect, poseAt(this.A.frames, this.t), this.A.geo.view);
      ctx.restore();
    }
    drawOverlay(ctx, W, H, this.aspect, this.A, this.t, { ...this.ov, view: v });
    this.drawUI();
  }
};

$('#review-video').addEventListener('seeked', () => Review.onSeeked());

RENDER.review = () => {
  const { rec, A } = Review;
  $('#review-date').textContent = 'Swing review';
  $('#review-view').textContent = `${rec.view === 'dtl' ? 'Down the line' : 'Face on'} · ${fmtDate(rec.date)}${rec.demo ? ' · sample' : ''}`;
  const src = $('#review-source');
  src.className = 'ai-pill' + (rec.report.source === 'ai' ? '' : ' local');
  src.innerHTML = `${icon('spark')}${rec.report.source === 'ai' ? 'AI Coach' : 'On-device'}`;

  const stage = $('#stage');
  stage.style.display = A ? '' : 'none';
  $$('.scrub').forEach(s => { s.style.display = A ? '' : 'none'; });
  if (A) {
    // Size the stage from the video's shape so a tall phone clip is never
    // squashed to fit the screen height.
    stage.style.aspectRatio = `${rec.aspect}`;
    stage.style.width = `min(100%, calc(${window.innerWidth >= 700 ? 70 : 62}dvh * ${rec.aspect}))`;
    stage.style.maxHeight = 'none';
    $('#scrub').min = 0; $('#scrub').max = 1000;
    const ph = A.phases;
    const names = { address: 'Setup', halfway: 'Half', top: 'Top', delivery: 'Down', impact: 'Impact', release: 'Release', finish: 'Finish' };
    $('#phase-chips').innerHTML = Review.phaseKeys().map(k => `<button data-ph="${k}">${names[k]}</button>`).join('');
    $$('#phase-chips button').forEach(b => b.addEventListener('click', () => Review.seekTime(A.frames[ph[b.dataset.ph]].t)));
    const q = A.quality || rec.quality;
    const hints = [];
    if (rec.view === 'dtl') hints.push('Pause and tap the ball to fine-tune the plane lines');
    if (ph.finishClipped) hints.push('Clip ends before your finish');
    if (q && q.pct < 85) hints.push(`Tracking ${q.pct}%: faded points are estimated`);
    $('#stage-hint').textContent = hints.join(' · ');
    Review.t = A.frames[ph.address].t;
    if (Review.mode === 'video') $('#review-video').currentTime = Review.t;
    // Start framed on the golfer so a small figure fills the screen.
    Review.fit = golferFrame(A, rec.aspect);
    Review.zoom = { ...Review.fit };
    requestAnimationFrame(() => { Review.applyView(); setTimeout(() => { if (current === 'review') Review.play(); }, 500); });
  }
  renderReviewBody();
};

// How far a reading is outside its target range (0 = in range).
function missBy(m) {
  if (typeof m.value !== 'number' || !Array.isArray(m.ideal)) return { good: 0, warn: 1, bad: 2 }[m.status];
  return Math.max(0, m.ideal[0] - m.value, m.value - m.ideal[1]);
}

function changeTag(m, prev) {
  const p = prev?.metrics.find(x => x.key === m.key);
  if (!p || (m.conf ?? 1) < MIN_CONF || (p.conf ?? 1) < MIN_CONF || typeof p.value !== typeof m.value) return '';
  const d = missBy(p) - missBy(m), big = typeof m.value === 'number' ? Math.max(0.3, (m.ideal[1] - m.ideal[0]) * 0.1) : 0.5;
  if (Math.abs(d) < big) return '';
  return `<span class="m-chg ${d > 0 ? 'up' : 'down'}">${d > 0 ? 'Better' : 'Slipped'}, was ${esc(p.value)}${esc(p.unit || '')}</span>`;
}

function metricCard(m, prev = null) {
  const conf = m.conf ?? 1;
  const val = typeof m.value === 'number' ? `${m.value > 0 && ['in'].includes(m.unit) ? '+' : ''}${m.value}<small>${esc(m.unit)}</small>` : esc(m.value);
  const ideal = Array.isArray(m.ideal) ? `Target ${m.ideal[0]} to ${m.ideal[1]}${m.unit}` : `Target: ${esc(m.ideal)}`;
  const w = m.status === 'good' ? 92 : m.status === 'warn' ? 55 : 22;
  if (conf < MIN_CONF) return `<div class="metric unsure" data-phase="${m.phase}" style="--w:0%">
    <div class="m-label">${esc(m.label)}</div><div class="m-val">${val}</div>
    <div class="m-ideal">Too blurry or hidden to judge. Not scored.</div></div>`;
  return `<div class="metric ${m.status}" data-phase="${m.phase}" style="--w:${w}%">
    <div class="m-label">${esc(m.label)}</div><div class="m-val">${val}</div>
    <div class="m-ideal">${ideal}${m.detail ? ` · ${esc(m.detail)}` : ''}${conf < 0.7 ? ' · rough estimate' : ''}</div>${changeTag(m, prev)}<div class="m-bar"></div></div>`;
}

// Score per part of the swing.
function areaCard(rec) {
  const cats = rec.cats || Review.A?.cats;
  if (!cats) return '';
  return `<div class="card"><div class="card-label">By part of the swing</div>${Object.entries(AREAS).filter(([k]) => cats[k] != null).map(([k, label]) =>
    `<div class="area"><span>${label}</span><div class="area-bar"><i style="width:${cats[k]}%;background:${scoreColor(cats[k])}"></i></div><b>${cats[k]}</b></div>`).join('')}</div>`;
}

// What changed since the last swing filmed from this angle.
function trackerCard(rec, prev) {
  if (!prev) return '';
  const was = prev.faults.map(f => f.key), now = rec.faults.map(f => f.key), d = rec.score - prev.score;
  // Only call something fixed if this clip could see it clearly.
  const clear = (f) => { const m = rec.metrics.find(x => x.key === f.metric); return !m || (m.conf ?? 1) >= MIN_CONF; };
  const row = (cls, tag, k) => `<li class="${cls}"><b>${tag}</b><span>${esc(FAULTS[k].title)}</span></li>`;
  const rows = [
    ...prev.faults.filter(f => FAULTS[f.key] && !now.includes(f.key) && clear(f)).map(f => row('ok', 'Fixed', f.key)),
    ...now.filter(k => was.includes(k)).map(k => row('still', 'Still there', k)),
    ...now.filter(k => !was.includes(k)).map(k => row('new', 'New', k))
  ].slice(0, 6);
  return `<div class="card"><div class="card-label">Since ${fmtDate(prev.date)}</div>
    <p class="trk-score">${Math.abs(d) < 3 ? `About the same score as last time (${prev.score})` : `${d > 0 ? 'Up' : 'Down'} ${Math.abs(d)} from ${prev.score}`}</p>
    ${rows.length ? `<ul class="tracker">${rows.join('')}</ul>` : ''}</div>`;
}

const list = (keys) => keys.map(k => NEEDS[k].label.toLowerCase()).join(' and ');
function causeLine(key) {
  const c = faultCause(key, S.screen);
  if (c.verdict === 'body') return `<b>Likely your body:</b> your check showed limited ${list(c.limits)}. The workout below is part of this fix.`;
  if (c.verdict === 'technique') return `<b>Likely technique:</b> your ${list(c.clear)} tested fine, so lean on the drills.`;
  if (c.verdict === 'mixed') return `<b>A bit of both:</b> ${list(c.limits)} tested limited, ${list(c.clear)} tested fine.`;
  if (S.screen) return '';
  return '<b>Body or technique?</b> <button class="link" data-check>Take the 5-minute check</button>';
}

function workoutSection(r) {
  const ex = Fitness.preview();
  if (!ex.length) return '';
  return `<div class="section-title">Your workout</div>
    <div class="card">
      ${r.bodyLink ? `<p class="wk-link">${esc(r.bodyLink)}</p>` : ''}
      <div class="wk-list">${ex.map(x => `<div class="wk-row"><div class="wk-art">${x.art}</div><div><b>${esc(x.name)}</b><small>${esc(x.dose)}</small><p>${esc(x.why)}</p></div></div>`).join('')}</div>
      <button class="primary-btn" id="rv-workout">${icon('play')} Start this workout</button>
      ${Fitness.hasSwingPlan() ? '' : `<button class="ghost-btn full" id="rv-program" style="margin-top:10px">Make it a 6-week plan</button>`}
      <p class="fine">Not medical advice. Skip anything that hurts.</p>
    </div>`;
}

function renderReviewBody() {
  const { rec } = Review;
  const r = rec.report;
  const legend = rec.view === 'dtl'
    ? `<span><i style="background:#c8ff5c"></i>Shaft plane</span><span><i style="background:#ffce54"></i>Shoulder plane</span><span><i style="background:#5cc8ff"></i>Spine / hip line</span><span><i style="background:#fff"></i>Backswing</span><span><i style="background:#ff5c6c"></i>Downswing</span><span><i class="est"></i>Dotted: estimated</span>`
    : `<span><i style="background:#5cc8ff"></i>Sway lines</span><span><i style="background:#ffce54"></i>Head zone / shoulders</span><span><i style="background:#b18bff"></i>Hips</span><span><i style="background:#fff"></i>Backswing</span><span><i style="background:#ff5c6c"></i>Downswing</span><span><i class="est"></i>Dotted: estimated</span>`;
  const drills = (r.drillIds || []).map(drillById).filter(Boolean).slice(0, 4);
  const prev = prevSwing(rec.view, rec.demo, rec.id);

  $('#review-body').innerHTML = `
    <div class="legend">${legend}</div>

    <div class="card hero-score">
      ${scoreRing(rec.score)}
      <div class="hero-text"><h2>${esc(r.headline)}</h2><p style="margin:0">${esc(r.weeklyFocus || '')}</p></div>
    </div>

    <div class="card">
      <div class="card-label">Coach's read</div>
      <p style="margin:0;font-size:15px;line-height:1.6;color:var(--text-0)">${esc(r.summary)}</p>
    </div>

    ${trackerCard(rec, prev)}

    ${r.priorities?.length ? `<div class="section-title">Fix these first</div>
    <div>${r.priorities.map((p, i) => `
      <div class="priority">
        <div class="pr-head"><div class="pr-num">${i + 1}</div><h4>${esc(p.title)}</h4></div>
        <p><b style="color:var(--text-0)">What we see:</b> ${esc(p.whatWeSee)}</p>
        <p><b style="color:var(--text-0)">Why it matters:</b> ${esc(p.whyItMatters)}</p>
        <div class="feel"><b>THE FEEL</b>${esc(p.feel)}</div>
        ${FAULTS[p.faultKey] && (S.screen || i === 0) && causeLine(p.faultKey) ? `<p class="cause">${causeLine(p.faultKey)}</p>` : ''}
      </div>`).join('')}</div>` : ''}

    ${drills.length ? `<div class="section-title">Your drills <button class="link" id="rv-all-drills">See all</button></div>
      <div class="drill-grid">${drills.map(d => drillCard(d, S.profile)).join('')}</div>` : ''}

    ${workoutSection(r)}

    ${areaCard(rec)}

    <div class="section-title">Measurements</div>
    <p class="fine" style="text-align:left;margin:0">Tap one to jump to that moment. These are estimates from video, and turn angles are the roughest.</p>
    <div class="metric-grid">${rec.metrics.map(m => metricCard(m, prev)).join('')}</div>

    ${r.strengths?.length ? `<div class="card"><div class="card-label">What you're doing well</div>
      <ul class="tip-list strengths">${r.strengths.map(s => `<li>${icon('check')}<span>${esc(s)}</span></li>`).join('')}</ul></div>` : ''}

    ${r.tips?.length ? `<div class="card"><div class="card-label">Coach tips</div>
      <ul class="tip-list">${r.tips.map(t => `<li>${icon('spark')}<span>${esc(t)}</span></li>`).join('')}</ul></div>` : ''}

    <button class="ghost-btn full" id="rv-plan">${icon('plan')} See my practice plan</button>
    <button class="ghost-btn full" id="rv-again">${icon('camera')} Film another swing</button>
  `;
  animateRings($('#review-body'));
  $$('#review-body .metric').forEach(m => m.addEventListener('click', () => {
    const ph = Review.A?.phases; if (!ph) return;
    const k = m.dataset.phase; if (ph[k] != null) { Review.seekTime(Review.A.frames[ph[k]].t); $('#stage').scrollIntoView({ behavior: 'smooth' }); }
  }));
  $$('#review-body .drill-card').forEach(c => c.addEventListener('click', () => openDrill(c.dataset.id)));
  $('#rv-all-drills')?.addEventListener('click', () => go('drills', { cat: 'foryou' }));
  $('#rv-plan').addEventListener('click', () => go('plan'));
  $('#rv-workout')?.addEventListener('click', () => Fitness.startSwing());
  $('#rv-program')?.addEventListener('click', () => Fitness.openSwingPlan());
  $$('#review-body [data-check]').forEach(b => b.addEventListener('click', () => openBodyCheck(() => renderReviewBody())));
  $('#rv-again').addEventListener('click', () => go('analyze', { view: rec.view }));
}

function openSaved(id) {
  const rec = S.swings.find(s => s.id === id);
  if (rec) Review.open(rec);
}

$('#review-back').addEventListener('click', () => go('home'));
$('#stage-play').addEventListener('click', (e) => { e.stopPropagation(); Review.playing ? Review.pause() : Review.play(); });
$('#scrub').addEventListener('input', (e) => {
  if (!Review.A) return;
  Review.dragging = true;
  const b = Review.bounds();
  Review.seekTime(b.start + Number(e.target.value) / 1000 * (b.end - b.start));
});
$('#scrub').addEventListener('change', () => {
  // drag released: one exact seek to where it stopped
  Review.dragging = false;
  Review.seekTime(Review.t);
});
$$('#speed-seg button').forEach(b => b.addEventListener('click', () => {
  Review.rate = Number(b.dataset.rate);
  $$('#speed-seg button').forEach(x => x.classList.toggle('active', x === b));
  if (Review.mode === 'video') $('#review-video').playbackRate = Review.rate;
}));
$$('#overlay-toggles button').forEach(b => b.addEventListener('click', () => {
  Review.ov[b.dataset.ov] = !Review.ov[b.dataset.ov];
  b.classList.toggle('active', Review.ov[b.dataset.ov]);
  Review.draw();
}));

// Zoom: pinch or drag on the video (works while it plays), mouse wheel on a
// computer, or the +/-/frame buttons.
(() => {
  const st = $('#stage');
  const pts = new Map();
  let g = null;
  const snap = () => { g = { v: Review.view(), pts: [...pts.values()].map(p => ({ ...p })), moved: g ? g.moved : false }; };
  st.addEventListener('pointerdown', (e) => {
    if (!Review.A || e.target.closest('button')) return;
    if (!pts.size) g = null;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    snap();
  });
  st.addEventListener('pointermove', (e) => {
    if (!g || !pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = st.getBoundingClientRect();
    const a = [...pts.values()], b = g.pts;
    if (a.length >= 2 && b.length >= 2) {
      const k = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / (Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y) || 1);
      g.moved = true;
      Review.moveView(g.v, g.v.z * k, (b[0].x + b[1].x) / 2 - r.left, (b[0].y + b[1].y) / 2 - r.top, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top);
    } else if (a.length === 1 && g.v.z > 1.01) {
      const dx = a[0].x - b[0].x, dy = a[0].y - b[0].y;
      if (!g.moved && Math.hypot(dx, dy) < 6) return;
      g.moved = true;
      Review.moveView(g.v, g.v.z, b[0].x - r.left, b[0].y - r.top, a[0].x - r.left, a[0].y - r.top);
    }
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return;
    if (g && g.moved) Review.gestureEnd = performance.now();
    if (pts.size) snap();
  };
  st.addEventListener('pointerup', up);
  st.addEventListener('pointercancel', up);
  st.addEventListener('gesturestart', (e) => e.preventDefault()); // iOS page zoom
  st.addEventListener('wheel', (e) => {
    if (!Review.A) return;
    e.preventDefault();
    const r = st.getBoundingClientRect(), v = Review.view();
    Review.moveView(v, v.z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  $$('#stage-zoom button').forEach(b => b.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!Review.A) return;
    const v = Review.view();
    if (b.dataset.zoom === 'fit') Review.toggleFit();
    else Review.moveView(v, v.z * (b.dataset.zoom === 'in' ? 1.4 : 1 / 1.4), v.W / 2, v.H / 2);
  }));
})();

// Tap the ball (down-the-line) to re-anchor the plane lines.
$('#review-canvas').addEventListener('click', (e) => {
  const { rec, A } = Review;
  if (!A || performance.now() - Review.gestureEnd < 350) return; // end of a pinch/drag, not a tap
  if (Review.playing) { Review.pause(); return; }
  if (rec.view !== 'dtl') return;
  const r = e.currentTarget.getBoundingClientRect(), v = Review.view();
  const ball = { x: (e.clientX - r.left - v.x) / (v.z * r.width) * rec.aspect, y: (e.clientY - r.top - v.y) / (v.z * r.height) };
  if (ball.y < 0.5) return; // the ball is on the ground; ignore taps up top
  try {
    const A2 = analyzeSwing(A.frames, { view: rec.view, hand: S.profile.hand, ball, cleaned: true, sounds: rec.sounds || [] });
    Review.A = A2;
    rec.ball = ball; rec.metrics = A2.metrics; rec.faults = A2.faults; rec.score = A2.score; rec.cats = A2.cats;
    save();
    Review.draw();
    renderReviewBody();
    toast(`${icon('target')} <span>Plane lines re-anchored to the ball</span>`, 1600);
  } catch (err) { /* keep previous */ }
});
window.addEventListener('resize', () => { if (current === 'review') Review.applyView(); });

/* =====================================================================
   Drills
   ===================================================================== */

const DR = { tab: 'drills', where: 'all', cat: 'foryou' };
const TRAIN_SUB = { drills: 'Feel it at home. Groove it at the range.', fitness: 'Train the body your swing needs.', putting: 'Make more putts with Greenkeeper.' };

function drillCard(d, profile) {
  const faults = currentFaults();
  const fx = d.fixes.find(f => faults.includes(f));
  const done = S.drillLog.some(l => l.id === d.id && l.day === dateKey());
  return `<button class="drill-card" data-id="${d.id}">
    ${artThumb(d)}
    <div class="dc-main"><div class="dc-name">${esc(d.name)}</div>
      <div class="dc-meta"><span class="pill ${d.where}">${d.where === 'home' ? 'Home' : 'Practice'}</span>
      ${done ? '<span class="pill done">Done today</span>' : fx ? `<span class="pill fix">${esc(FAULTS[fx]?.title || fx)}</span>` : ''}
      <span class="dc-reps">${d.sets} × ${unitLabel(d, repsFor(d, profile))}</span></div></div>
    ${icon('next')}</button>`;
}

// Cartoon art: a still poster on cards, the looping animation in the sheet.
// Posters are cached because the drill lists re-render often.
const artCache = new Map();
function artThumb(d) {
  const left = S.profile?.hand === 'left';
  const key = `${d.id}:${left}`;
  if (!artCache.has(key)) artCache.set(key, hasArt(d.id) ? drillArt(d.id, { animate: false, thumb: true, left, color: CAT_COLOR[d.cat] }) : '');
  const svg = artCache.get(key);
  return svg ? `<div class="dc-art">${svg}</div>` : `<div class="dc-icon c-${CAT_COLOR[d.cat]}">${icon('flag')}</div>`;
}

RENDER.drills = (opts = {}) => {
  if (opts.cat) { DR.cat = opts.cat; DR.tab = 'drills'; }
  if (opts.tab) DR.tab = opts.tab;
  const tab = DR.tab;
  $$('#train-seg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.train === tab));
  $('#train-sub').textContent = TRAIN_SUB[tab];
  $('#where-seg').style.display = $('#cat-chips').style.display = tab === 'drills' ? '' : 'none';
  $('#drills-body').style.display = tab === 'fitness' ? 'none' : '';
  $('#fitness-body').style.display = tab === 'fitness' ? '' : 'none';
  if (tab === 'fitness') { Fitness.mount($('#fitness-body')); return; }
  $$('#where-seg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.where === DR.where));
  $('#cat-chips').innerHTML = CATEGORIES.filter(c => c.key !== 'putting').map(c => `<button class="chip ${c.key === DR.cat ? 'active' : ''}" data-cat="${c.key}">${c.label}</button>`).join('');
  $$('#cat-chips .chip').forEach(b => b.addEventListener('click', () => { DR.cat = b.dataset.cat; RENDER.drills(); }));

  const where = DR.where === 'all' ? null : DR.where;
  const p = S.profile;
  let html = '';

  if (tab === 'drills' && DR.cat === 'foryou') {
    const sw = latestSwing();
    const faults = currentFaults();
    const banner = sw && faults.length
      ? `<b>Built from your latest swings</b><span>Fixing ${faults.slice(0, 3).map(f => FAULTS[f].title.toLowerCase()).join(', ')}. Home drills build the feel, and practice drills groove it with a ball.</span>`
      : `<b>Based on your profile</b><span>Targeting your ${esc(SHOT_SHAPES[p.shotShape]?.label.toLowerCase())} and ${esc(WEAKNESSES[p.weakness]?.label.toLowerCase())}. ${sw ? '' : 'Film a swing to make this sharper.'}</span>`;
    html += `<div class="for-you-banner">${icon('spark')}<div>${banner}</div></div>`;

    const sections = where ? [[where, where === 'home' ? 'Home: feel it' : 'Practice: groove it']] : [['home', 'Home: feel it'], ['practice', 'Practice: groove it']];
    sections.forEach(([w, title]) => {
      const list = recommend({ faults, profile: p, where: w, limit: 5 });
      if (list.length) html += `<div class="section-title">${title}</div><div class="drill-grid">${list.map(d => drillCard(d, p)).join('')}</div>`;
    });
    html += `<div class="section-title">Workout for this</div><button class="workout-card" data-wo><div class="dc-icon">${icon('bolt')}</div>
      <div class="dc-main"><div class="dc-name">Swing Fix workout</div><div class="dc-meta"><span class="dc-reps">Trains ${esc(Fitness.needs().slice(0, 2).map(n => NEEDS[n.need].label.toLowerCase()).join(' and '))}</span></div></div>${icon('next')}</button>`;
    if (!sw) html += `<button class="primary-btn" data-film>${icon('camera')} Analyze my swing for sharper picks</button>`;
  } else {
    const cat = tab === 'putting' ? 'putting' : DR.cat, put = cat === 'putting';
    if (put) {
      const st = window.Greenkeeper?.stats() || {};
      html += `<div class="gk-hero" data-gk>
        <svg class="gk-mark" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="3.5" fill="currentColor"/><path d="M24 10v6M24 32v6M10 24h6M32 24h6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
        <h3>Greenkeeper</h3><p>Gamified putting rounds with strokes-gained scoring and voice input.</p>
        <div class="gk-stats"><div><b>${st.rounds || 0}</b>rounds</div><div><b>${st.lastSG != null ? (st.lastSG >= 0 ? '+' : '') + st.lastSG.toFixed(1) : '—'}</b>last SG</div><div><b>${st.lastMake != null ? st.lastMake + '%' : '—'}</b>made</div></div>
        <button class="primary-btn sm">${icon('play')} Start putting</button></div>`;
      if (st.weak) html += `<div class="for-you-banner">${icon('target')}<div><b>Work on ${esc(st.weak.label)}</b><span>You make ${st.weak.made}% and about ${st.weak.bench}% is expected. Your plan puts the matching drill first.</span></div></div>`;
      html += '<div class="section-title">Putting drills</div>';
    }
    const list = DRILLS.filter(d => d.cat === cat && (put || !where || d.where === where) && !d.action);
    html += list.length ? `<div class="drill-grid">${list.map(d => drillCard(d, p)).join('')}</div>` : `<div class="empty">No ${DR.where} drills in this category. Try "All".</div>`;
  }

  $('#drills-body').innerHTML = html;
  $$('#drills-body .drill-card').forEach(c => c.addEventListener('click', () => openDrill(c.dataset.id)));
  $$('#drills-body [data-wo]').forEach(c => c.addEventListener('click', () => go('drills', { tab: 'fitness' })));
  $('#drills-body [data-gk]')?.addEventListener('click', () => openPutting());
  $('#drills-body [data-film]')?.addEventListener('click', () => go('analyze'));
};

$$('#train-seg .seg-btn').forEach(b => b.addEventListener('click', () => go('drills', { tab: b.dataset.train })));
$$('#where-seg .seg-btn').forEach(b => b.addEventListener('click', () => { DR.where = b.dataset.where; RENDER.drills(); }));

/* =====================================================================
   Sheet: drill detail with rep tracker + tempo trainer
   ===================================================================== */

function openSheet(html, onClose) {
  $('#sheet-body').innerHTML = html;
  $('#sheet').classList.add('open');
  $('#sheet-backdrop').classList.add('open');
  $('#sheet').scrollTop = 0;
  openSheet.onClose = onClose;
}
function closeSheet() {
  $('#sheet').classList.remove('open');
  $('#sheet-backdrop').classList.remove('open');
  Tempo.stop();
  if (openSheet.onClose) { const f = openSheet.onClose; openSheet.onClose = null; f(); }
}
$('#sheet-backdrop').addEventListener('click', closeSheet);

function logDrill(id, sets, xp) {
  S.drillLog.unshift({ id, day: dateKey(), date: new Date().toISOString(), sets, xp });
  if (S.drillLog.length > 500) S.drillLog.length = 500;
  save();
}

function openDrill(id, ctx = null) {
  const d = drillById(id);
  if (!d) return;
  const reps = repsFor(d, S.profile);
  const fixesTitles = d.fixes.filter(f => FAULTS[f]).map(f => FAULTS[f].title);
  const faults = currentFaults();
  const why = fixesTitles.length ? `Fixes: ${fixesTitles.join(' · ')}` : `Builds: ${d.fixes.map(f => WEAKNESSES[f]?.label || f).join(', ')}`;
  let setsDone = 0;

  openSheet(`
    <div class="sh-head">
      <div class="dc-icon c-${CAT_COLOR[d.cat]}" style="width:54px;height:54px">${icon(d.cat === 'putting' ? 'target' : 'flag')}</div>
      <div><h2>${esc(d.name)}</h2><div class="dc-meta"><span class="pill ${d.where}">${d.where === 'home' ? 'Home drill' : 'Practice drill'}</span>
        ${d.fixes.filter(f => faults.includes(f)).map(f => `<span class="pill fix">${esc(FAULTS[f].title)}</span>`).join('')}</div></div>
      <button class="icon-btn" data-close aria-label="Close">${icon('close')}</button>
    </div>
    <div class="sh-stats">
      <div class="sh-stat"><b>${d.sets}</b><span>sets</span></div>
      <div class="sh-stat"><b>${reps}${d.unit === 'sec' ? 's' : ''}</b><span>${d.unit === 'sec' ? 'hold' : d.unit}</span></div>
      <div class="sh-stat"><b>${d.mins}</b><span>minutes</span></div>
    </div>
    ${hasArt(d.id) ? `<div class="sh-art">${drillArt(d.id, { left: S.profile?.hand === 'left', color: CAT_COLOR[d.cat] })}</div>` : ''}
    <div class="equip">${esc(why)}</div>
    <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
    <div class="feel-box"><b>THE FEEL</b>${esc(d.feel)}</div>
    ${d.tool === 'tempo' ? Tempo.html() : ''}
    <div class="equip"><b>You'll need:</b> ${esc(d.equip)}</div>
    ${d.action === 'greenkeeper'
      ? `<button class="primary-btn" data-gk>${icon('play')} Open Greenkeeper</button>`
      : `<div class="rep-tracker">
          <div class="rep-dots">${Array.from({ length: d.sets }, (_, i) => `<div class="rep-dot" data-dot="${i}">${i + 1}</div>`).join('')}</div>
          <div class="rep-label" id="rep-label">Set 1 · <b>${unitLabel(d, reps)}</b></div>
          <button class="primary-btn" id="rep-log">${icon('check')} Log set 1</button>
        </div>`}
  `);

  $('#sheet [data-close]').addEventListener('click', closeSheet);
  if (d.tool === 'tempo') Tempo.wire();
  $('#sheet [data-gk]')?.addEventListener('click', () => {
    const before = window.Greenkeeper.stats().rounds;
    closeSheet();
    openPutting(() => {
      if (window.Greenkeeper.stats().rounds > before) {
        logDrill('gk-round', 1, 20);
        if (ctx) { toggleBlock(ctx.day, ctx.i, true); }
        award(20, 'Putting round logged');
        ctx?.onDone?.();
      }
    });
  });
  $('#rep-log')?.addEventListener('click', () => {
    if (setsDone >= d.sets) return;
    $(`[data-dot="${setsDone}"]`).classList.add('done');
    setsDone++;
    if ('vibrate' in navigator) navigator.vibrate(30);
    if (setsDone < d.sets) {
      $('#rep-label').innerHTML = `Set ${setsDone + 1} · <b>${unitLabel(d, reps)}</b>`;
      $('#rep-log').innerHTML = `${icon('check')} Log set ${setsDone + 1}`;
    } else {
      $('#rep-label').innerHTML = `<b>Drill complete!</b>`;
      $('#rep-log').innerHTML = `${icon('check')} Done`;
      const xp = 10 + d.sets * 2;
      logDrill(d.id, d.sets, xp);
      if (ctx) toggleBlock(ctx.day, ctx.i, true);
      award(xp, `${d.name} done`);
      setTimeout(() => { closeSheet(); ctx?.onDone?.(); if (current === 'drills') RENDER.drills(); }, 900);
    }
  });
}

/* ---------------- Body check: eight self-tests ---------------- */

const LEVEL_WORD = ['Good', 'Some limits', 'Limited'];

function bodyCard() {
  const rows = S.screen ? SCREEN.map(t => ({ t, l: screenLevel(S.screen, t.need[0]) })).filter(r => r.l != null) : [];
  return `<div class="card"><div class="card-label">Body check${S.screen ? `<span style="text-transform:none;letter-spacing:0">${fmtDate(S.screen.date)}</span>` : ''}</div>
    ${rows.length ? rows.map(r => `<div class="bc-res l${r.l}"><span>${NEEDS[r.t.need[0]].label}</span><b>${LEVEL_WORD[r.l]}</b></div>`).join('')
      : '<p class="sh-note">Eight quick tests at home. They show whether a swing fault comes from your body or your technique, and point your workouts at the right thing.</p>'}
    <button class="ghost-btn full" data-check style="margin-top:12px">${rows.length ? 'Redo the check' : 'Start the 5-minute check'}</button></div>`;
}

function openBodyCheck(onDone) {
  let i = -1;
  const answers = {};
  const finish = () => {
    if (!Object.keys(answers).length) { closeSheet(); return; }
    S.screen = { date: new Date().toISOString(), answers };
    save();
    Fitness.refocus();
    const top = bodyNeeds({ faults: focusFaults(), screen: S.screen, profile: S.profile }).slice(0, 3);
    openSheet(`
      <h2 style="margin:0 0 6px">Your body check</h2>
      ${SCREEN.filter(t => answers[t.id]).map(t => { const l = screenLevel(S.screen, t.need[0]); return `<div class="bc-res l${l}"><span>${NEEDS[t.need[0]].label}</span><b>${LEVEL_WORD[l]}</b></div>`; }).join('')}
      <div class="feel-box" style="margin-top:14px"><b>YOUR WORKOUTS NOW TRAIN</b>${esc(top.map(n => NEEDS[n.need].label).join(', '))}</div>
      <button class="primary-btn" id="bc-go">${icon('play')} Start a workout</button>
      <button class="ghost-btn full" id="bc-close" style="margin-top:10px">Done</button>`, onDone);
    $('#bc-go').addEventListener('click', () => { closeSheet(); Fitness.startSwing(); });
    $('#bc-close').addEventListener('click', closeSheet);
  };
  const step = () => {
    if (i >= SCREEN.length) { finish(); return; }
    if (i < 0) {
      openSheet(`
        <div class="sh-head"><h2 style="flex:1">5-minute body check</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
        <p class="sh-note">Eight simple moves. You need a chair, a club and some floor. Be honest, a fail is useful.</p>
        <p class="sh-note">Warm up first. Skip any test that hurts or that a doctor told you to avoid, and hold something for the balance one.</p>
        <button class="primary-btn" id="bc-start">Start</button>`);
      $('#bc-start').addEventListener('click', () => { i = 0; step(); });
    } else {
      const t = SCREEN[i];
      const opts = t.sided ? [['ok', 'Both sides pass'], ['left', 'Left falls short'], ['right', 'Right falls short'], ['both', 'Both fall short']]
        : [['ok', 'Yes, easily'], ['some', 'Almost'], ['no', 'No']];
      openSheet(`
        <div class="sh-head"><div style="flex:1"><small class="bc-n">${i + 1} of ${SCREEN.length}</small><h2>${esc(t.name)}</h2></div><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
        <div class="fig-box">${Fitness.art(t.art)}</div>
        <ol class="steps">${t.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>
        <div class="feel-box"><b>A PASS IS</b>${esc(t.pass)}</div>
        <div class="bc-opts">${opts.map(([v, l]) => `<button class="opt" data-a="${v}"><b>${l}</b></button>`).join('')}</div>
        <button class="text-btn" id="bc-skip" style="color:var(--text-1)">Skip this one</button>`);
      $$('#sheet [data-a]').forEach(b => b.addEventListener('click', () => { answers[t.id] = b.dataset.a; i++; step(); }));
      $('#bc-skip').addEventListener('click', () => { i++; step(); });
    }
    $('#sheet [data-close]')?.addEventListener('click', closeSheet);
  };
  step();
}

/* ---------------- Tempo trainer (3:1) ---------------- */

const Tempo = {
  frames: 21, timer: null, ctx: null,
  html() {
    return `<div class="tempo-box">
      <div class="card-label" style="margin:0">3:1 Tempo Trainer</div>
      <div class="tempo-beats"><div class="tempo-beat" data-b="0">Go</div><div class="tempo-beat" data-b="1">Top</div><div class="tempo-beat" data-b="2">Hit</div></div>
      <div class="tempo-speeds speed-seg">${[18, 21, 24, 27].map(f => `<button data-f="${f}" class="${f === this.frames ? 'active' : ''}">${f}/${f / 3}</button>`).join('')}</div>
      <button class="ghost-btn" id="tempo-go">${icon('play')} Start beeps</button>
      <small style="color:var(--text-2);font-size:11px;text-align:center">21/7 is the tour average. Lower numbers are faster.</small></div>`;
  },
  wire() {
    $$('.tempo-speeds button').forEach(b => b.addEventListener('click', () => {
      this.frames = Number(b.dataset.f);
      $$('.tempo-speeds button').forEach(x => x.classList.toggle('active', x === b));
      if (this.timer) { this.stop(); this.start(); }
    }));
    $('#tempo-go').addEventListener('click', () => this.timer ? this.stop() : this.start());
  },
  beep(freq) {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = this.ctx || new AC();
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.25, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + 0.13);
  },
  flash(i) {
    $$('.tempo-beat').forEach(b => b.classList.toggle('on', Number(b.dataset.b) === i));
    setTimeout(() => $(`.tempo-beat[data-b="${i}"]`)?.classList.remove('on'), 120);
  },
  start() {
    const back = this.frames / 30 * 1000, down = back / 3;
    const cycle = () => {
      this.beep(660); this.flash(0);
      setTimeout(() => { if (!this.timer) return; this.beep(660); this.flash(1); }, back);
      setTimeout(() => { if (!this.timer) return; this.beep(990); this.flash(2); }, back + down);
    };
    this.timer = setInterval(cycle, back + down + 1700);
    cycle();
    const b = $('#tempo-go'); if (b) b.innerHTML = `${icon('pause')} Stop`;
  },
  stop() {
    clearInterval(this.timer); this.timer = null;
    const b = $('#tempo-go'); if (b) b.innerHTML = `${icon('play')} Start beeps`;
  }
};

/* =====================================================================
   Putting (Greenkeeper)
   ===================================================================== */

function openPutting(onClose) {
  window.Greenkeeper.onClose = () => {
    window.Greenkeeper.onClose = null;
    if (typeof onClose === 'function') onClose();
    if (RENDER[current] && current !== 'review') RENDER[current]();
  };
  window.Greenkeeper.open();
}

/* =====================================================================
   Plan
   ===================================================================== */

let planSel = null;

RENDER.plan = () => {
  ensurePlan();
  const plan = S.plan;
  const todayK = dateKey();
  if (!planSel || !plan.days.some(d => d.date === planSel)) planSel = todayK;
  const built = plan.builtFrom?.length ? `Focus: ${plan.builtFrom.map(f => FAULTS[f]?.title).filter(Boolean).join(' · ')}` : 'Built from your profile. Film a swing to target your faults.';
  $('#plan-sub').textContent = built;

  $('#week-strip').innerHTML = plan.days.map(d => {
    const dt = new Date(d.date + 'T12:00');
    const all = d.blocks.length && d.blocks.every((_, i) => S.planDone[doneKey(d, i)]);
    return `<button class="wd ${d.date === planSel ? 'sel' : ''} ${d.date === todayK ? 'today' : ''} ${d.blocks.length ? 'has' : ''} ${all ? 'complete' : ''}" data-d="${d.date}">
      <small>${dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2).toUpperCase()}</small><b>${dt.getDate()}</b><i></i></button>`;
  }).join('');
  $$('#week-strip .wd').forEach(b => b.addEventListener('click', () => { planSel = b.dataset.d; RENDER.plan(); }));

  const day = plan.days.find(d => d.date === planSel);
  const meta = DAY_META[day.type];
  const sessions = plan.days.filter(d => d.blocks.length).length;
  const totalMins = plan.days.reduce((s, d) => s + d.mins, 0);
  const doneCount = plan.days.reduce((s, d) => s + d.blocks.filter((_, i) => S.planDone[doneKey(d, i)]).length, 0);
  const blockCount = plan.days.reduce((s, d) => s + d.blocks.length, 0);

  $('#plan-body').innerHTML = `
    <div class="card">
      <div class="today-head">
        <div class="today-icon">${icon(meta.icon)}</div>
        <div><h3>${meta.label}</h3><small>${day.blocks.length ? `${day.mins} min · ${esc(meta.blurb)}` : esc(meta.blurb)}</small></div>
      </div>
      ${day.blocks.length ? blockList(day) : `<button class="ghost-btn full" data-rest-swing>${icon('swing')} Rewatch your last swing</button>`}
    </div>
    <div class="plan-meta">
      <div><b>${sessions}</b><span>sessions</span></div>
      <div><b>${Math.round(totalMins / 60 * 10) / 10}h</b><span>this week</span></div>
      <div><b>${blockCount ? Math.round(doneCount / blockCount * 100) : 0}%</b><span>complete</span></div>
    </div>
    <div class="card">
      <div class="card-label">Days per week</div>
      <div class="days-picker" id="plan-days">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button data-n="${n}" class="${S.profile.days === n ? 'active' : ''}">${n}</button>`).join('')}</div>
      <button class="text-btn" id="plan-rebuild" style="color:var(--lime);text-decoration:none;font-weight:700">Rebuild plan from latest swing</button>
    </div>`;
  wireBlocks($('#plan-body'), day, () => RENDER.plan());
  $('[data-rest-swing]')?.addEventListener('click', () => { const s = latestSwing(); s ? openSaved(s.id) : go('analyze'); });
  $$('#plan-days button').forEach(b => b.addEventListener('click', () => {
    S.profile.days = Number(b.dataset.n);
    ensurePlan(true);
    RENDER.plan();
    toast(`${icon('plan')} <span>Plan rebuilt for ${S.profile.days} days/week</span>`);
  }));
  $('#plan-rebuild').addEventListener('click', () => { ensurePlan(true); RENDER.plan(); toast(`${icon('spark')} <span>Fresh plan built</span>`); });
};

/* =====================================================================
   Profile
   ===================================================================== */

RENDER.profile = () => {
  const p = S.profile, lv = levelInfo();
  const sel = (field, map) => `<select data-field="${field}">${Object.entries(map).map(([k, v]) => `<option value="${k}" ${p[field] === k ? 'selected' : ''}>${esc(v.label || v)}</option>`).join('')}</select>`;
  $('#profile-body').innerHTML = `
    <div class="card">
      <div class="prof-head">
        <div class="avatar">${esc((p.name || 'G')[0].toUpperCase())}</div>
        <div style="flex:1"><h2>${esc(p.name || 'Golfer')}</h2><small>Level ${lv.level} · ${esc(lv.title)}</small>
          <div class="xp-bar"><div style="width:${lv.into / lv.need * 100}%"></div></div>
          <small style="font-size:11px;color:var(--text-2)">${lv.into} / ${lv.need} XP · putting XP counts too</small></div>
      </div>
    </div>
    <div class="stat-grid">
      <div><b>${S.swings.length}</b><span>swings</span></div>
      <div><b>${S.drillLog.filter(l => !l.fit).length + Fitness.count()}</b><span>drills + workouts</span></div>
      <div><b>${streakDays(Fitness.days())}</b><span>day streak</span></div>
    </div>
    <div class="card">
      <div class="card-label">Golf profile</div>
      <div class="set-row"><span>Name</span><input type="text" data-field="name" value="${esc(p.name || '')}" placeholder="Your name"></div>
      <div class="set-row"><span>Handedness</span>${sel('hand', { right: 'Right-handed', left: 'Left-handed' })}</div>
      <div class="set-row"><span>Handicap</span>${sel('skill', SKILLS)}</div>
      <div class="set-row"><span>Usual ball flight</span>${sel('shotShape', SHOT_SHAPES)}</div>
      <div class="set-row"><span>Biggest weakness</span>${sel('weakness', WEAKNESSES)}</div>
    </div>
    ${bodyCard()}
    <div class="card">
      <div class="card-label">AI coach</div>
      <div class="set-row"><span>Status<small>When offline, Pureline uses its on-device coach</small></span><span class="status-dot" id="coach-status">Checking…</span></div>
      <div class="set-row"><span>Coach server</span><input type="text" data-setting="coachUrl" value="${esc(S.settings.coachUrl)}" placeholder="/api/coach"></div>
    </div>
    <div class="card">
      <div class="card-label">Data</div>
      <p style="margin:0 0 12px;font-size:13px;color:var(--text-2);line-height:1.5">Videos never leave your phone. Everything is saved on this device. When the AI coach is connected, it gets your swing measurements, golf profile, body check results and putting stats, never your video or name.</p>
      <button class="ghost-btn full" id="redo-ob">Redo setup questions</button>
      <button class="danger-btn" id="reset-all" style="width:100%">Reset swings, drills and plan</button>
      <p class="fine">Keeps your fitness and putting data. Fitness has its own backup under Train, Fitness, Setup.</p>
    </div>`;

  $$('#profile-body [data-field]').forEach(el => el.addEventListener('change', () => {
    p[el.dataset.field] = el.value.trim();
    ensurePlan(true);
    toast(`${icon('check')} <span>Profile updated · plan refreshed</span>`, 1600);
  }));
  $('#profile-body [data-setting]').addEventListener('change', (e) => {
    S.settings.coachUrl = e.target.value.trim();
    save();
    checkCoach();
  });
  $('#profile-body [data-check]')?.addEventListener('click', () => openBodyCheck(() => RENDER.profile()));
  $('#redo-ob').addEventListener('click', () => { OB.step = 1; OB.draft = { ...p }; go('onboard'); });
  $('#reset-all').addEventListener('click', () => { if (confirm('Erase all swings, drills, your plan and body check? This cannot be undone.')) resetAll(); });
  checkCoach();
};

async function checkCoach() {
  const el = $('#coach-status');
  if (!el) return;
  const ok = await coachStatus();
  el.className = 'status-dot ' + (ok ? 'on' : 'off');
  el.textContent = ok ? 'Claude connected' : 'On-device';
}

/* =====================================================================
   Boot
   ===================================================================== */

Fitness.init({
  name: () => S.profile?.name || '',
  focus: () => ({ faults: pendingFaults ? rankFaults([...pendingFaults, ...focusFaults().filter(f => !pendingFaults.some(x => x.key === f.key))]) : focusFaults(), screen: S.screen, profile: S.profile }),
  faultTitle: (k) => FAULTS[k]?.title || k,
  bodyCheck: () => openBodyCheck(),
  film: () => go('analyze'),
  changed: () => { if (S.profile) { ensurePlan(true); if (RENDER[current] && ['home', 'plan'].includes(current)) RENDER[current](); } },
  saved: (log) => {
    const xp = log.pid === 'warmup' ? 10 : 30;
    S.drillLog.unshift({ id: `fit-${log.pid}`, fit: true, day: dateKey(), date: new Date().toISOString(), sets: log.ex.length, xp });
    ensurePlan(true);
    const day = S.plan.days.find(d => d.date === dateKey());
    const i = day ? day.blocks.findIndex(b => b.kind === 'fit' && (b.planId ? b.planId === log.planId : b.id === log.pid)) : -1;
    if (i >= 0) toggleBlock(day, i, true);
    award(xp, 'Workout saved');
    if (['home', 'plan', 'profile'].includes(current)) RENDER[current]();
    if (current === 'review') renderReviewBody();
  }
});

function boot() {
  if (!S.profile) {
    OB.step = 0; OB.draft = {};
    go('onboard');
  } else {
    go('home');
  }
  if ('serviceWorker' in navigator) autoUpdate();
}

// When a new version is live, the installed app reloads into it the next time
// it is on a quiet screen, never during a workout, a putting round or a review.
function autoUpdate() {
  const sw = navigator.serviceWorker, hadOne = !!sw.controller;
  let waiting = false;
  const quiet = () => ['home', 'drills', 'plan'].includes(current) && !Fitness.busy()
    && $('#putting-root')?.classList.contains('open') !== true && !$('#sheet')?.classList.contains('open');
  const tryReload = () => { if (waiting && quiet()) { waiting = false; location.reload(); } };
  sw.addEventListener('controllerchange', () => { if (hadOne) { waiting = true; tryReload(); } });
  sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      reg.update().catch(() => {});
      tryReload();
    });
  }).catch(() => {});
  setInterval(tryReload, 20000);
}

boot();
