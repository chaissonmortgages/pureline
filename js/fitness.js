// Fitness: 6-week programs, the workout player, calendar, badges and progress
// charts from Swing Fit, plus the "Swing Fix" program that is built from the
// golfer's swing faults and body check (body.js).
//
// It keeps its own styles in two shadow roots so nothing leaks either way:
//   inline  the tabs and lists, mounted inside the Train screen
//   over    player, sheets, questionnaire and toasts, always on top
// Everything is saved on the device under the same sf_ keys Swing Fit used.

import { EX, TEST_ART, PROGRAMS, PROG_ORDER, WEEKS, icon, figureSVG } from './fitness-data.js';
import { NEEDS, bodyNeeds, pickSession, screenLevel, trains, kindOf } from './body.js';

const STYLE=`:host{
  --bg:#07110c;--card:#0e1d16;--card2:#16291f;--line:#22382b;--text:#f2faf5;--muted:#9db3a6;
  --green:#c8ff5c;--green-d:#55762a;--yellow:#ffce54;--red:#ff5c6c;--accent:#c8ff5c;
  --safe-t:env(safe-area-inset-top,0px);--safe-b:env(safe-area-inset-bottom,0px);
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
:host{color:var(--text);font:16px/1.4 "Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
[hidden]{display:none!important}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
input{font:inherit;color:var(--text)}
h1,h2,h3{margin:0;font-weight:700;letter-spacing:-.01em}
.wrap{padding:4px 0 0}
.muted{color:var(--muted)}
.small{font-size:13px}
.row{display:flex;align-items:center;gap:10px}
.sp{flex:1}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;margin:12px 0}
.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:15px 16px;border-radius:14px;background:var(--green);color:#0b1a05;font-weight:700;font-size:17px}
.btn:active{transform:scale(.98)}
.btn.ghost{background:var(--card2);color:var(--text);border:1px solid var(--line)}
.btn.sm{padding:10px 12px;font-size:15px;border-radius:12px;width:auto}
.btn.danger{background:transparent;color:var(--red);border:1px solid #4a2723}
.btn[disabled]{opacity:.4}
.pill{display:inline-block;padding:4px 10px;border-radius:99px;background:var(--card2);border:1px solid var(--line);font-size:13px;color:var(--muted)}
.pill.g{color:var(--green);border-color:var(--green-d)}
.tag{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.hello{font-size:28px}
.list-btn{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:14px;background:var(--card);border:1px solid var(--line);border-radius:16px;margin:10px 0}
.list-btn .ic{width:46px;height:46px;border-radius:13px;display:grid;place-items:center;flex:none}
.list-btn h3{font-size:17px}
.chev{color:var(--muted);font-size:22px}
/* tabbar */
.tabbar{display:flex;gap:4px;margin:0 0 12px}
.tabbar button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0;font-size:11px;color:var(--muted)}
.tabbar button.on{color:var(--green);background:var(--card);border-radius:14px}
.tabbar svg{width:20px;height:20px}
.why{margin-top:10px;font-size:14px;line-height:1.45;padding:9px 12px;border-radius:12px;background:#18260f;border:1px solid #3a5220;color:#dff5b0}
#quiz{position:fixed;inset:0;background:var(--bg);z-index:70;overflow:auto}
.need{display:flex;align-items:center;gap:10px;margin:9px 0;font-size:14px}
.need .nl{width:132px;flex:none;font-weight:600}
.need .bar{flex:1}
.need .st{width:64px;flex:none;text-align:right;font-size:12px;color:var(--muted)}
/* quiz */
.quiz{min-height:100vh;display:flex;flex-direction:column;padding:calc(var(--safe-t) + 18px) 20px calc(var(--safe-b) + 20px);max-width:560px;margin:0 auto}
.bar{height:5px;background:var(--card2);border-radius:9px;overflow:hidden}
.bar i{display:block;height:100%;background:var(--green);border-radius:9px;transition:width .3s}
.qtitle{font-size:26px;margin:28px 0 18px;line-height:1.2}
.opt{display:block;width:100%;text-align:left;padding:16px;margin:10px 0;border-radius:15px;background:var(--card);border:1.5px solid var(--line)}
.opt b{display:block;font-size:17px}
.opt span{color:var(--muted);font-size:14px}
.opt.on{border-color:var(--green);background:#16260f}
.field{width:100%;padding:16px;border-radius:14px;background:var(--card);border:1.5px solid var(--line);font-size:20px;outline:none}
.field:focus{border-color:var(--green)}
/* sheet */
.sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:75;display:flex;align-items:flex-end;justify-content:center;animation:fade .2s}
.sheet{box-sizing:border-box;width:100%;max-width:560px;max-height:92vh;overflow:auto;background:#0f1612;border:1px solid var(--line);border-bottom:0;border-radius:22px 22px 0 0;padding:10px 18px calc(var(--safe-b) + 20px);animation:up .25s ease-out}
.grab{width:40px;height:5px;border-radius:9px;background:var(--line);margin:4px auto 14px}
@keyframes up{from{transform:translateY(40px);opacity:.4}}
@keyframes fade{from{opacity:0}}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{padding:10px 0;width:calc((100% - 48px)/7);text-align:center;border-radius:12px;background:var(--card);border:1.5px solid var(--line);font-weight:600;font-size:14px}
.chip.on{background:var(--green);color:#0b1a05;border-color:var(--green)}
.inp{padding:12px;border-radius:12px;background:var(--card);border:1.5px solid var(--line);width:100%;font-size:17px;outline:none;-webkit-appearance:none;appearance:none;min-height:48px}
label.lbl{display:block;margin:18px 0 8px;font-weight:600}
/* calendar */
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:8px 6px;text-align:center}
.cal .dow{font-size:12px;color:var(--muted);font-weight:600}
.bub{aspect-ratio:1;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:600;background:#000;border:1.5px solid #1c2620;color:#6f8077;width:100%;max-width:46px;margin:0 auto}
.bub.done{background:var(--green);border-color:var(--green);color:#0b1a05}
.bub.missed{background:var(--yellow);border-color:var(--yellow);color:#2a2000}
.bub.planned{border:2px dashed #5b6e62;color:var(--text)}
.bub.today{box-shadow:0 0 0 2px var(--bg),0 0 0 4px #ffffff55}
.bub.out{visibility:hidden}
.legend{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin-top:14px}
.legend i{display:inline-block;width:12px;height:12px;border-radius:50%;vertical-align:-1px;margin-right:5px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;text-align:center}
.stat b{display:block;font-size:24px}
.stat span{font-size:12px;color:var(--muted)}
/* player */
.player{position:fixed;inset:0;background:var(--bg);z-index:65;display:flex;flex-direction:column}
.p-top{padding:calc(var(--safe-t) + 8px) 14px 10px;border-bottom:1px solid var(--line);background:#0c1310}
.clock{font-size:34px;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.p-x{width:40px;height:40px;border-radius:12px;background:var(--card2);font-size:20px;display:grid;place-items:center}
.dots{display:flex;gap:4px;margin-top:10px}
.dots i{flex:1;height:6px;border-radius:9px;background:#e9f1ec;cursor:pointer}
.dots i.d{background-color:var(--green)}
.dots i.c{background-color:var(--yellow)}
.p-nav .btn.navb{flex:0 0 58px;width:58px;font-size:26px;padding:10px 0}
.dots i{height:20px;padding:7px 0;background-clip:content-box}
.rest{margin-top:10px;display:flex;align-items:center;gap:10px;background:#2a2410;border:1px solid #5a4a15;color:var(--yellow);padding:8px 12px;border-radius:12px;font-weight:700}
.rest .tr{flex:1;height:5px;background:#3d3414;border-radius:9px;overflow:hidden}
.rest .tr i{display:block;height:100%;background:var(--yellow)}
.p-body{flex:1;overflow:auto;padding:16px 16px 20px;-webkit-overflow-scrolling:touch}
.p-name{font-size:25px;line-height:1.15}
.diagram{background:radial-gradient(120% 90% at 50% 10%,#17241c,#0e1611);border:1px solid var(--line);border-radius:18px;margin:14px 0;padding:6px;display:flex;justify-content:center}
.diagram svg{width:100%;max-width:300px;max-height:30vh;height:auto;display:block}
.cues{margin:0;padding-left:20px;color:#cfdad3}
.cues li{margin:5px 0}
.sets{margin:16px 0 6px}
.sethead,.setrow{display:grid;grid-template-columns:34px 1fr 1fr 52px;gap:8px;align-items:center}
.sets.nw .sethead,.sets.nw .setrow{grid-template-columns:34px 1fr 52px}
.sethead{font-size:12px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:0 2px 6px}
.setrow{margin:8px 0}
.setrow .n{width:34px;height:34px;border-radius:50%;background:var(--card2);display:grid;place-items:center;font-weight:700;font-size:14px;color:var(--muted)}
.setrow input{width:100%;padding:12px 8px;border-radius:12px;background:var(--card);border:1.5px solid var(--line);text-align:center;font-size:19px;font-weight:700;outline:none}
.setrow input:focus{border-color:var(--green)}
.setrow input::placeholder{color:#55665c;font-weight:600}
.ck{width:52px;height:48px;border-radius:12px;background:var(--card2);border:1.5px solid var(--line);display:grid;place-items:center;font-size:22px;color:var(--muted)}
.setrow.ok .ck{background:var(--green);border-color:var(--green);color:#0b1a05}
.setrow.ok input{border-color:var(--green-d);background:#14210f}
.setrow.ok .n{background:var(--green-d);color:#efffd0}
.tbtn{width:100%;padding:12px 8px;border-radius:12px;background:#16260f;border:1.5px solid var(--green-d);color:var(--green);font-weight:700;font-size:16px}
.tbtn.run{background:var(--yellow);color:#2a2000;border-color:var(--yellow)}
.addset{color:var(--green);font-weight:600;padding:8px 0;font-size:15px}
.yt{display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--text);text-decoration:none;font-weight:600;margin-top:16px}
.p-nav{display:flex;gap:10px;padding:10px 14px calc(var(--safe-b) + 10px);border-top:1px solid var(--line);background:#0c1310}
.p-nav .btn{flex:1}
/* diagram figure */
.fig .limb{stroke:#e9f1ec;stroke-width:4.2;stroke-linecap:round}
.fig .limb.bk{stroke:#7f948a}
.fig .torso{stroke:#e9f1ec;stroke-width:5.5;stroke-linecap:round}
.fig .head{fill:#e9f1ec}
.fig .ground{stroke:#2c3b32;stroke-width:1.5}
.fig .band{stroke:#ff8a3d;stroke-width:2;stroke-dasharray:3 2.5;fill:none}
.fig .cable{stroke:#9fb3a8;stroke-width:1.6}
.fig .pulley{fill:#34463b}
.fig .wt{stroke:#c8ff5c;stroke-width:6;stroke-linecap:round}
.fig .ball{fill:#c8ff5c}
.fig .plate{fill:none;stroke:#c8ff5c;stroke-width:3.5}
.fig .club{stroke:#c8d1cc;stroke-width:1.8;stroke-linecap:round}
.fig .furn{fill:#23322a;stroke:#3a4c41;stroke-width:1}
.fig .bar2{stroke:#c8ff5c;stroke-width:3;stroke-linecap:round}
.toast{position:fixed;left:50%;bottom:calc(var(--safe-b) + 92px);transform:translateX(-50%);background:#eef3ef;color:#0a0f0c;padding:10px 16px;border-radius:12px;font-weight:600;z-index:90;font-size:15px;animation:fade .2s;max-width:90vw;text-align:center}
.sumgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}
.hist-ex{padding:8px 0;border-top:1px solid var(--line)}
.hist-ex:first-child{border-top:0}
.sug{margin-top:8px;font-size:14px;padding:8px 12px;border-radius:12px;background:var(--card2);color:var(--muted)}
.sug.up{background:#16260f;color:var(--green);font-weight:600}
.setrow.pr .n{background:var(--yellow);color:#2a2000}
.bub{position:relative}
.bub.rd::after{content:'';position:absolute;top:-2px;right:-2px;width:11px;height:11px;border-radius:50%;background:#fff;border:2px solid var(--card)}
.bgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 6px;margin:12px 0 22px}
.bd{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:0}
.medal{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:var(--c);box-shadow:0 0 0 3px rgba(255,255,255,.10),inset 0 -5px 0 rgba(0,0,0,.18)}
.medal svg{width:28px;height:28px;stroke:#0a0f0c;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.bd.lock .medal{background:var(--card2);box-shadow:inset 0 0 0 1.5px var(--line)}
.bd.lock .medal svg{stroke:#4d5d53}
.bn{font-size:11.5px;line-height:1.2}
.bd.lock .bn{color:var(--muted)}
.medal.big{width:100px;height:100px;margin:6px auto 12px}
.medal.big svg{width:48px;height:48px}
.pbar{height:7px;border-radius:9px;background:var(--card2);overflow:hidden;margin-top:8px}
.pbar i{display:block;height:100%;background:var(--green)}
.chart{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:8px;margin:12px 0}
.chart svg{display:block;width:100%;height:auto}
input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
input[type=number]{-moz-appearance:textfield}
.exc{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 14px 8px;margin:0 0 12px}
.exc.alldone{border-color:var(--green-d)}
.exn{font-size:19px;line-height:1.2}
.exc .sets{margin:10px 0 0}
.exc .sug{margin-top:8px}
.howbtn{font-size:13px;font-weight:600;color:var(--muted);padding:6px 10px;border:1px solid var(--line);border-radius:99px;flex:none}
.allbtn{font-size:14px;font-weight:700;color:var(--green);padding:8px 12px;border:1px solid var(--green-d);border-radius:12px}
.allbtn[disabled]{color:var(--muted);border-color:var(--line)}
.guide-h{display:flex;align-items:center;gap:10px;margin:26px 0 12px;color:var(--muted);font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.guide-h::before,.guide-h::after{content:'';flex:1;height:1px;background:var(--line)}
.guide{padding:6px 0 18px;border-bottom:1px solid var(--line);margin-bottom:14px}
.guide .diagram svg{max-height:24vh}
.guide .yt{margin-top:10px}
.pvrow{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.pvrow:first-child{border-top:0}
.pvn{width:26px;height:26px;border-radius:50%;background:var(--card2);display:grid;place-items:center;font-size:13px;font-weight:700;color:var(--muted);flex:none}
.icb{width:38px;height:38px;border-radius:11px;background:var(--card2);border:1px solid var(--line);display:grid;place-items:center;font-size:16px;color:var(--muted);flex:none}
.icb.rm{color:var(--red)}
.srch{display:flex;align-items:center;gap:8px;margin-top:14px;padding:0 12px;border-radius:14px;background:var(--card);border:1.5px solid var(--line);color:var(--muted)}
.srch:focus-within{border-color:var(--green)}
.srch input{flex:1;border:0;background:none;outline:none;padding:13px 0;font-size:17px;-webkit-appearance:none;appearance:none}
.res{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:11px 4px;border-bottom:1px solid var(--line)}
.res .plus{width:34px;height:34px;border-radius:50%;background:var(--green);color:#0b1a05;display:grid;place-items:center;font-size:20px;font-weight:700;flex:none}
.res[disabled] .plus{background:none;color:var(--muted);font-size:13px;width:auto}`;

// Filled in by the app: what the swings and body check say, and what to do
// when something changes here.
const hooks={name:()=>'',focus:()=>({faults:[],screen:null,profile:null}),faultTitle:k=>k,saved(){},changed(){},bodyCheck(){},film(){}};

const inlineHost=document.createElement('div'),overHost=document.createElement('div');
const inline=inlineHost.attachShadow({mode:'open'}),over=overHost.attachShadow({mode:'open'});
inline.innerHTML='<style>'+STYLE+'</style><div id="app"></div>';
over.innerHTML='<style>'+STYLE+'</style><div id="quiz" hidden></div><div id="layer"></div>';
document.body.appendChild(overHost);
const app=inline.getElementById('app'),quizEl=over.getElementById('quiz');
const $q=s=>over.querySelector(s)||inline.querySelector(s),$id=i=>over.getElementById(i)||inline.getElementById(i);

const store={
  get(k,d){try{const v=localStorage.getItem('sf_'+k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem('sf_'+k,JSON.stringify(v))}catch(e){}}
};
const S={profile:store.get('profile',null),plans:store.get('plans',[]),logs:store.get('logs',[]),active:store.get('active',null),rounds:store.get('rounds',[]),badges:store.get('badges',{}),archive:store.get('archive',[]),custom:store.get('custom',{})};
function save(){store.set('profile',S.profile);store.set('plans',S.plans);store.set('logs',S.logs);store.set('active',S.active);store.set('rounds',S.rounds);store.set('badges',S.badges);store.set('archive',S.archive);store.set('custom',S.custom)}

/* ---------- helpers ---------- */
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const ICSDAY=['SU','MO','TU','WE','TH','FR','SA'];
const pad=n=>String(n).padStart(2,'0');
const dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const pkey=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
const todayKey=()=>dkey(new Date());
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const fmtDate=k=>pkey(k).toLocaleDateString('en-CA',{weekday:'short',month:'short',day:'numeric'});
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(h?h+':'+pad(m):m)+':'+pad(x)};
function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;over.appendChild(t);setTimeout(()=>t.remove(),2200)}

function availFor(env,equip){return env==='gym'?['bw','band','db','cable','mb','bar','box','bench']:['bw'].concat(equip||[])}
function capFor(pid){
  if(pid==='warmup')return 99;
  const pr=S.profile||{};
  const base=pr.count||{20:4,30:5,45:6,60:7}[pr.len]||5;
  return pid==='mobility'?Math.min(8,base+2):base;
}
function target(ex,pid,week){
  const lvl=(S.profile&&S.profile.level)||'intermediate';
  let sets=ex.sets,reps=ex.reps,secs=ex.secs,rest=ex.rest;
  if(pid==='warmup')return{sets:1,reps,secs,rest:0};
  // Stretches keep their own dose; fast moves never chase reps.
  if(pid==='swing')pid={mob:'mobility',pow:'power'}[kindOf(ex.id)]||'strength';
  if(pid==='mobility')return{sets:week===6?Math.max(1,sets-1):sets,reps,secs,rest};
  if(pid!=='mobility'){
    if(lvl==='beginner')sets=Math.max(2,sets-1);
    if(lvl==='advanced')sets=sets+1;
  }
  if(week>=3&&week<=4){if(secs)secs+=5;else if(pid!=='power')reps+=2}
  if(week===5){sets+=1;if(secs)secs+=10;else if(pid!=='power')reps+=2}
  if(week===6){sets=Math.max(1,sets-1)}
  return{sets,reps,secs,rest};
}
const ckey=(pid,tpl)=>pid+':'+(tpl%PROGRAMS[pid].tpl.length);
function pickExercises(pid,tplIdx,env,equip,plan,week){
  const prog=PROGRAMS[pid];
  const c=S.custom[ckey(pid,tplIdx)];if(c)return c.filter(id=>EX[id]);
  if(pid==='swing')return pickSwing(tplIdx,env,equip,plan,week).map(x=>x.id);
  const avail=availFor(env,equip);
  const lim=(S.profile&&S.profile.limits)||[];
  const used=new Set(),out=[];
  const tpl=prog.tpl[tplIdx%prog.tpl.length];
  for(const slot of tpl){
    const id=slot.find(i=>{const e=EX[i];return e&&!used.has(i)&&e.req.every(r=>avail.includes(r))&&!e.avoid.some(a=>lim.includes(a))});
    if(id){used.add(id);out.push(id)}
    if(out.length>=capFor(pid))break;
  }
  return out;
}

/* ---------- plans ---------- */
function makePlan(pid,env,equip,days,time,start){
  const sessions=[];const s=pkey(start);let n=0;
  for(let i=0;i<WEEKS*7;i++){
    const d=addDays(s,i);
    if(days.includes(d.getDay())){sessions.push({date:dkey(d),week:Math.floor(i/7)+1,tpl:n%PROGRAMS[pid].tpl.length,done:null});n++}
  }
  return{id:uid(),pid,env,equip,days,time,start,sessions,created:Date.now()};
}
const nextSession=p=>p.sessions.findIndex(x=>!x.done);
const planOf=pid=>S.plans.find(p=>p.pid===pid);
function planWeek(p){const i=nextSession(p);return i<0?WEEKS:p.sessions[i].week}

/* ---------- day status ---------- */
function dayStatus(k){
  if(S.logs.some(l=>l.date===k))return'done';
  const t=todayKey();let sched=false,missed=false;
  for(const p of S.plans)for(const s of p.sessions){
    if(s.date!==k)continue;sched=true;
    if(k<t&&(!s.done||s.done>k))missed=true;
  }
  if(missed)return'missed';
  if(sched&&k>=t)return'planned';
  return'';
}

/* ---------- calendar export ---------- */
function icsStamp(k,time,addMin){
  const d=pkey(k);const[h,m]=time.split(':').map(Number);d.setHours(h,m+(addMin||0),0,0);
  return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00';
}
function estMin(pid){const n=Math.min(capFor(pid),PROGRAMS[pid].tpl[0].length);return pid==='mobility'?Math.max(15,n*3):Math.max(25,n*7)}
function upcoming(p){const t=todayKey();return p.sessions.filter(s=>!s.done&&s.date>=t)}
function sessionTitle(p,s){const pr=PROGRAMS[p.pid];return`Golf ${pr.short}: Week ${s.week}, Workout ${'ABC'[s.tpl]}`}
function buildICS(p){
  const len=estMin(p.pid);
  const now=new Date();const stamp=now.getUTCFullYear()+pad(now.getUTCMonth()+1)+pad(now.getUTCDate())+'T'+pad(now.getUTCHours())+pad(now.getUTCMinutes())+'00Z';
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pureline//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Golf workouts'];
  upcoming(p).forEach((s,i)=>{
    L.push('BEGIN:VEVENT','UID:'+p.id+'-'+s.date+'@swingfit','DTSTAMP:'+stamp,'DTSTART:'+icsStamp(s.date,p.time),'DTEND:'+icsStamp(s.date,p.time,len),'SUMMARY:'+sessionTitle(p,s),'DESCRIPTION:Open Pureline, Train, Fitness and tap Start workout.','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Golf workout','TRIGGER:-PT15M','END:VALARM','END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
function addApple(p){
  if(!upcoming(p).length){toast('No upcoming workouts to add');return}
  const blob=new Blob([buildICS(p)],{type:'text/calendar'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(!ios)a.download='golf-'+p.pid+'-plan.ics';
  a.target='_blank';a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function addGoogle(p){
  const up=upcoming(p);if(!up.length){toast('No upcoming workouts to add');return}
  const len=estMin(p.pid);const f=up[0];
  const rr='RRULE:FREQ=WEEKLY;BYDAY='+p.days.slice().sort().map(d=>ICSDAY[d]).join(',')+';COUNT='+up.length;
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Vancouver';
  const u='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('Golf '+PROGRAMS[p.pid].short+' workout')+'&dates='+icsStamp(f.date,p.time)+'/'+icsStamp(f.date,p.time,len)+'&ctz='+encodeURIComponent(tz)+'&recur='+encodeURIComponent(rr)+'&details='+encodeURIComponent('Open Pureline, Train, Fitness and tap Start workout.');
  window.open(u,'_blank');
}

/* ---------- questionnaire ---------- */
const QS=[
  {k:'level',q:'How much strength training have you done?',t:'single',o:[['beginner','New to it','Little or no gym time'],['intermediate','Some','On and off, I know the basics'],['advanced','A lot','Training 2+ times a week now']]},
  {k:'days',q:'How many days a week can you train?',t:'single',o:[[2,'2 days'],[3,'3 days'],[4,'4 days'],[5,'5 days']]},
  {k:'env',q:'Where will you mostly work out?',t:'single',o:[['gym','Gym','Barbells, dumbbells, cables, med balls'],['home','Home','Pick your equipment next']]},
  {k:'equip',q:'What do you have at home?',t:'multi',when:a=>a.env==='home',o:[['db','Dumbbells or kettlebells','Unlocks goblet squats, deadlifts, rows'],['band','Resistance bands'],['none','Just bodyweight']]},
  {k:'count',q:'How many exercises per workout?',t:'single',o:[[4,'4 exercises','About 30 min'],[5,'5 exercises','About 40 min'],[6,'6 exercises','About 45 min'],[7,'7 exercises','About 55 min'],[8,'8 exercises','About an hour']]},
  {k:'limits',q:'Anything that bugs you? I will swap out exercises that load it.',t:'multi',o:[['back','Lower back'],['knee','Knees'],['shoulder','Shoulders'],['wrist','Wrists or elbows'],['none','Nothing, all good']]},
  {k:'goal',q:'What do you want most?',t:'single',o:[['swing','Fix my swing','Trains what your swing videos show'],['power','More distance','Clubhead speed'],['core','More consistency','A stable, repeatable swing'],['mobility','Less stiffness','A fuller, easier turn'],['strength','Last all 18','Strength and stamina']]},
  {k:'rounds',q:'How often do you play?',t:'single',o:[['1','A few times a season'],['2','A couple times a month'],['3','About once a week'],['4','2+ times a week']]},
  {k:'time',q:'What time do you usually want to work out?',t:'time',sub:'Used for your calendar reminders. You can change it per plan.'}
];
let Q={i:0,a:{}};
function startQuiz(){quizEl.hidden=false;Q={i:0,a:S.profile?JSON.parse(JSON.stringify(S.profile)):{time:'07:00',limits:[]}};if(!Q.a.time)Q.a.time='07:00';if(!Q.a.limits)Q.a.limits=[];renderQuiz()}
function renderQuiz(){
  const q=QS[Q.i],v=Q.a[q.k];
  let body='';
  if(q.t==='text'||q.t==='number')body=`<input class="field" id="qf" ${q.t==='number'?'type="number" inputmode="decimal"':'type="text" autocomplete="given-name"'} placeholder="${q.ph||''}" value="${esc(v==null?'':v)}">`;
  if(q.t==='time')body=`<input class="field" id="qf" type="time" value="${esc(v||'07:00')}">`;
  if(q.t==='single'||q.t==='multi')body=q.o.map(o=>{
    const on=q.t==='multi'?((v||[]).includes(o[0])||(o[0]==='none'&&v&&v.length===0&&Q.a['_t'+q.k])):v===o[0];
    return`<button class="opt ${on?'on':''}" data-act="qopt" data-v="${o[0]}"><b>${o[1]}</b>${o[2]?`<span>${o[2]}</span>`:''}</button>`}).join('');
  const canNext=q.t==='single'?v!=null:q.t==='multi'?Q.a['_t'+q.k]:(q.opt||String(v||'').trim()!=='');
  quizEl.innerHTML=`<div class="quiz">
    <div class="row"><button class="p-x" data-act="qback" >${Q.i?'&#8249;':'&#10005;'}</button><div class="sp bar"><i style="width:${(Q.i+1)/QS.length*100}%"></i></div><span class="small muted">${Q.i+1}/${QS.length}</span></div>
    ${Q.i===0?'<div class="tag" style="margin-top:28px;color:var(--green)">Fitness setup</div><div class="muted" style="margin-top:6px">A minute of questions so your workouts fit you.</div>':''}
    <h2 class="qtitle">${q.q}</h2>${q.sub?`<p class="muted" style="margin-top:-8px">${q.sub}</p>`:''}
    <div>${body}</div><div class="sp"></div>
    <button class="btn" data-act="qnext" ${canNext?'':'disabled'} style="margin-top:20px">${Q.i===QS.length-1?'Finish':(q.opt&&!v?'Skip':'Next')}</button>
  </div>`;
  const f=$id('qf');
  if(f){f.addEventListener('input',()=>{Q.a[q.k]=q.t==='number'?(f.value===''?'':Number(f.value)):f.value;const b=quizEl.querySelector('[data-act=qnext]');const ok=q.opt||String(f.value).trim()!=='';b.disabled=!ok;if(q.opt)b.textContent=f.value?'Next':'Skip'});if(q.t!=='time')setTimeout(()=>f.focus(),50)}
}
function quizAct(act,el){
  const q=QS[Q.i];
  if(act==='qopt'){
    let v=el.dataset.v;const o=q.o.find(x=>String(x[0])===v);v=o[0];
    if(q.t==='single'){Q.a[q.k]=v;renderQuiz();setTimeout(()=>quizAct('qnext'),180);return}
    let arr=Q.a[q.k]||[];Q.a['_t'+q.k]=true;
    if(v==='none')arr=[];else arr=arr.includes(v)?arr.filter(x=>x!==v):arr.concat(v);
    Q.a[q.k]=arr;renderQuiz();return;
  }
  if(act==='qback'){if(!Q.i){closeQuiz();return}do{Q.i--}while(Q.i>0&&QS[Q.i].when&&!QS[Q.i].when(Q.a));Q.i=Math.max(0,Q.i);renderQuiz();return}
  if(act==='qnext'){
    if(q.t==='time'&&!Q.a.time)Q.a.time='07:00';
    let j=Q.i+1;while(j<QS.length&&QS[j].when&&!QS[j].when(Q.a))j++;
    if(j<QS.length){Q.i=j;if(QS[j].t==='multi'&&Q.a[QS[j].k])Q.a['_t'+QS[j].k]=true;renderQuiz();return}
    const p=Object.assign({},Q.a);Object.keys(p).forEach(k=>{if(k[0]==='_')delete p[k]});if(p.env!=='home')p.equip=[];delete p.len;
    const fresh=!S.profile,then=afterQuiz;S.profile=p;save();closeQuiz();tab='today';render();hooks.changed();
    if(then)then();else if(fresh)setTimeout(()=>openProgram(p.goal),250);
  }
}

/* ---------- main tabs ---------- */
let tab='today';let calM=new Date();calM.setDate(1);
const layer=over.getElementById('layer');
const TABICON={
  today:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  programs:'<rect x="3" y="4" width="18" height="4" rx="1.5"/><rect x="3" y="10" width="18" height="4" rx="1.5"/><rect x="3" y="16" width="18" height="4" rx="1.5"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  prog:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>'
};
function tabbar(){return'<nav class="tabbar">'+[['today','Today'],['programs','Programs'],['cal','Calendar'],['prog','Progress'],['me','Setup']].map(([k,l])=>`<button data-act="tab" data-v="${k}" class="${tab===k?'on':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TABICON[k]}</svg>${l}</button>`).join('')+'</nav>'}

function render(){
  if(!S.profile){app.innerHTML=`<div class="wrap">${viewIntro()}</div>`;if(S.active&&!$q('.player'))renderPlayer();return}
  let h='';
  if(tab==='today')h=viewToday();
  if(tab==='programs')h=viewPrograms();
  if(tab==='cal')h=viewCal();
  if(tab==='me')h=viewMe();
  if(tab==='prog')h=viewProg();
  app.innerHTML=`${tabbar()}<div class="wrap">${h}</div>`;
  if(S.active&&!$q('.player'))renderPlayer();
}

function planCard(p){
  const pr=PROGRAMS[p.pid];const i=nextSession(p);const t=todayKey();
  const done=p.sessions.filter(s=>s.done).length,total=p.sessions.length;
  const skipped=p.sessions.filter(s=>s.date<t&&(!s.done||s.done>s.date)).length;
  if(i<0)return`<div class="card"><div class="row"><div class="ic">${icon(p.pid)}</div><div class="sp"><div class="tag">${pr.name}</div><h3 style="margin-top:4px">Plan complete</h3></div></div><p class="muted small">${done} of ${total} workouts done. Nice work. Start it again or try another program.</p><button class="btn ghost" data-act="openprog" data-v="${p.pid}">Restart or change</button></div>`;
  const s=p.sessions[i];
  const isToday=p.sessions.some(x=>x.date===t&&!x.done);
  const when=isToday?'Today':(s.date<t?'Overdue from '+fmtDate(s.date):fmtDate(s.date));
  const exs=pickExercises(p.pid,s.tpl,p.env,p.equip,p,s.week).map(id=>EX[id].name);
  return`<div class="card">
    <div class="row"><div>${icon(p.pid)}</div><div class="sp"><div class="tag">${pr.name} · Week ${s.week} of ${WEEKS}</div><h3 style="margin-top:4px;font-size:21px">Workout ${'ABC'[s.tpl]} <span class="muted" style="font-weight:500;font-size:16px">· ${when}</span></h3></div></div>
    <p class="muted small" style="margin:10px 0 14px">${exs.slice(0,4).join(', ')}${exs.length>4?' +'+(exs.length-4)+' more':''}</p>
    <div class="row"><button class="btn ghost" style="flex:1" data-act="view" data-v="${p.id}">View / edit</button><button class="btn" style="flex:1.4" data-act="start" data-v="${p.id}">&#9654;&nbsp; Start</button></div>
    <div class="row small muted" style="margin-top:12px"><span>${done}/${total} done</span>${skipped?`<span style="color:var(--yellow)">${skipped} skipped</span>`:''}<span class="sp"></span><span>${p.env==='gym'?'Gym':(p.equip.length?'Home: '+p.equip.map(e=>e==='db'?'weights':'bands').join(' + '):'Home: bodyweight')}</span></div>
  </div>`;
}
function viewToday(){
    let h='';
  const t=todayKey();const doneToday=S.logs.filter(l=>l.date===t);
  if(S.rounds.includes(t)&&!doneToday.some(l=>l.pid==='warmup'))h+=`<div class="card" style="border-color:#5a4a15;background:#1d1a0c"><div class="tag" style="color:var(--yellow)">Round day</div><h3 style="margin:6px 0 4px">Warm up before you tee off</h3><p class="muted small" style="margin:0 0 12px">10 minutes, bodyweight and a club. Do it at the course.</p><button class="btn" style="background:var(--yellow)" data-act="startwarm">&#9654;&nbsp; Start warmup</button></div>`;
  else if(S.rounds.includes(dkey(addDays(new Date(),1))))h+=`<div class="card"><div class="tag">Round tomorrow</div><p class="muted small" style="margin:6px 0 0">Heavy leg days are kept off today and tomorrow so your legs are fresh.</p></div>`;
  if(doneToday.length)h+=`<div class="card" style="border-color:var(--green-d);background:#0f2016"><div class="row"><span style="font-size:22px">&#10003;</span><div><b>Logged today</b><div class="small muted">${doneToday.map(l=>esc(l.title)+' · '+mmss(l.dur)).join('<br>')}</div></div></div></div>`;
  h+=swingCard();
  if(S.plans.length)h+=S.plans.filter(p=>p.pid!=='swing').map(planCard).join('');
  else if((S.profile.goal||'swing')!=='swing'){
    const g=S.profile.goal;
    h+=`<div class="card"><div class="tag">Recommended for you</div><div class="row" style="margin:10px 0"><div>${icon(g)}</div><h3 style="font-size:21px">${PROGRAMS[g].name}</h3></div><p class="muted small" style="margin-top:0">${PROGRAMS[g].blurb}</p><button class="btn" data-act="openprog" data-v="${g}">Set it up</button><button class="btn ghost" style="margin-top:8px" data-act="tab" data-v="programs">See all programs</button></div>`;
  }
  h+=`<button class="list-btn" data-act="viewwarm"><div class="ic" style="background:#2a2410">${icon('warmup')}</div><div class="sp"><h3>Pre-round warmup</h3><div class="small muted">10 min, bodyweight + a club</div></div><span class="chev">&#8250;</span></button>`;
  const recent=S.logs.slice(-3).reverse();
  if(recent.length)h+=`<div class="tag" style="margin-top:22px">Recent</div>`+recent.map(l=>`<button class="list-btn" data-act="day" data-v="${l.date}" style="padding:12px"><div class="sp"><b>${esc(l.title)}</b><div class="small muted">${fmtDate(l.date)} · ${mmss(l.dur)} · ${(n=>n+(n===1?' set':' sets'))(l.ex.reduce((a,e)=>a+e.sets.length,0))}</div></div><span class="chev">&#8250;</span></button>`).join('');
  return h;
}
function viewPrograms(){
  return`<p class="muted" style="margin:4px 2px 0">6-week golf plans. Pick one or run a couple at once.</p>`+PROG_ORDER.map(pid=>{
    const pr=PROGRAMS[pid],p=planOf(pid);
    const sub=pr.single?'One session, anytime':(p?`<span style="color:var(--green)">Active · week ${planWeek(p)} of ${WEEKS}</span>`:WEEKS+' weeks'+(S.profile.goal===pid?' · <span style="color:var(--green)">Recommended</span>':''));
    return`<button class="list-btn" data-act="openprog" data-v="${pid}"><div class="ic" style="background:${pr.color}1f">${icon(pid)}</div><div class="sp"><h3>${pr.name}</h3><div class="small muted">${sub}</div><div class="small muted" style="margin-top:3px">${pr.blurb}</div></div><span class="chev">&#8250;</span></button>`}).join('');
}
function viewCal(){
  const y=calM.getFullYear(),m=calM.getMonth();
  const first=new Date(y,m,1),dim=new Date(y,m+1,0).getDate(),t=todayKey();
  let cells=DOW.map(d=>`<div class="dow">${d[0]}</div>`).join('');
  for(let i=0;i<first.getDay();i++)cells+='<div class="bub out"></div>';
  let mDone=0,mMiss=0;
  for(let d=1;d<=dim;d++){
    const k=dkey(new Date(y,m,d));const st=dayStatus(k);
    if(st==='done')mDone++;if(st==='missed')mMiss++;
    cells+=`<button class="bub ${st} ${k===t?'today':''} ${S.rounds.includes(k)?'rd':''}" data-act="day" data-v="${k}">${d}</button>`;
  }
  // streak in weeks with at least one workout
  let streak=0;const wk=d=>{const x=new Date(d);x.setDate(x.getDate()-x.getDay());return dkey(x)};
  const weeks=new Set(S.logs.map(l=>wk(pkey(l.date))));
  let cur=new Date();if(!weeks.has(wk(cur)))cur=addDays(cur,-7);
  while(weeks.has(wk(cur))){streak++;cur=addDays(cur,-7)}
  return`
  <div class="card">
    <div class="row" style="margin-bottom:14px"><button class="p-x" data-act="calm" data-v="-1">&#8249;</button><h3 class="sp" style="text-align:center">${first.toLocaleDateString('en-CA',{month:'long',year:'numeric'})}</h3><button class="p-x" data-act="calm" data-v="1">&#8250;</button></div>
    <div class="cal">${cells}</div>
    <div class="legend"><span><i style="background:var(--green)"></i>Done</span><span><i style="background:var(--yellow)"></i>Skipped</span><span><i style="border:2px dashed #5b6e62"></i>Scheduled</span><span><i style="background:#000;border:1px solid #2a3a30"></i>Rest</span><span><i style="background:#fff;width:9px;height:9px"></i>Golf round</span></div>
  </div>
  <div class="stats"><div class="stat"><b>${mDone}</b><span>this month</span></div><div class="stat"><b style="color:${mMiss?'var(--yellow)':'inherit'}">${mMiss}</b><span>skipped</span></div><div class="stat"><b>${streak}</b><span>week streak</span></div></div>
  <div class="stat" style="margin-top:10px"><b>${S.logs.length}</b><span>total workouts logged</span></div>`;
}
function viewMe(){
  const p=S.profile;const lv={beginner:'New to it',intermediate:'Some',advanced:'A lot'}[p.level]||'';
  const lim=(p.limits||[]).length?p.limits.map(l=>({back:'Lower back',knee:'Knees',shoulder:'Shoulders',wrist:'Wrists/elbows'}[l])).join(', '):'None';
  const r=(k,v)=>`<div class="row" style="padding:10px 0;border-top:1px solid var(--line)"><span class="muted">${k}</span><span class="sp"></span><b>${esc(v)}</b></div>`;
  return`<div class="card" style="padding-top:6px">
  ${r('Experience',lv)}${r('Days a week',p.days)}${r('Where',p.env==='home'?'Home'+((p.equip||[]).length?' ('+p.equip.map(e=>e==='db'?'weights':'bands').join(', ')+')':' (bodyweight)'):(p.env==='gym'?'Gym':'Not set'))}${r('Exercises per workout',p.count||{20:4,30:5,45:6,60:7}[p.len]||5)}${r('Watch-outs',lim)}${r('Main goal',PROGRAMS[p.goal]?PROGRAMS[p.goal].name:'')}${r('Usual time',fmtTime(p.time))}
  </div>
  <button class="btn ghost" data-act="requiz">Retake questionnaire</button>
  <div class="card"><b>Coming from the Swing Fit app?</b><p class="muted small" style="margin:6px 0 0">Open Swing Fit, go to Profile and tap <b>Back up data</b>. Then tap <b>Restore</b> here and pick that file. Your plans, workouts, bests and badges all come across.</p></div>
  <div class="row"><button class="btn ghost" data-act="backup">Back up data</button><button class="btn ghost" data-act="restore">Restore</button></div>
  <button class="btn danger" style="margin-top:22px" data-act="reset">Erase fitness data</button>
  <p class="small muted" style="text-align:center;margin-top:20px">Not medical advice. Stop if something hurts.</p>`;
}
function fmtTime(t){if(!t)return'';const[h,m]=t.split(':').map(Number);return((h%12)||12)+':'+pad(m)+(h<12?' am':' pm')}

/* ---------- sheets ---------- */
function sheet(html){layer.innerHTML=`<div class="sheet-bg" data-act="closebg"><div class="sheet"><div class="grab"></div>${html}</div></div>`}
function closeSheet(){layer.innerHTML=''}
let SU=null;
function openProgram(pid){
  const pr=PROGRAMS[pid],p=planOf(pid);
  const preview=pickExercises(pid,0,S.profile.env||'gym',S.profile.equip||[]).map(id=>EX[id].name);
  let h=`<div class="row"><div>${icon(pid)}</div><h2 class="sp">${pr.name}</h2></div><p class="muted">${pr.blurb}</p>`;
  if(pr.single){
    h+=`<div class="card"><div class="tag">The routine</div><ol class="cues" style="margin-top:8px">${pickExercises(pid,0,'home',[]).map(id=>'<li>'+EX[id].name+'</li>').join('')}</ol></div><div class="row"><button class="btn ghost" style="flex:1" data-act="viewwarm">Edit</button><button class="btn" style="flex:1.4" data-act="startwarm">&#9654;&nbsp; Start warmup</button></div>`;
  }else if(p){
    const t=todayKey();const left=upcoming(p).length;
    h+=`<div class="card"><div class="row"><span class="pill g">Active</span><span class="pill">Week ${planWeek(p)} of ${WEEKS}</span><span class="pill">${p.days.slice().sort().map(d=>DOW[d]).join(' ')}</span></div><p class="muted small" style="margin-bottom:0">${left} workouts left. Reminders at ${fmtTime(p.time)}.</p></div>
    <div class="tag" style="margin:16px 0 8px">Add to calendar</div>
    <div class="row"><button class="btn ghost" data-act="google" data-v="${p.id}">Google Calendar</button><button class="btn ghost" data-act="apple" data-v="${p.id}">Other (.ics)</button></div>
    <div class="tag" style="margin:18px 0 0">Workouts</div>
    ${pr.tpl.map((_,ti)=>`<button class="list-btn" data-act="viewtpl" data-v="${p.id}" data-t="${ti}" style="padding:12px 14px"><div class="sp"><b>Workout ${'ABC'[ti]}</b>${S.custom[ckey(pid,ti)]?' <span class="pill" style="margin-left:6px">Edited</span>':''}<div class="small muted">${pickExercises(pid,ti,p.env,p.equip,p,planWeek(p)).map(id=>EX[id].name).join(', ')}</div></div><span class="chev">&#8250;</span></button>`).join('')}
    <button class="btn" style="margin-top:12px" data-act="start" data-v="${p.id}">&#9654;&nbsp; Start next workout</button>
    <button class="btn danger" style="margin-top:22px" data-act="endplan" data-v="${p.id}">End this plan</button>`;
  }else{
    h+=`<div class="card"><div class="row"><span class="pill">${WEEKS} weeks</span><span class="pill">${S.profile.days||3} days/wk</span><span class="pill">${Math.min(capFor(pid),pr.tpl[0].length)} exercises</span></div><p class="small muted" style="margin-bottom:6px">Weights go first. Reps build in weeks 3 to 5, week 6 is a lighter week to recover.</p><div class="tag" style="margin-top:12px">Sample day</div><ol class="cues" style="margin-top:6px">${preview.map(n=>'<li>'+n+'</li>').join('')}</ol><p class="small muted" style="margin:6px 0 0">${pid==='swing'?'Exercises are picked again from your latest swings every two weeks.':'Exercises change to match your equipment.'}</p></div>
    <button class="btn" data-act="setup" data-v="${pid}">Set up this program</button>`;
  }
  sheet(h);
}
function defaultDays(n){return{2:[2,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5]}[n]||[1,3,5]}
function setupStart(pid){const pe=S.profile.env;SU={pid,step:pe?'sched':'env',env:pe||null,equip:pe==='home'?(S.profile.equip||[]).slice():[],bwOnly:pe==='home'&&!(S.profile.equip||[]).length,days:defaultDays(S.profile.days),time:S.profile.time||'07:00',start:todayKey()};renderSetup()}
function renderSetup(){
  const pr=PROGRAMS[SU.pid];let h=`<div class="tag">${pr.name}</div>`;
  if(SU.step==='env'){
    h+=`<h2 style="margin:8px 0 16px">Where are you working out?</h2>
    <button class="opt" data-act="env" data-v="gym"><b>Gym</b><span>Cables, med balls, bars, benches</span></button>
    <button class="opt" data-act="env" data-v="home"><b>Home</b><span>Pick what you have next</span></button>`;
  }
  if(SU.step==='equip'){
    const o=(k,l,s)=>`<button class="opt ${SU.equip.includes(k)?'on':''}" data-act="eq" data-v="${k}"><b>${l}</b><span>${s}</span></button>`;
    h+=`<h2 style="margin:8px 0 6px">What do you have at home?</h2><p class="muted" style="margin-top:0">Tap all that apply.</p>
    ${o('band','Resistance bands','Loop or handle bands, anchor in a door')}${o('db','Weights','Dumbbells or kettlebells')}
    <button class="opt ${SU.equip.length===0&&SU.bwOnly?'on':''}" data-act="eq" data-v="bw"><b>Just bodyweight</b><span>No equipment, a golf club helps</span></button>
    <button class="btn" style="margin-top:14px" data-act="eqnext" ${SU.equip.length||SU.bwOnly?'':'disabled'}>Next</button>
    <button class="btn ghost" style="margin-top:8px" data-act="sustep" data-v="env">Back</button>`;
  }
  if(SU.step==='sched'){
    const p=makePlan(SU.pid,SU.env,SU.equip,SU.days,SU.time,SU.start);
    const n=p.sessions.length;
    h+=`<h2 style="margin:8px 0 4px">When do you want to train?</h2><p class="muted" style="margin-top:0">${S.profile.days?`You said ${S.profile.days} days a week. `:""}Change it here if you like.</p>
    <div class="row card" style="padding:12px 14px;margin:14px 0 0"><span class="sp"><b>${SU.env==='gym'?'Gym':'Home'}</b> <span class="muted small">${SU.env==='gym'?'full equipment':(SU.equip.length?SU.equip.map(e=>e==='db'?'weights':'bands').join(' + '):'bodyweight')}</span></span><button class="btn ghost sm" data-act="sustep" data-v="env">Change</button></div>
    <label class="lbl">Days</label><div class="chips">${DOW.map((d,i)=>`<button class="chip ${SU.days.includes(i)?'on':''}" data-act="dayt" data-v="${i}">${d.slice(0,2)}</button>`).join('')}</div>
    <div class="row" style="gap:12px"><div class="sp"><label class="lbl">Time</label><input class="inp" type="time" id="sut" value="${SU.time}"></div><div class="sp"><label class="lbl">Start</label><input class="inp" type="date" id="sud" value="${SU.start}"></div></div>
    <p class="muted small" style="margin:16px 0">${n?`${n} workouts, ${fmtDate(p.sessions[0].date)} to ${fmtDate(p.sessions[n-1].date)}.`:'Pick at least one day.'}</p>
    <button class="btn" data-act="create" ${n?'':'disabled'}>Create plan</button>
    <button class="btn ghost" style="margin-top:8px" data-act="sustep" data-v="${SU.env==='home'?'equip':'env'}">Back</button>`;
  }
  if(SU.step==='done'){
    const p=planOf(SU.pid);
    h+=`<div style="text-align:center;font-size:48px;margin:6px 0">&#9971;</div><h2 style="text-align:center">You're set</h2><p class="muted" style="text-align:center">Add it to your calendar so your phone reminds you 15 minutes before each workout.</p>
    <button class="btn" data-act="google" data-v="${p.id}">Add to Google Calendar</button>
    <button class="btn ghost" style="margin-top:8px" data-act="apple" data-v="${p.id}">Other calendar (.ics file)</button>
    <button class="btn ghost" style="margin-top:8px" data-act="close">Done</button>`;
  }
  sheet(h);
  const ti=$id('sut'),di=$id('sud');
  if(ti)ti.onchange=()=>{SU.time=ti.value||'07:00'};
  if(di)di.onchange=()=>{if(di.value){SU.start=di.value;renderSetup()}};
}
function openDay(k){
  const logs=S.logs.filter(l=>l.date===k);const st=dayStatus(k);
  const sched=[];S.plans.forEach(p=>p.sessions.forEach(s=>{if(s.date===k)sched.push({p,s})}));
  let h=`<h2>${pkey(k).toLocaleDateString('en-CA',{weekday:'long',month:'long',day:'numeric'})}</h2>`;
  h+=`<p class="muted" style="margin-top:4px">${{done:'Workout done',missed:'Scheduled but skipped',planned:'Scheduled','':'Rest day'}[st]}</p>`;
  const isR=S.rounds.includes(k);
  h+=`<button class="btn ${isR?'ghost':''}" style="margin:6px 0 14px" data-act="round" data-v="${k}">${isR?'Remove golf round':'&#9971;&nbsp; I\'m playing a round this day'}</button>`;
  sched.forEach(({p,s})=>{h+=`<div class="pill" style="margin:0 6px 6px 0">${sessionTitle(p,s)}${s.done?' · done '+(s.done===k?'':fmtDate(s.done)):''}</div>`});
  logs.forEach(l=>{
    h+=`<div class="card"><div class="row"><b class="sp">${esc(l.title)}</b><span class="muted small">${mmss(l.dur)}</span></div>`+l.ex.map(e=>`<div class="hist-ex"><div style="font-weight:600">${esc(e.name)}</div><div class="small muted">${e.sets.map(s=>s.secs?s.secs+'s':((s.reps||0)+(s.lbs?' x '+s.lbs+' lb':''))).join(' · ')||'No sets logged'}</div></div>`).join('')+`<button class="addset" style="color:var(--red)" data-act="dellog" data-v="${l.id}">Delete this workout</button></div>`;
  });
  sheet(h+'<button class="btn ghost" style="margin-top:8px" data-act="close">Close</button>');
}

/* ---------- workout player ---------- */
let tick=null,restEnd=0,restLen=0,cd=null,wake=null,actx=null;
function beep(){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();[0,0.22].forEach(t=>{const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=880;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.25,actx.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+t+.18);o.start(actx.currentTime+t);o.stop(actx.currentTime+t+.2)});if(navigator.vibrate)navigator.vibrate([150,80,150])}catch(e){}}
function lastFor(id){for(let i=S.logs.length-1;i>=0;i--){const e=S.logs[i].ex.find(x=>x.id===id);if(e&&e.sets.length){const w=e.sets.filter(s=>s.lbs).map(s=>s.lbs);return{lbs:w.length?w[w.length-1]:null,reps:e.sets[e.sets.length-1].reps,secs:e.sets[e.sets.length-1].secs,date:S.logs[i].date}}}return null}
function lastEntry(id){for(let i=S.logs.length-1;i>=0;i--){const e=S.logs[i].ex.find(x=>x.id===id);if(e&&e.sets.length)return e}return null}
function suggestFor(id,tg,week){
  const e=EX[id];if(!e.w)return null;const le=lastEntry(id);if(!le)return null;
  const w=Math.max(0,...le.sets.map(s=>s.lbs||0));if(!w)return null;
  const inc=e.req.includes('bar')?10:5,need=le.tg||tg;
  const hit=le.sets.length>=Math.min(need.sets,tg.sets)&&le.sets.every(s=>need.secs?(s.secs||0)>=need.secs:(s.reps||0)>=need.reps);
  if(week===6)return{lbs:w,msg:'Light week. Stay at '+w+' lb or drop a little.'};
  if(!tg.secs&&!need.secs&&tg.reps>need.reps)return{lbs:w,msg:'Reps go up this week. Stay at '+w+' lb.'};
  if(hit)return{lbs:w+inc,up:true,msg:'Go up '+inc+' lb. You hit every rep last time.'};
  return{lbs:w,msg:'Stay at '+w+' lb until you hit every rep.'};
}
const metric=(e,s)=>e.w?(s.lbs||0):(s.secs||s.reps||0);
const unitOf=e=>e.w?'lb':(e.secs?'sec':'reps');
function bestPrior(id){const e=EX[id];let b=0;S.logs.forEach(l=>l.ex.forEach(x=>{if(x.id===id)x.sets.forEach(s=>{b=Math.max(b,metric(e,s))})}));return b}
function beginWorkout(pid,planId,sIdx,env,equip,week,tplIdx){
  const plan=S.plans.find(x=>x.id===planId),picks=pid==='swing'?pickSwing(tplIdx,env,equip,plan,week,true):null;
  const ids=pickExercises(pid,tplIdx,env,equip,plan,week);
  S.active={pid,planId,sIdx,week,start:Date.now(),page:0,title:PROGRAMS[pid].single||!planId?PROGRAMS[pid].name:PROGRAMS[pid].short+': Week '+week+', Workout '+'ABC'[tplIdx],
    ex:ids.map(id=>{const e=EX[id],tg=target(e,pid,week),last=lastFor(id),sug=suggestFor(id,tg,week);const w0=sug?sug.lbs:(e.w&&last&&last.lbs?last.lbs:'');const pk=picks&&picks.find(x=>x.id===id);return{id,tg,sug,why:pk?whyLine(pk):'',sets:Array.from({length:tg.sets},()=>({reps:tg.secs?'':tg.reps,lbs:e.w?w0:'',secs:'',ok:false}))}})};
  save();closeSheet();renderPlayer();
  try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{})}catch(e){}
}
function startPlan(planId){
  const p=S.plans.find(x=>x.id===planId);if(!p)return;
  if(S.active){toast('Finish your current workout first');renderPlayer();return}
  const i=nextSession(p);if(i<0){toast('Plan complete');return}
  const s=p.sessions[i];beginWorkout(p.pid,p.id,i,p.env,p.equip,s.week,s.tpl);
}
const doneCount=A=>A.ex.reduce((n,x)=>n+x.sets.filter(s=>s.ok).length,0);
const setCount=A=>A.ex.reduce((n,x)=>n+x.sets.length,0);
function setRow(A,ei,i){
  const x=A.ex[ei],e=EX[x.id],tg=x.tg,s=x.sets[i];
  const run=cd&&cd.e===ei&&cd.i===i;
  const val=tg.secs
    ?(s.ok?`<input type="number" enterkeyhint="next" data-f="secs" data-e="${ei}" data-i="${i}" value="${s.secs}" placeholder="${tg.secs}">`:`<button class="tbtn ${run?'run':''}" data-act="cd" data-e="${ei}" data-i="${i}">${run?mmss(cd.left)+' · stop':'&#9654; '+tg.secs+' sec'}</button>`)
    :`<input type="number" enterkeyhint="${e.w?'next':'done'}" data-f="reps" data-e="${ei}" data-i="${i}" value="${s.reps}" placeholder="${tg.reps}">`;
  const w=e.w?`<input type="number" enterkeyhint="done" data-f="lbs" data-e="${ei}" data-i="${i}" value="${s.lbs}" placeholder="lb">`:'';
  return`<div class="setrow ${s.ok?'ok':''} ${s.pr?'pr':''}" id="s${ei}_${i}"><div class="n">${s.pr?'&#9733;':i+1}</div>${val}${w}<button class="ck" data-act="ck" data-e="${ei}" data-i="${i}">&#10003;</button></div>`;
}
function exCard(A,ei){
  const x=A.ex[ei],e=EX[x.id],tg=x.tg,per=e.per||(e.side?'each side':'');
  const tgt=tg.secs?`${tg.sets} x ${tg.secs} sec`:`${tg.sets} x ${tg.reps}`;
  const last=lastFor(x.id);
  const lastTxt=last?`Last: ${last.secs?last.secs+' sec':(last.reps||'?')+' reps'}${last.lbs?' at '+last.lbs+' lb':''}`:'';
  const all=x.sets.every(s=>s.ok);
  return`<section class="exc ${all?'alldone':''}" id="ex${ei}">
    <div class="row" style="align-items:flex-start"><div class="sp"><h3 class="exn">${esc(e.name)}</h3><div class="small muted">${tgt}${per?' '+per:''}${tg.rest?' · rest '+tg.rest+'s':''}${lastTxt?' · '+lastTxt:''}</div></div><button class="howbtn" data-act="how" data-v="${ei}">How?</button></div>
    ${x.why?`<div class="why">${esc(x.why)}</div>`:''}
    ${x.sug?`<div class="sug ${x.sug.up?'up':''}">${x.sug.up?'&#9650; ':''}${esc(x.sug.msg)}</div>`:''}
    <div class="sets ${e.w?'':'nw'}"><div class="sethead"><span>Set</span><span>${tg.secs?'Time':'Reps'}</span>${e.w?'<span>Lb</span>':''}<span></span></div>${x.sets.map((_,i)=>setRow(A,ei,i)).join('')}</div>
    <div class="row"><button class="addset" data-act="addset" data-v="${ei}">+ Add set</button><span class="sp"></span><button class="allbtn" data-act="allsets" data-v="${ei}" ${all?'disabled':''}>${all?'&#10003; Done':'Complete all'}</button></div>
  </section>`;
}
function openHow(ei){
  const e=EX[S.active.ex[ei].id];
  sheet(`<div class="row" style="margin-bottom:6px"><h2 class="sp">${esc(e.name)}</h2><button class="p-x" data-act="close" aria-label="Close">&#10005;</button></div>
  <div class="diagram">${figureSVG(e)}</div>
  <ul class="cues">${e.cues.map(c=>'<li>'+esc(c)+'</li>').join('')}</ul>
  <a class="btn ghost" style="margin-top:16px;text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.yt||e.name+' exercise')}" target="_blank" rel="noopener"><svg width="22" height="16" viewBox="0 0 22 16"><rect width="22" height="16" rx="4" fill="#ff3d3d"/><path d="M9 4.5v7l6-3.5z" fill="#fff"/></svg>&nbsp; Watch a demo on YouTube</a>`);
}
const exDone=x=>x.sets.length>0&&x.sets.every(s=>s.ok);
function goPage(n){const A=S.active;if(!A||n<0||n>=A.ex.length||n===A.page)return;A.page=n;cd=null;save();renderPlayer()}
function addSwipe(el){
  let x0=null,y0=null;
  el.addEventListener('touchstart',e=>{if(e.target.closest('input,.p-nav,.p-top,button'))return;x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
  el.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)goPage(S.active.page+(dx<0?1:-1))},{passive:true});
}
function renderPlayer(){
  const A=S.active;if(!A)return;
  let el=$q('.player');
  if(!el){el=document.createElement('div');el.className='player';over.appendChild(el);el.addEventListener('input',onPlayerInput);el.addEventListener('keydown',onPlayerKey);addSwipe(el)}
  if(A.page==null||A.page>=A.ex.length)A.page=0;
  const pg=A.page;
  const resting=restEnd>Date.now();
  el.innerHTML=`<div class="p-top">
      <div class="row"><button class="p-x" data-act="pexit">&#10005;</button><div class="sp" style="text-align:center"><div class="clock" id="clk">${mmss((Date.now()-A.start)/1000)}</div><div class="small muted">${esc(A.title)}</div></div><div class="p-x" style="background:none;font-weight:700;font-size:15px;color:var(--muted)">${pg+1}/${A.ex.length}</div></div>
      <div class="dots" id="dots">${dotsHTML(A)}</div>
      <div class="rest" id="rest" style="display:${resting?'flex':'none'}"><span>Rest</span><span id="restt">${mmss((restEnd-Date.now())/1000)}</span><div class="tr"><i id="restb" style="width:${resting?(restEnd-Date.now())/restLen*100:0}%"></i></div><button data-act="skiprest" style="color:var(--yellow);font-weight:700">Skip</button></div>
    </div>
    <div class="p-body" id="pbody">
      ${exCard(A,pg)}
      <div class="small muted" style="text-align:center;margin-top:6px">Swipe left or right to switch exercises</div>
      <button class="addset" style="display:block;margin:8px auto 0" data-act="addex">+ Add an exercise</button>
    </div>
    <div class="p-nav"><button class="btn ghost navb" data-act="prev" ${pg===0?'disabled':''} aria-label="Previous exercise">&#8249;</button><button class="btn" data-act="finish">Finish workout</button><button class="btn ghost navb" data-act="next" ${pg===A.ex.length-1?'disabled':''} aria-label="Next exercise">&#8250;</button></div>`;
  if(!tick)tick=setInterval(playerTick,250);
}
function dotsHTML(A){return A.ex.map((x,i)=>`<i class="${i===A.page?'c':(exDone(x)?'d':'')}" data-act="goto" data-v="${i}"></i>`).join('')}
function refreshCard(ei){
  const A=S.active,c=$id('ex'+ei);
  if(c){const t=document.createElement('div');t.innerHTML=exCard(A,ei);c.replaceWith(t.firstElementChild)}
  const d=$id('dots');if(d)d.innerHTML=dotsHTML(A);
}
// when every set of the current exercise is done, move on to the next unfinished one
let advT=null;
function maybeAdvance(ei){
  const A=S.active;if(ei!==A.page||!exDone(A.ex[ei]))return;
  clearTimeout(advT);
  advT=setTimeout(()=>{if(!S.active||S.active.page!==ei)return;
    const n=A.ex.length;for(let k=1;k<n;k++){const j=(ei+k)%n;if(!exDone(A.ex[j])){over.activeElement&&over.activeElement.blur&&over.activeElement.blur();goPage(j);return}}
    summary();
  },700);
}
function playerTick(){
  const A=S.active;if(!A){clearInterval(tick);tick=null;return}
  const c=$id('clk');if(c)c.textContent=mmss((Date.now()-A.start)/1000);
  const r=$id('rest');
  if(r){const left=restEnd-Date.now();
    if(left>0){r.style.display='flex';$id('restt').textContent=mmss(left/1000);$id('restb').style.width=(left/restLen*100)+'%'}
    else if(r.style.display!=='none'){r.style.display='none';if(restEnd&&!r.dataset.skip)beep();restEnd=0}
    r.dataset.skip='';}
  if(cd){cd.left=Math.max(0,Math.ceil((cd.end-Date.now())/1000));const b=$q(`[data-act=cd][data-e="${cd.e}"][data-i="${cd.i}"]`);if(b)b.innerHTML=mmss(cd.left)+' · stop';
    if(cd.left<=0){const x=cd;cd=null;beep();S.active.ex[x.e].sets[x.i].secs=S.active.ex[x.e].tg.secs;completeSet(x.e,x.i,false)}}
}
function markDone(ei,i){
  const A=S.active,x=A.ex[ei],s=x.sets[i],e=EX[x.id];
  if(x.tg.secs){if(s.secs==='')s.secs=x.tg.secs}else if(s.reps==='')s.reps=x.tg.reps;
  s.ok=true;
  const b=bestPrior(x.id),v=metric(e,s),cur=Math.max(0,...x.sets.filter((y,j)=>j!==i&&y.ok).map(y=>metric(e,y)));
  if(b>0&&v>b&&v>cur){s.pr=true;toast('New personal best! '+v+' '+(e.w?'lb':(x.tg.secs?'sec':'reps')))}
  x.sets.forEach((y,j)=>{if(j>i&&!y.ok&&e.w&&s.lbs!=='')y.lbs=s.lbs});
}
function startRest(ei){const r=S.active.ex[ei].tg.rest;if(r){restLen=r*1000;restEnd=Date.now()+restLen;const el=$id('rest');if(el)el.style.display='flex'}}
function focusNext(ei,i){
  const A=S.active;
  for(let e2=ei;e2<=ei;e2++){
    const x=A.ex[e2],start=e2===ei?i+1:0;
    for(let j=start;j<x.sets.length;j++){if(x.sets[j].ok)continue;
      const inp=$q(`#s${e2}_${j} input[data-f=${EX[x.id].w?'lbs':'reps'}]`);
      if(inp){inp.focus({preventScroll:true});inp.select&&inp.select();inp.closest('.setrow').scrollIntoView({block:'center',behavior:'smooth'})}
      else over.activeElement&&over.activeElement.blur&&over.activeElement.blur();
      return}
  }
  over.activeElement&&over.activeElement.blur&&over.activeElement.blur();
}
function completeSet(ei,i,move){
  const A=S.active,s=A.ex[ei].sets[i];
  if(s.ok){s.ok=false;s.pr=false;save();refreshCard(ei);return}
  markDone(ei,i);startRest(ei);save();refreshCard(ei);
  if(exDone(A.ex[ei]))maybeAdvance(ei);else if(move)focusNext(ei,i);
}
function onPlayerInput(ev){
  const t=ev.target;if(!t.dataset.f)return;
  const A=S.active,ei=+t.dataset.e,i=+t.dataset.i,x=A.ex[ei],s=x.sets[i];
  s[t.dataset.f]=t.value===''?'':Number(t.value);
  if(t.dataset.f==='lbs')x.sets.forEach((y,j)=>{if(j>i&&!y.ok){y.lbs=s.lbs;const inp=$q(`#s${ei}_${j} input[data-f=lbs]`);if(inp)inp.value=s.lbs}});
  save();
}
function onPlayerKey(ev){
  if(ev.key!=='Enter')return;const t=ev.target;if(!t.dataset||!t.dataset.f)return;
  ev.preventDefault();const ei=+t.dataset.e,i=+t.dataset.i,x=S.active.ex[ei];
  if(t.dataset.f==='reps'&&EX[x.id].w){const w=$q(`#s${ei}_${i} input[data-f=lbs]`);if(w){w.focus();w.select();return}}
  if(!x.sets[i].ok)completeSet(ei,i,true);else focusNext(ei,i);
}
function summary(){
  const A=S.active;const dur=(Date.now()-A.start)/1000;
  const sets=A.ex.reduce((a,e)=>a+e.sets.filter(s=>s.ok).length,0);
  const vol=A.ex.reduce((a,e)=>a+e.sets.filter(s=>s.ok&&s.lbs).reduce((b,s)=>b+(s.lbs*(s.reps||0)),0),0);
  const exd=A.ex.filter(e=>e.sets.some(s=>s.ok)).length;
  sheet(`<div style="text-align:center;font-size:44px">&#127942;</div><h2 style="text-align:center">Nice work${hooks.name()?', '+esc(hooks.name()):''}</h2>
  <div class="sumgrid"><div class="stat"><b>${mmss(dur)}</b><span>time</span></div><div class="stat"><b>${sets}</b><span>sets</span></div><div class="stat"><b>${exd}/${A.ex.length}</b><span>exercises</span></div><div class="stat"><b>${vol?Math.round(vol).toLocaleString():'-'}</b><span>lb lifted</span></div></div>
  ${sets?'':'<p class="muted small" style="text-align:center">No sets checked off yet. Tap the check on each set to log it.</p>'}
  <button class="btn" data-act="savew" ${sets?'':'disabled'}>Save workout</button><button class="btn ghost" style="margin-top:8px" data-act="close">Keep going</button>`);
}
function saveWorkout(){
  const A=S.active;const t=todayKey();
  const log={id:uid(),date:t,start:A.start,dur:Math.round((Date.now()-A.start)/1000),pid:A.pid,planId:A.planId,title:A.title,
    ex:A.ex.map(e=>({id:e.id,name:EX[e.id].name,tg:e.tg,sets:e.sets.filter(s=>s.ok).map(s=>{const o={reps:s.reps===''?null:s.reps,lbs:s.lbs===''?null:s.lbs,secs:s.secs===''?null:s.secs};if(s.pr)o.pr=1;return o})})).filter(e=>e.sets.length)};
  S.logs.push(log);
  if(A.planId){const p=S.plans.find(x=>x.id===A.planId);if(p&&p.sessions[A.sIdx])p.sessions[A.sIdx].done=t}
  S.active=null;restEnd=0;cd=null;save();
  try{wake&&wake.release()}catch(e){}
  const el=$q('.player');if(el)el.remove();
  closeSheet();tab='today';render();hooks.saved(log);
  const fresh=checkBadges();
  if(fresh.length)showUnlocked(fresh);else toast('Workout saved');
}
function exitPlayer(){
  sheet(`<h2>Leave this workout?</h2><p class="muted">You can save what you have done so far.</p>
  <button class="btn" data-act="finish">Save what I did</button>
  <button class="btn ghost" style="margin-top:8px" data-act="close">Keep going</button>
  <button class="btn danger" style="margin-top:8px" data-act="discard">Discard workout</button>`);
}

/* ---------- golf rounds ---------- */
function shiftForRounds(){
  const t=todayKey(),moves=[],RD=new Set(S.rounds);
  const bad=k=>RD.has(k)||RD.has(dkey(addDays(pkey(k),1)));
  S.plans.forEach(p=>{if(!['strength','power','swing'].includes(p.pid))return;
    p.sessions.forEach(s=>{if(s.done||s.date<t||!bad(s.date))return;
      const taken=k=>S.plans.some(q=>q.sessions.some(x=>x!==s&&x.date===k));
      for(const off of [-1,1,-2,2,-3,3]){const k=dkey(addDays(pkey(s.date),off));if(k<t||bad(k)||taken(k))continue;moves.push(PROGRAMS[p.pid].short+': '+fmtDate(s.date)+' to '+fmtDate(k));s.date=k;break}
    })});
  return moves;
}

/* ---------- badges ---------- */
const GLY={
  flag:'<path d="M8 21V4"/><path d="M8 4l10 4-10 4"/><path d="M5 21h7"/>',
  fire:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 4 1-2 1-5 1-8z"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 15l2 2 4-4"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  weight:'<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  ball:'<circle cx="12" cy="12" r="8"/><circle cx="10" cy="9" r=".8"/><circle cx="14" cy="9" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="9" cy="13" r=".8"/><circle cx="15" cy="13" r=".8"/>'
};
const glyph=g=>`<svg viewBox="0 0 24 24">${GLY[g]}</svg>`;
const BC={g:'#c8ff5c',o:'#ff8a3d',y:'#f5c84c',b:'#4fb8ff',p:'#b48cff'};
const BADGES=[
  {id:'first',name:'First Tee',desc:'Log your first workout.',g:'flag',c:BC.g,p:x=>[x.n,1]},
  {id:'front9',name:'Front Nine',desc:'Log 9 workouts.',g:'flag',c:BC.g,p:x=>[x.n,9]},
  {id:'full18',name:'Full Round',desc:'Log 18 workouts.',g:'flag',c:BC.g,p:x=>[x.n,18]},
  {id:'h36',name:'36 Holes',desc:'Log 36 workouts.',g:'ball',c:BC.g,p:x=>[x.n,36]},
  {id:'h72',name:'Tournament',desc:'Log 72 workouts. Four full rounds.',g:'trophy',c:BC.y,p:x=>[x.n,72]},
  {id:'three',name:'Three-Peat',desc:'3 workouts in one week.',g:'fire',c:BC.o,p:x=>[x.maxWeek,3]},
  {id:'perfect',name:'Perfect Week',desc:'Every scheduled workout in a plan week done on its day.',g:'cal',c:BC.b,p:x=>[x.perfect?1:0,1]},
  {id:'heater',name:'On a Heater',desc:'Work out 4 weeks in a row.',g:'fire',c:BC.o,p:x=>[x.streak,4]},
  {id:'iron',name:'Iron Season',desc:'Work out 12 weeks in a row.',g:'fire',c:BC.o,p:x=>[x.streak,12]},
  {id:'pb',name:'Personal Best',desc:'Beat your best on any exercise.',g:'star',c:BC.y,p:x=>[x.prs,1]},
  {id:'pb10',name:'Record Breaker',desc:'Set 10 personal bests.',g:'star',c:BC.y,p:x=>[x.prs,10]},
  {id:'goblet50',name:'Goblet 50',desc:'Goblet squat 50 lb.',g:'weight',c:BC.p,p:x=>[x.lb('goblet_squat'),50]},
  {id:'plate1',name:'One Plate',desc:'Trap bar deadlift 135 lb.',g:'weight',c:BC.p,p:x=>[x.lb('trapbar_dl'),135]},
  {id:'plate2',name:'Two Plates',desc:'Trap bar deadlift 225 lb.',g:'weight',c:BC.p,p:x=>[x.lb('trapbar_dl'),225]},
  {id:'plate3',name:'Three Plates',desc:'Trap bar deadlift 315 lb.',g:'weight',c:BC.p,p:x=>[x.lb('trapbar_dl'),315]},
  {id:'bigday',name:'Big Day',desc:'Lift 5,000 lb total in one workout.',g:'weight',c:BC.p,p:x=>[x.maxVol,5000]},
  {id:'tourbag',name:'Tour Bag',desc:'Lift 50,000 lb total, all time.',g:'weight',c:BC.p,p:x=>[x.totVol,50000]},
  {id:'warm',name:'Warmed Up',desc:'Do the pre-round warmup.',g:'sun',c:BC.y,p:x=>[x.warm,1]},
  {id:'ready',name:'Round Ready',desc:'Do the warmup on a day you play.',g:'flag',c:BC.y,p:x=>[x.ready?1:0,1]},
  {id:'allround',name:'All-Rounder',desc:'A workout from 4 different programs.',g:'star',c:BC.b,p:x=>[x.progs,4]},
  {id:'grad',name:'Graduate',desc:'Finish a 6-week plan.',g:'trophy',c:BC.y,p:x=>[x.grad?1:0,1]},
  {id:'hio',name:'Hole in One',desc:'Finish a 6-week plan without skipping a day.',g:'trophy',c:BC.y,p:x=>[x.hio?1:0,1]},
  {id:'early',name:'Early Bird',desc:'Start a workout before 7 am.',g:'sun',c:BC.b,p:x=>[x.early?1:0,1]},
  {id:'mulligan',name:'Mulligan',desc:'Work out the day after a skip.',g:'bolt',c:BC.o,p:x=>[x.mull?1:0,1]}
];
function bstats(){
  const L=S.logs,wk=k=>{const x=pkey(k);x.setDate(x.getDate()-x.getDay());return dkey(x)};
  const wc={};L.forEach(l=>{const k=wk(l.date);wc[k]=(wc[k]||0)+1});
  let streak=0,run=0,prev=null;Object.keys(wc).sort().forEach(k=>{run=(prev&&dkey(addDays(pkey(prev),7))===k)?run+1:1;streak=Math.max(streak,run);prev=k});
  const vol=l=>l.ex.reduce((a,e)=>a+e.sets.reduce((b,s)=>b+(s.lbs||0)*(s.reps||0),0),0);
  const vols=L.map(vol);const all=S.plans.concat(S.archive);
  const fin=all.filter(p=>p.sessions.length&&p.sessions.every(s=>s.done));
  const perfect=all.some(p=>{const w={};p.sessions.forEach(s=>{(w[s.week]=w[s.week]||[]).push(s)});return Object.values(w).some(a=>a.length>=2&&a.every(s=>s.done&&s.done===s.date))});
  return{n:L.length,maxWeek:Math.max(0,...Object.values(wc)),streak,perfect,
    prs:L.reduce((a,l)=>a+l.ex.filter(e=>e.sets.some(s=>s.pr)).length,0),
    lb:id=>Math.max(0,...L.flatMap(l=>l.ex.filter(e=>e.id===id).flatMap(e=>e.sets.map(s=>s.lbs||0)))),
    maxVol:Math.max(0,...vols),totVol:vols.reduce((a,b)=>a+b,0),
    warm:L.filter(l=>l.pid==='warmup').length,ready:L.some(l=>l.pid==='warmup'&&S.rounds.includes(l.date)),
    progs:new Set(L.map(l=>l.pid).filter(p=>p&&p!=='warmup')).size,
    grad:fin.length>0,hio:fin.some(p=>p.sessions.every(s=>s.done<=s.date)),
    early:L.some(l=>new Date(l.start).getHours()<7),
    mull:L.some(l=>dayStatus(dkey(addDays(pkey(l.date),-1)))==='missed')};
}
function checkBadges(){
  const x=bstats(),fresh=[];
  BADGES.forEach(b=>{const[c,m]=b.p(x);if(c>=m&&!S.badges[b.id]){S.badges[b.id]=todayKey();fresh.push(b)}});
  if(fresh.length)save();return fresh;
}
function showUnlocked(list){
  sheet(`<div class="tag" style="text-align:center;color:var(--green)">Workout saved · ${list.length>1?list.length+' badges':'badge'} unlocked</div>`+list.map(b=>`<div style="text-align:center;margin-top:14px"><div class="medal big" style="--c:${b.c}">${glyph(b.g)}</div><h2>${b.name}</h2><p class="muted" style="margin:4px 0 0">${b.desc}</p></div>`).join('')+`<button class="btn" style="margin-top:20px" data-act="close">Nice</button>`);
}
function openBadge(id){
  const b=BADGES.find(x=>x.id===id),on=S.badges[id],[c,m]=b.p(bstats());
  sheet(`<div style="text-align:center" class="${on?'':'bd lock'}"><div class="medal big" style="--c:${b.c}">${glyph(b.g)}</div></div><h2 style="text-align:center">${b.name}</h2><p class="muted" style="text-align:center;margin:6px 0 14px">${b.desc}</p>
  ${on?`<p style="text-align:center;color:var(--green);font-weight:600">Earned ${fmtDate(on)}</p>`:(m>1?`<div class="row small muted"><span>Progress</span><span class="sp"></span><span>${Math.min(c,m).toLocaleString()} / ${m.toLocaleString()}</span></div><div class="pbar"><i style="width:${Math.min(100,c/m*100)}%"></i></div>`:'<p class="muted small" style="text-align:center">Not earned yet.</p>')}
  <button class="btn ghost" style="margin-top:18px" data-act="close">Close</button>`);
}

/* ---------- progress ---------- */
function series(id){const e=EX[id],out=[];S.logs.forEach(l=>l.ex.forEach(x=>{if(x.id===id&&x.sets.length)out.push({date:l.date,v:Math.max(...x.sets.map(s=>metric(e,s))),pr:x.sets.some(s=>s.pr),sets:x.sets})}));return out}
function spark(pts,w,h){if(pts.length<2)return'';const vs=pts.map(p=>p.v),mn=Math.min(...vs),mx=Math.max(...vs),r=mx-mn||1;
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="#c8ff5c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${pts.map((p,i)=>(2+i*(w-4)/(pts.length-1)).toFixed(1)+','+(h-3-(p.v-mn)/r*(h-6)).toFixed(1)).join(' ')}"/></svg>`}
function viewProg(){
  const earned=BADGES.filter(b=>S.badges[b.id]).length;
  let h=`<div class="row" style="margin:8px 0 0"><h3 class="sp">Badges</h3><span class="muted small">${earned} of ${BADGES.length}</span></div>
  <div class="bgrid">${BADGES.map(b=>`<button class="bd ${S.badges[b.id]?'':'lock'}" data-act="badge" data-v="${b.id}"><span class="medal" style="--c:${b.c}">${glyph(b.g)}</span><span class="bn">${b.name}</span></button>`).join('')}</div>
  <h3>Your lifts</h3>`;
  const ids=[];for(let i=S.logs.length-1;i>=0;i--)S.logs[i].ex.forEach(e=>{if(!ids.includes(e.id)&&EX[e.id])ids.push(e.id)});
  if(!ids.length)h+='<p class="muted">Log a workout and your exercises show up here with a chart of your progress.</p>';
  h+=ids.map(id=>{const e=EX[id],pts=series(id),best=Math.max(...pts.map(p=>p.v)),last=pts[pts.length-1].v,u=unitOf(e);
    return`<button class="list-btn" data-act="lift" data-v="${id}" style="padding:12px 14px"><div class="sp"><b>${esc(e.name)}</b><div class="small muted">Best ${best} ${u} · last ${last} ${u}</div></div>${spark(pts.slice(-10),70,26)}<span class="chev">&#8250;</span></button>`}).join('');
  return h;
}
function openLift(id){
  const e=EX[id],pts=series(id),u=unitOf(e);
  const W=330,H=180,pl=34,pr=12,pt=14,pb=26;
  const vs=pts.map(p=>p.v);let mn=Math.min(...vs),mx=Math.max(...vs);if(mn===mx){mn=Math.max(0,mn-5);mx=mx+5}
  const X=i=>pts.length<2?(pl+W-pr)/2:pl+i*(W-pl-pr)/(pts.length-1),Y=v=>pt+(1-(v-mn)/(mx-mn))*(H-pt-pb);
  const line=pts.map((p,i)=>X(i).toFixed(1)+','+Y(p.v).toFixed(1)).join(' ');
  const svg=`<svg viewBox="0 0 ${W} ${H}">
    ${[mn,(mn+mx)/2,mx].map(v=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#22382b"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end" font-size="11" fill="#8a9c91">${Math.round(v)}</text>`).join('')}
    ${pts.length>1?`<polygon points="${X(0)},${H-pb} ${line} ${X(pts.length-1)},${H-pb}" fill="#c8ff5c" opacity=".12"/><polyline points="${line}" fill="none" stroke="#c8ff5c" stroke-width="2.5" stroke-linejoin="round"/>`:''}
    ${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.v)}" r="${p.pr?5:3.5}" fill="${p.pr?'#f5c84c':'#c8ff5c'}" stroke="#0e1d16" stroke-width="2"/>`).join('')}
    <text x="${pl}" y="${H-6}" font-size="11" fill="#8a9c91">${fmtDate(pts[0].date)}</text>${pts.length>1?`<text x="${W-pr}" y="${H-6}" font-size="11" fill="#8a9c91" text-anchor="end">${fmtDate(pts[pts.length-1].date)}</text>`:''}
  </svg>`;
  const best=Math.max(...vs);
  sheet(`<h2>${esc(e.name)}</h2><p class="muted" style="margin:4px 0 0">Best ${best} ${u} · ${pts.length} session${pts.length===1?'':'s'}</p>
  <div class="chart">${svg}</div><div class="small muted" style="margin:-4px 0 10px"><span style="color:var(--yellow)">&#9679;</span> personal best</div>
  ${pts.slice(-8).reverse().map(p=>`<div class="hist-ex"><div class="row"><b class="sp">${fmtDate(p.date)}</b>${p.pr?'<span class="pill" style="color:var(--yellow);border-color:#5a4a15">PB</span>':''}</div><div class="small muted">${p.sets.map(s=>s.secs?s.secs+'s':((s.reps||0)+(s.lbs?' x '+s.lbs+' lb':''))).join(' · ')}</div></div>`).join('')}
  <button class="btn ghost" style="margin-top:14px" data-act="close">Close</button>`);
}

/* ---------- view and edit a workout ---------- */
let PV=null;
const EQN={bw:'Bodyweight',band:'Band',db:'Weights',cable:'Cable',mb:'Med ball',bar:'Barbell',box:'Box',bench:'Bench'};
function pvInfo(){
  const p=PV.planId?S.plans.find(x=>x.id===PV.planId):null;
  const ni=p?nextSession(p):-1;const week=p&&ni>=0?p.sessions[ni].week:1;
  return{p,week,isNext:!p||(ni>=0&&p.sessions[ni].tpl===PV.tpl),env:p?p.env:'home',equip:p?p.equip:[]};
}
function pvIds(){const i=pvInfo();return pickExercises(PV.pid,PV.tpl,i.env,i.equip,i.p,i.week).slice()}
function openPreview(pid,tpl,planId){PV={pid,tpl,planId,q:''};renderPreview()}
function exLine(id,week,pid){const e=EX[id],tg=target(e,pid,week);return(tg.secs?tg.sets+' x '+tg.secs+' sec':tg.sets+' x '+tg.reps)+(e.side?' each side':'')}
function renderPreview(){
  const i=pvInfo(),ids=pvIds(),pr=PROGRAMS[PV.pid],edited=!!S.custom[ckey(PV.pid,PV.tpl)];
  const title=pr.single?pr.name:`${pr.short} · Workout ${'ABC'[PV.tpl]}`;
  sheet(`<div class="tag">${pr.single?'Warmup':'Week '+i.week+' of '+WEEKS}</div><h2 style="margin:4px 0 4px">${esc(title)}</h2>
  <p class="muted small" style="margin:0 0 10px">${ids.length} exercises${edited?' · edited':''}. Changes stick to this workout for the rest of the program.</p>
  <div id="pvlist">${pvListHTML(ids,i.week)}</div>
  <div class="srch"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="pvq" type="search" placeholder="Search to add an exercise" autocomplete="off" value="${esc(PV.q)}"></div>
  <div id="pvres">${resultsHTML(PV.q,ids)}</div>
  ${edited?'<button class="addset" data-act="pvreset">Reset to the original workout</button>':''}
  ${i.isNext?`<button class="btn" style="margin-top:14px" data-act="pvstart">&#9654;&nbsp; Start workout</button>`:''}
  <button class="btn ghost" style="margin-top:8px" data-act="close">${i.isNext?'Close':'Done'}</button>`);
  const q=$id('pvq');
  q.addEventListener('input',()=>{PV.q=q.value;$id('pvres').innerHTML=resultsHTML(PV.q,pvIds())});
}
function pvListHTML(ids,week){
  if(!ids.length)return'<p class="muted">No exercises yet. Search below to add some.</p>';
  return ids.map((id,j)=>`<div class="pvrow"><span class="pvn">${j+1}</span><div class="sp"><b>${esc(EX[id].name)}</b><div class="small muted">${exLine(id,week,PV.pid)}</div></div>${j?`<button class="icb" data-act="pvup" data-v="${j}" aria-label="Move up">&#8593;</button>`:''}<button class="icb rm" data-act="pvrm" data-v="${j}" aria-label="Remove">&#10005;</button></div>`).join('');
}
function resultsHTML(q,have){
  q=(q||'').trim().toLowerCase();if(!q)return'';
  const words=q.split(/\s+/);
  const hits=Object.values(EX).filter(e=>words.every(w=>(e.name+' '+e.req.map(r=>EQN[r]).join(' ')).toLowerCase().includes(w))).slice(0,12);
  if(!hits.length)return'<p class="muted small" style="margin:8px 4px">No matches.</p>';
  return hits.map(e=>{const has=have.includes(e.id);return`<button class="res" data-act="pickex" data-v="${e.id}" ${has?'disabled':''}><div class="sp"><b>${esc(e.name)}</b><div class="small muted">${e.req.map(r=>EQN[r]).join(', ')}</div></div><span class="plus">${has?'Added':'+'}</span></button>`}).join('');
}
function pvEdit(fn){
  const k=ckey(PV.pid,PV.tpl);S.custom[k]=fn(pvIds());save();
  const i=pvInfo();$id('pvlist').innerHTML=pvListHTML(S.custom[k],i.week);
  $id('pvres').innerHTML=resultsHTML(PV.q,S.custom[k]);render();
}
function pvAdd(id){pvEdit(ids=>ids.includes(id)?ids:ids.concat(id));const q=$id('pvq');if(q){q.value='';PV.q='';$id('pvres').innerHTML=''}toast(EX[id].name+' added')}
// add an exercise in the middle of a workout (this session only)
function openAddDuring(){
  sheet(`<h2>Add an exercise</h2><p class="muted small" style="margin:4px 0 10px">Just for this workout.</p><div class="srch"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="adq" type="search" placeholder="Search exercises" autocomplete="off"></div><div id="adres"></div><button class="btn ghost" style="margin-top:12px" data-act="close">Cancel</button>`);
  const q=$id('adq');q.addEventListener('input',()=>{$id('adres').innerHTML=resultsHTML(q.value,S.active.ex.map(x=>x.id))});setTimeout(()=>q.focus(),60);
}
function addDuring(id){
  const A=S.active,e=EX[id],tg=target(e,A.pid,A.week||1),last=lastFor(id),sug=suggestFor(id,tg,A.week||1);
  const w0=sug?sug.lbs:(e.w&&last&&last.lbs?last.lbs:'');
  A.ex.push({id,tg,sug,sets:Array.from({length:tg.sets},()=>({reps:tg.secs?'':tg.reps,lbs:e.w?w0:'',secs:'',ok:false}))});
  A.page=A.ex.length-1;save();closeSheet();renderPlayer();
}

/* ---------- events ---------- */
let pendingAsk=null;
function ask(title,msg,ok,fn){pendingAsk=fn;sheet(`<h2>${esc(title)}</h2><p class="muted">${esc(msg)}</p><button class="btn danger" data-act="askok">${esc(ok)}</button><button class="btn ghost" style="margin-top:8px" data-act="close">Cancel</button>`)}
function onClick(ev){
  const el=ev.target.closest('[data-act]');if(!el)return;
  const act=el.dataset.act,v=el.dataset.v;
  if(act==='closebg'){if(ev.target===el){PV=null;closeSheet()}return}
  if(act.startsWith('q')){quizAct(act,el);return}
  switch(act){
    case'tab':tab=v;closeSheet();render();break;
    case'openprog':openProgram(v);break;
    case'setup':setupStart(v);break;
    case'env':SU.env=v;SU.step=v==='home'?'equip':'sched';if(v==='gym')SU.equip=[];renderSetup();break;
    case'eq':if(v==='bw'){SU.equip=[];SU.bwOnly=true}else{SU.bwOnly=false;SU.equip=SU.equip.includes(v)?SU.equip.filter(x=>x!==v):SU.equip.concat(v)}renderSetup();break;
    case'eqnext':SU.step='sched';renderSetup();break;
    case'sustep':SU.step=v;renderSetup();break;
    case'dayt':{const d=+v;SU.days=SU.days.includes(d)?SU.days.filter(x=>x!==d):SU.days.concat(d);renderSetup();break}
    case'create':{
      const old=planOf(SU.pid);if(old){S.plans=S.plans.filter(p=>p!==old);S.archive.push(old)}
      S.plans.push(makePlan(SU.pid,SU.env,SU.equip,SU.days.slice().sort(),SU.time,SU.start));shiftForRounds();save();render();hooks.changed();SU.step='done';renderSetup();break}
    case'apple':addApple(S.plans.find(p=>p.id===v));break;
    case'google':addGoogle(S.plans.find(p=>p.id===v));break;
    case'close':PV=null;closeSheet();break;
    case'endplan':ask('End this plan?','Your logged workouts stay in the calendar.','End plan',()=>{const o=S.plans.find(p=>p.id===v);if(o)S.archive.push(o);S.plans=S.plans.filter(p=>p.id!==v);save();closeSheet();render();hooks.changed()});break;
    case'start':startPlan(v);break;
    case'startswing':startSwing();break;
    case'bodycheck':hooks.bodyCheck();break;
    case'film':hooks.film();break;
    case'startwarm':if(S.active){renderPlayer();break}beginWorkout('warmup',null,null,'home',[],1,0);break;
    case'calm':calM=new Date(calM.getFullYear(),calM.getMonth()+(+v),1);render();break;
    case'day':openDay(v);break;
    case'round':{if(S.rounds.includes(v)){S.rounds=S.rounds.filter(x=>x!==v);save();render();openDay(v);break}
      S.rounds.push(v);const mv=shiftForRounds();save();render();
      if(mv.length)sheet(`<h2>Moved for your round</h2><p class="muted">Heavy leg days are kept off the day before and the day of a round.</p>${mv.map(m=>'<div class="pill" style="margin:0 6px 6px 0">'+esc(m)+'</div>').join('')}<p class="muted small">If you added this plan to your calendar, add it again from Programs to update the dates.</p><button class="btn" data-act="close">Got it</button>`);
      else openDay(v);break}
    case'badge':openBadge(v);break;
    case'lift':openLift(v);break;
    case'dellog':ask('Delete this workout?','This removes it from your calendar.','Delete',()=>{const l=S.logs.find(x=>x.id===v);S.logs=S.logs.filter(x=>x.id!==v);if(l&&l.planId){const p=S.plans.find(x=>x.id===l.planId);if(p)p.sessions.forEach(s=>{if(s.done===l.date&&!S.logs.some(o=>o.planId===p.id&&o.date===l.date))s.done=null})}save();closeSheet();render()});break;
    case'requiz':startQuiz();break;
    case'reset':ask('Erase everything?','All your answers, plans and workouts on this phone will be deleted.','Erase',()=>{S.profile=null;S.plans=[];S.logs=[];S.active=null;S.rounds=[];S.badges={};S.archive=[];S.custom={};save();closeSheet();render();hooks.changed()});break;
    case'askok':{const f=pendingAsk;pendingAsk=null;if(f)f();break}
    case'backup':{const b=new Blob([JSON.stringify({profile:S.profile,plans:S.plans,logs:S.logs,rounds:S.rounds,badges:S.badges,archive:S.archive,custom:S.custom},null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='swingfit-backup-'+todayKey()+'.json';document.body.appendChild(a);a.click();a.remove();break}
    case'restore':{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=()=>{const f=i.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!d.profile)throw 0;S.profile=d.profile;S.plans=d.plans||[];S.logs=d.logs||[];S.rounds=d.rounds||[];S.badges=d.badges||{};S.archive=d.archive||[];S.custom=d.custom||{};save();checkBadges();render();hooks.changed();toast('Restored')}catch(e){toast('That file did not look like a backup')}})};i.click();break}
    // player
    case'ck':completeSet(+el.dataset.e,+el.dataset.i,false);break;
    case'cd':{const ei=+el.dataset.e,i=+el.dataset.i,A=S.active;
      if(cd&&cd.e===ei&&cd.i===i){A.ex[ei].sets[i].secs=A.ex[ei].tg.secs-cd.left;cd=null;completeSet(ei,i,false);break}
      try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}
      const prev=cd;const secs=A.ex[ei].tg.secs;cd={e:ei,i,end:Date.now()+secs*1000,left:secs};if(prev&&prev.e!==ei)refreshCard(prev.e);refreshCard(ei);break}
    case'addset':{const ei=+v,x=S.active.ex[ei];const l=x.sets[x.sets.length-1];x.sets.push({reps:x.tg.secs?'':(l&&l.reps!==''?l.reps:x.tg.reps),lbs:l?l.lbs:'',secs:'',ok:false});save();refreshCard(ei);break}
    case'allsets':{const ei=+v,x=S.active.ex[ei];x.sets.forEach((y,i)=>{if(!y.ok)markDone(ei,i)});startRest(ei);save();refreshCard(ei);maybeAdvance(ei);break}
    case'how':openHow(+v);break;
    case'goto':goPage(+v);break;
    case'next':goPage(S.active.page+1);break;
    case'prev':goPage(S.active.page-1);break;
    case'addex':openAddDuring();break;
    case'pickex':{if(PV){pvAdd(v)}else{addDuring(v)}break}
    case'view':{const p=S.plans.find(x=>x.id===v);const i=nextSession(p);if(i<0){toast('Plan complete');break}openPreview(p.pid,p.sessions[i].tpl,p.id);break}
    case'viewtpl':{const p=S.plans.find(x=>x.id===v);openPreview(p.pid,+el.dataset.t,p.id);break}
    case'viewwarm':openPreview('warmup',0,null);break;
    case'pvrm':pvEdit(ids=>ids.filter((_,j)=>j!==+v));break;
    case'pvup':pvEdit(ids=>{const j=+v;if(j>0){const t=ids[j-1];ids[j-1]=ids[j];ids[j]=t}return ids});break;
    case'pvreset':{delete S.custom[ckey(PV.pid,PV.tpl)];save();renderPreview();render();break}
    case'pvstart':{const pv=PV;PV=null;if(pv.planId)startPlan(pv.planId);else beginWorkout('warmup',null,null,'home',[],1,0);break}
    case'skiprest':restEnd=0;{const r=$id('rest');if(r){r.dataset.skip='1';r.style.display='none'}}break;
    case'finish':summary();break;
    case'savew':saveWorkout();break;
    case'pexit':exitPlayer();break;
    case'discard':S.active=null;restEnd=0;cd=null;save();{const p=$q('.player');if(p)p.remove()}closeSheet();render();break;
  }
}
over.addEventListener('click',onClick);
inline.addEventListener('click',onClick);
document.addEventListener('pointerdown',()=>{try{if(!actx){actx=new (window.AudioContext||window.webkitAudioContext)()}else if(actx.state==='suspended')actx.resume()}catch(e){}},{once:false,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(S.active&&navigator.wakeLock)navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{});if(!S.active&&app.isConnected)render()}});

/* ---------- swing fix program ---------- */
let afterQuiz=null;
function closeQuiz(){quizEl.hidden=true;quizEl.innerHTML='';afterQuiz=null}
const focus=()=>{const f=hooks.focus()||{};return{faults:f.faults||[],screen:f.screen||null,profile:f.profile||null}};
const needsNow=()=>bodyNeeds(focus());
function usableFor(env,equip){
  const avail=availFor(env,equip),lim=(S.profile&&S.profile.limits)||[];
  return id=>{const e=EX[id];return!!e&&e.req.every(r=>avail.includes(r))&&!e.avoid.some(a=>lim.includes(a))};
}
// A plan keeps the same exercises for two weeks so weights can build, then
// picks again from the latest swings.
function pickSwing(tplIdx,env,equip,plan,week,keep){
  const usable=usableFor(env,equip),block=Math.ceil((week||1)/2),key=block+':'+tplIdx,n=capFor('swing');
  const kept=plan&&plan.picks&&plan.picks[key];
  if(kept&&kept.length&&kept.every(x=>usable(x.id)))return kept;
  const out=pickSession({needs:needsNow(),day:tplIdx,count:n,usable,loaded:id=>EX[id].w});
  if(plan&&keep){plan.picks=Object.assign({},plan.picks,{[key]:out});save()}
  return out;
}
function whyLine(x){
  const n=NEEDS[x.need];if(!n)return'';
  return'Trains '+n.label.toLowerCase()+', which '+n.why+'.'+(x.fault?' Picked for: '+hooks.faultTitle(x.fault).toLowerCase()+'.':'');
}
function needBars(list){
  const top=list.slice(0,4),mx=top[0]?top[0].score:1,scr=focus().screen;
  return top.map(n=>{const l=screenLevel(scr,n.need);return'<div class="need"><span class="nl">'+NEEDS[n.need].label+'</span><span class="bar"><i style="width:'+Math.max(12,Math.round(n.score/mx*100))+'%"></i></span><span class="st">'+(l==null?'':l?'limited':'tests OK')+'</span></div>'}).join('');
}
function swingCard(){
  const p=planOf('swing'),f=focus(),list=needsNow(),i=p?nextSession(p):-1;
  const from=f.faults.length?'From your latest swings: '+f.faults.slice(0,2).map(x=>hooks.faultTitle(x.key).toLowerCase()).join(', ')+'.':'No swing filmed yet, so this is a balanced golf base.';
  let h='<div class="card" style="border-color:var(--green-d)"><div class="row"><div>'+icon('swing')+'</div><div class="sp"><div class="tag" style="color:var(--green)">Swing Fix'+(p&&i>=0?' · Week '+p.sessions[i].week+' of '+WEEKS:'')+'</div><h3 style="margin-top:4px;font-size:20px">What your swing needs</h3></div></div>'
    +'<p class="muted small" style="margin:10px 0 4px">'+esc(from)+'</p>'+needBars(list);
  if(p&&i>=0){
    const s=p.sessions[i],t=todayKey(),when=p.sessions.some(x=>x.date===t&&!x.done)?'today':s.date<t?'overdue from '+fmtDate(s.date):fmtDate(s.date);
    h+='<p class="muted small" style="margin:12px 0">Next: Workout '+'AB'[s.tpl]+', '+when+'. '+pickExercises('swing',s.tpl,p.env,p.equip,p,s.week).map(id=>EX[id].name).join(', ')+'.</p><div class="row"><button class="btn ghost" style="flex:1" data-act="view" data-v="'+p.id+'">View / edit</button><button class="btn" style="flex:1.4" data-act="start" data-v="'+p.id+'">&#9654;&nbsp; Start</button></div>';
  }else h+='<button class="btn" style="margin-top:12px" data-act="startswing">&#9654;&nbsp; Start a workout now</button><button class="btn ghost" style="margin-top:8px" data-act="openprog" data-v="swing">'+(p?'Restart':'Set up')+' the 6-week plan</button>';
  h+='<div class="row" style="margin-top:10px">'+(f.faults.length?'':'<button class="btn ghost sm" style="flex:1" data-act="film">Film a swing</button>')+'<button class="btn ghost sm" style="flex:1" data-act="bodycheck">'+(f.screen?'Redo body check':'5-minute body check')+'</button></div></div>';
  return h;
}
function viewIntro(){
  const list=needsNow(),f=focus();
  return'<div class="card" style="border-color:var(--green-d)"><div class="tag" style="color:var(--green)">Fitness</div><h2 style="margin:8px 0 6px;font-size:24px">Workouts that fix your swing</h2><p class="muted" style="margin:0 0 12px">Your swing videos show what to fix. This trains the body parts behind it, at home or in the gym, and tracks every set.</p>'
    +(f.faults.length?'<div class="tag" style="margin-top:14px">Your swing needs</div>'+needBars(list):'')
    +'<button class="btn" style="margin-top:14px" data-act="requiz">Set up my workouts</button></div>'
    +'<div class="card"><b>Already use Swing Fit?</b><p class="muted small" style="margin:6px 0 12px">Open it, go to Profile and tap Back up data. Then pick that file here and everything comes across.</p><button class="btn ghost" data-act="restore">Bring my data over</button></div>'
    +'<button class="list-btn" data-act="startwarm"><div class="ic" style="background:#2a2410">'+icon('warmup')+'</div><div class="sp"><h3>Pre-round warmup</h3><div class="small muted">10 min, bodyweight + a club</div></div><span class="chev">&#8250;</span></button>';
}
const withProfile=fn=>{if(S.profile)fn();else{startQuiz();afterQuiz=fn}};
function startSwing(){
  if(S.active){renderPlayer();toast('Finish this workout first');return}
  withProfile(()=>{
    const p=planOf('swing');if(p&&nextSession(p)>=0){startPlan(p.id);return}
    const n=S.logs.filter(l=>l.pid==='swing').length;
    beginWorkout('swing',null,null,S.profile.env||'home',S.profile.equip||[],1,n%2);
  });
}

/* ---------- used by the rest of Pureline ---------- */
export const Fitness={
  init(h){Object.assign(hooks,h);checkBadges();if(S.active)renderPlayer()},
  mount(el){if(inlineHost.parentNode!==el)el.appendChild(inlineHost);render()},
  refresh(){if(app.isConnected)render()},
  busy:()=>!!S.active||!quizEl.hidden||layer.childElementCount>0,
  isSetUp:()=>!!S.profile,
  startSwing,
  startWarmup(){if(S.active){renderPlayer();return}beginWorkout('warmup',null,null,'home',[],1,0)},
  startPlan,
  openSwingPlan(){withProfile(()=>openProgram('swing'))},
  hasSwingPlan:()=>{const p=planOf('swing');return!!p&&nextSession(p)>=0},
  // Planned sessions on a date: [{planId,pid,title,mins,done}]
  // A session done on another day shows on the day it was done; one that was
  // missed shows today.
  sessionsOn:k=>S.plans.flatMap(p=>p.sessions.filter((s,i)=>s.done?s.done===k:s.date===k||(k===todayKey()&&s.date<k&&i===nextSession(p)&&!p.sessions.some(o=>o.date===k))).map(s=>({planId:p.id,pid:p.pid,title:PROGRAMS[p.pid].name,mins:estMin(p.pid),done:s.done===k}))),
  hasPlans:()=>S.plans.some(p=>nextSession(p)>=0),
  doneOn:(k,pid)=>S.logs.some(l=>l.date===k&&(!pid||l.pid===pid)),
  days:()=>S.logs.map(l=>l.date),
  count:()=>S.logs.length,
  // What a swing workout would contain right now, for the swing review.
  preview(){const p=S.profile||{},env=p.env||'home',eq=p.equip||[];const pl=planOf('swing'),i=pl?nextSession(pl):-1;
    const L=i>=0?pickSwing(pl.sessions[i].tpl,pl.env,pl.equip,pl,pl.sessions[i].week):pickSwing(0,env,eq,null,1);
    const own=S.custom['swing:'+(i>=0?pl.sessions[i].tpl:0)];
    return (own?own.filter(id=>EX[id]).map(id=>L.find(x=>x.id===id)||{id}):L).map(x=>({...x,name:EX[x.id].name,why:whyLine(x),art:figureSVG(EX[x.id]),dose:(t=>t.sets+' × '+(t.secs?t.secs+' sec':t.reps)+(EX[x.id].side?' each side':''))(target(EX[x.id],'swing',1))}))},
  // Fresh body check: pick every exercise again.
  refocus(){S.plans.forEach(p=>{delete p.picks});save();this.refresh()},
  needs:needsNow,
  art:id=>figureSVG(TEST_ART[id]||EX[id]),
  trains
};
