// Exercise library, stick-figure art and the 6-week programs from Swing Fit.
// Data and drawing only; the screens live in fitness.js.

/* ---------- stick figure poses ----------
   Joints: head, neck, hip, back knee, back foot, front knee, front foot,
   back elbow, back hand, front elbow, front hand. Ground is y=110. */
const J=['hd','nk','hp','kL','fL','kR','fR','eL','hL','eR','hR'];
const POSE={};
const def=(n,a)=>{POSE[n]=a};
const mod=(b,ch)=>{const a=(typeof b==='string'?POSE[b]:b).slice();for(const k in ch){const i=J.indexOf(k);a[i*2]=ch[k][0];a[i*2+1]=ch[k][1]}return a};
const mirror=b=>POSE[b].map((v,i)=>i%2===0?100-v:v);
const shift=(b,dx,dy)=>POSE[b].map((v,i)=>i%2===0?v+dx:v+dy);
const F=(hx,arms)=>[hx,24,hx,35,50,62,42,84,36,109,58,84,64,109].concat(arms);
const FS=arms=>[50,20,50,31,50,61,45,85,43,109,55,85,57,109].concat(arms);

def('stand',[50,20,50,31,50,61,49,85,49,109,52,85,53,109,49,46,50,60,52,46,53,60]);
POSE.standUp=mod('stand',{eL:[47,16],hL:[46,2],eR:[53,16],hR:[54,2]});
POSE.standFwd=mod('stand',{eL:[64,33],hL:[79,33],eR:[65,34],hR:[80,34]});
POSE.standGob=mod('stand',{eL:[55,44],hL:[59,37],eR:[56,45],hR:[60,38]});
def('squatGob',[56,46,52,57,36,80,58,85,50,109,60,86,52,109,58,70,62,62,59,71,63,63]);
POSE.squatFwd=mod('squatGob',{eL:[66,57],hL:[81,57],eR:[67,58],hR:[82,58]});
POSE.squatFwd2=mod('squatFwd',{hd:[56,48],nk:[52,59],hp:[36,82]});
POSE.squatBack=mod('squatGob',{eL:[44,68],hL:[34,76],eR:[45,69],hR:[35,77]});
def('jumpTop',[50,6,50,17,50,47,50,71,48,95,53,71,51,95,58,4,64,-8,59,5,65,-7]);
POSE.jumpFwd=shift('jumpTop',18,0);
POSE.boxStart=shift('squatBack',-14,0);
POSE.onBox=shift('standFwd',22,-18);
def('hingeBot',[77,50,68,52,42,58,46,83,44,109,48,83,47,109,68,68,68,83,69,68,69,83]);
POSE.hingeTop=mod('stand',{eL:[51,46],hL:[53,62],eR:[52,46],hR:[54,62]});
POSE.swingBot=mod('hingeBot',{eL:[62,66],hL:[54,80],eR:[63,66],hR:[55,80]});
POSE.swingTop=mod('stand',{eL:[64,38],hL:[78,42],eR:[64,39],hR:[78,43]});
def('dlBot',[70,46,62,50,38,66,56,82,48,109,58,83,50,109,60,66,58,82,61,67,59,83]);
def('splitTop',[50,20,50,31,50,61,40,84,28,108,62,84,66,109,49,46,50,60,51,46,52,60]);
def('splitBot',[50,36,50,47,50,77,38,100,24,106,72,79,72,109,49,62,50,76,51,62,51,76]);
POSE.splitBotRot=mod('splitBot',{eL:[58,56],hL:[66,50],eR:[57,58],hR:[65,52]});
def('slTop',[50,20,50,31,50,61,50,85,50,109,47,85,43,104,50,46,51,61,51,46,52,61]);
def('slBot',[78,52,70,54,46,60,48,84,48,109,24,61,2,61,70,70,70,85,71,70,71,85]);
POSE.balance=mod('stand',{kR:[64,66],fR:[62,90],eL:[42,44],hL:[34,54],eR:[60,44],hR:[68,54]});
POSE.balance2=mod('balance',{hd:[51,20],eL:[41,43],hL:[32,52],eR:[61,45],hR:[70,56]});
def('plank',[84,82,75,88,46,92,28,98,10,104,29,98,11,105,75,106,90,106,76,106,91,106]);
POSE.plank2=mod('plank',{hp:[46,94],hd:[84,83]});
def('plankHi',[84,74,75,80,46,90,28,97,10,104,29,97,11,105,75,94,75,108,76,94,76,108]);
POSE.plankTap=mod('plankHi',{eR:[82,88],hR:[76,80]});
def('pushDown',[86,92,76,98,46,100,28,102,10,105,29,102,11,106,64,94,75,108,65,94,76,108]);
def('sideUp',[84,80,75,88,46,92,28,99,10,105,28,98,10,104,75,106,90,106,76,74,77,60]);
POSE.sideDown=mod('sideUp',{hp:[46,101],kL:[28,104],kR:[28,103]});
def('bridgeDn',[14,101,24,104,56,105,72,86,82,109,73,86,83,109,38,107,52,108,39,107,53,108]);
POSE.bridgeUp=mod('bridgeDn',{hp:[56,90],kL:[74,83],kR:[75,83]});
POSE.slBridgeDn=mod('bridgeDn',{kR:[70,82],fR:[92,78]});
POSE.slBridgeUp=mod('bridgeUp',{kR:[78,80],fR:[98,74]});
def('bugA',[14,99,24,102,56,103,58,82,74,82,59,82,75,82,27,86,29,72,28,86,30,72]);
POSE.bugB=mod('bugA',{kR:[78,98],fR:[99,100],eL:[12,96],hL:[0,94]});
def('quad',[80,68,71,76,42,76,42,104,22,106,43,104,23,107,71,92,71,107,72,92,72,107]);
POSE.birdExt=mod('quad',{eR:[86,72],hR:[100,70],kL:[22,76],fL:[2,74]});
POSE.cow=mod('quad',{hd:[82,62],hp:[42,78]});
POSE.cat=mod('quad',{hd:[73,86],nk:[70,72],hp:[42,72]});
POSE.threadIn=mod('quad',{eR:[62,98],hR:[48,104],hd:[70,88]});
POSE.threadOut=mod('quad',{eR:[72,62],hR:[72,46],hd:[78,66]});
def('halfKn',[52,40,52,51,50,80,36,107,18,108,70,80,70,109,52,66,56,80,53,66,57,80]);
POSE.halfKnReach=mod('halfKn',{hp:[56,82],nk:[55,52],hd:[55,41],kL:[40,107],eL:[53,37],hL:[51,22]});
def('n90',[50,58,50,69,50,100,28,96,18,106,72,100,74,108,40,82,34,96,60,82,66,96]);
POSE.n90lean=mod('n90',{hd:[62,62],nk:[58,72],eL:[64,84],hL:[72,98],eR:[68,86],hR:[80,100]});
def('bookA',[14,98,24,100,56,100,70,84,86,100,71,86,87,102,38,96,50,94,38,94,50,92]);
POSE.bookB=mod('bookA',{eR:[20,84],hR:[12,72],hd:[13,96]});
def('lowL',[74,62,66,68,44,82,26,106,8,108,68,84,70,109,66,86,66,107,67,86,67,107]);
POSE.lowLReach=mod('lowL',{eR:[70,52],hR:[74,36],hd:[72,58]});
// front-view rotation poses (athletic stance)
def('rotMidR',F(52,[60,44,68,54,62,46,70,56]));
def('rotMidL',F(48,[36,38,20,40,38,40,22,42]));
def('rotHighR',F(51,[60,26,72,14,62,28,74,16]));
def('rotHighL',F(49,[40,26,28,14,38,28,26,16]));
def('rotLowL',F(49,[42,48,32,62,44,50,34,63]));
def('addr',F(50,[46,48,50,64,54,48,51,64]));
def('halfBack',F(51,[58,42,70,46,60,44,71,48]));
def('finishThru',F(49,[38,36,30,26,40,38,31,27]));
def('skL',[40,28,40,39,40,66,38,88,34,109,50,86,58,102,30,52,22,62,50,52,56,62]);
POSE.skR=mirror('skL');
def('latL',[34,36,36,47,40,76,30,90,26,109,60,92,74,109,40,58,44,66,44,58,46,66]);
POSE.latR=mirror('latL');
def('pullA',FS([42,40,47,34,58,40,53,34]));
def('pullB',FS([34,34,18,32,66,34,82,32]));
def('pdA',FS([36,18,30,4,64,18,70,4]));
def('pdB',FS([34,42,38,28,66,42,62,28]));
def('armsOut',FS([34,32,18,32,66,32,82,32]));
def('armsOutUp',FS([36,24,24,14,64,24,76,14]));
def('hipsA',[50,20,50,31,46,61,42,85,41,109,52,85,55,109,38,46,44,60,62,46,56,60]);
def('hipsB',[50,20,50,31,54,61,46,85,45,109,58,85,59,109,38,46,44,60,62,46,56,60]);
def('clubShA',FS([38,40,30,30,62,40,70,30]));
def('clubShB',[52,20,52,31,50,61,45,85,43,109,55,85,57,109,46,40,42,30,60,38,64,29]);
POSE.swA=mod('stand',{kR:[64,77],fR:[80,94],eL:[62,40],hL:[74,42],eR:[62,41],hR:[74,43]});
POSE.swB=mod('swA',{kR:[40,84],fR:[30,104]});
def('rowDn',[78,46,70,50,40,56,44,82,42,109,48,82,46,109,76,66,80,80,70,66,70,82]);
POSE.rowUp=mod('rowDn',{eR:[58,46],hR:[64,60]});
def('ath',[54,22,52,33,48,62,54,84,50,109,56,85,53,109,64,36,78,38,65,37,79,39]);
POSE.bandRowB=mod('ath',{eL:[38,44],hL:[52,44],eR:[39,45],hR:[53,45]});
POSE.palA=mod('ath',{eL:[56,46],hL:[60,38],eR:[57,47],hR:[61,39]});
def('benchDn',[14,70,24,74,56,74,72,76,74,109,73,77,76,109,20,86,26,72,21,86,27,72]);
POSE.benchUp=mod('benchDn',{eL:[25,60],hL:[26,46],eR:[26,60],hR:[27,46]});
def('stepA',[44,20,44,31,44,61,44,85,44,109,56,72,60,92,44,46,45,60,45,46,46,60]);
def('stepB',[60,4,60,15,60,45,54,68,50,88,62,69,62,92,60,30,61,44,61,30,62,44]);
POSE.carryA=mod('stand',{kL:[44,85],fL:[38,109],kR:[56,85],fR:[62,109],eL:[49,46],hL:[50,62],eR:[51,46],hR:[52,62]});
POSE.carryB=mod('carryA',{kL:[56,85],fL:[62,109],kR:[44,85],fR:[38,109]});
def('slamBot',[62,50,58,56,38,72,54,86,48,109,56,86,50,109,70,72,76,90,71,72,77,90]);
def('proneA',[86,100,76,104,46,106,28,107,10,108,29,107,11,109,70,98,80,100,71,98,81,100]);
POSE.proneB=mod('proneA',{hd:[87,97],eL:[64,92],hL:[76,90],eR:[65,92],hR:[77,90]});

function toPose(a){const o={};J.forEach((k,i)=>o[k]=[a[i*2],a[i*2+1]]);return o}
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];

function figEls(p,props){
  const L=(a,b,c)=>({t:'line',c,a:{x1:p[a][0],y1:p[a][1],x2:p[b][0],y2:p[b][1]}});
  const els=[];
  const pre=[],post=[];
  (props||[]).forEach(pr=>{
    const [kind,arg]=pr.split('@');const n=arg?arg.split(',').map(Number):[];
    const hm=mid(p.hL,p.hR);
    if(kind==='band')pre.push({t:'line',c:'band',a:{x1:n[0],y1:n[1],x2:hm[0],y2:hm[1]}});
    if(kind==='cable'){pre.push({t:'line',c:'cable',a:{x1:n[0],y1:n[1],x2:hm[0],y2:hm[1]}});pre.push({t:'rect',c:'pulley',a:{x:n[0]-3,y:n[1]-3,width:6,height:6,rx:1.5}})}
    if(kind==='bench')pre.push({t:'rect',c:'furn',a:{x:n[0],y:n[1],width:n[2],height:5,rx:1.5}},{t:'line',c:'ground',a:{x1:n[0]+4,y1:n[1]+5,x2:n[0]+4,y2:110}},{t:'line',c:'ground',a:{x1:n[0]+n[2]-4,y1:n[1]+5,x2:n[0]+n[2]-4,y2:110}});
    if(kind==='box')pre.push({t:'rect',c:'furn',a:{x:n[0],y:n[1],width:n[2],height:n[3],rx:2}});
    if(kind==='bandH')post.push({t:'line',c:'band',a:{x1:p.hL[0],y1:p.hL[1],x2:p.hR[0],y2:p.hR[1]}});
    if(kind==='barH')post.push({t:'line',c:'bar2',a:{x1:p.hL[0]-5,y1:p.hL[1],x2:p.hR[0]+5,y2:p.hR[1]}});
    if(kind==='kb')post.push({t:'circle',c:'ball',a:{cx:hm[0],cy:hm[1]+3,r:4.5}});
    if(kind==='mb')post.push({t:'circle',c:'ball',a:{cx:hm[0],cy:hm[1],r:6.5}});
    if(kind==='bar')post.push({t:'circle',c:'plate',a:{cx:hm[0],cy:hm[1],r:9}});
    if(kind==='db'){post.push({t:'line',c:'wt',a:{x1:p.hL[0]-4,y1:p.hL[1],x2:p.hL[0]+4,y2:p.hL[1]}});post.push({t:'line',c:'wt',a:{x1:p.hR[0]-4,y1:p.hR[1],x2:p.hR[0]+4,y2:p.hR[1]}})}
    if(kind==='db1')post.push({t:'line',c:'wt',a:{x1:p.hR[0]-4,y1:p.hR[1],x2:p.hR[0]+4,y2:p.hR[1]}});
    if(kind==='club'){const dx=p.hR[0]-p.eR[0],dy=p.hR[1]-p.eR[1],l=Math.hypot(dx,dy)||1;post.push({t:'line',c:'club',a:{x1:p.hR[0],y1:p.hR[1],x2:p.hR[0]+dx/l*40,y2:p.hR[1]+dy/l*40}})}
    if(kind==='clubSh'){const dx=p.hR[0]-p.hL[0],dy=p.hR[1]-p.hL[1],l=Math.hypot(dx,dy)||1;post.push({t:'line',c:'club',a:{x1:p.hL[0]-dx/l*10,y1:p.hL[1]-dy/l*10,x2:p.hR[0]+dx/l*10,y2:p.hR[1]+dy/l*10}})}
  });
  els.push(...pre);
  els.push(L('hp','kL','limb bk'),L('kL','fL','limb bk'),L('nk','eL','limb bk'),L('eL','hL','limb bk'));
  els.push(L('nk','hp','torso'),L('nk','hd','torso'));
  els.push(L('hp','kR','limb'),L('kR','fR','limb'),L('nk','eR','limb'),L('eR','hR','limb'));
  els.push({t:'circle',c:'head',a:{cx:p.hd[0],cy:p.hd[1],r:6.5}});
  els.push(...post);
  return els;
}
function figureSVG(ex){
  const A=toPose(POSE[ex.poses[0]]),B=toPose(POSE[ex.poses[1]]);
  const ea=figEls(A,ex.prop),eb=figEls(B,ex.prop);
  const dur=ex.dur||2.6;
  let out='<svg class="fig" viewBox="-6 -14 112 128" xmlns="http://www.w3.org/2000/svg"><line class="ground" x1="-6" y1="110.5" x2="106" y2="110.5"/>';
  ea.forEach((e,i)=>{
    const f=eb[i];let attrs='',anims='';
    for(const k in e.a){
      const va=+e.a[k].toFixed(1),vb=+f.a[k].toFixed(1);
      attrs+=` ${k}="${va}"`;
      if(va!==vb)anims+=`<animate attributeName="${k}" values="${va};${vb};${va}" keyTimes="0;0.5;1" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1"/>`;
    }
    out+=`<${e.t} class="${e.c}"${attrs}>${anims}</${e.t}>`;
  });
  return out+'</svg>';
}

POSE.kneeOver=mod('halfKn',{hp:[56,79],nk:[58,50],hd:[58,39],kR:[79,81],eL:[58,65],hL:[64,78],eR:[59,65],hR:[65,78]});
POSE.wallTall=mod('stand',{eL:[56,42],hL:[52,34],eR:[57,43],hR:[53,35]});
POSE.wallTap=mod('hingeBot',{hp:[32,58],nk:[60,48],hd:[69,44],kL:[45,84],kR:[47,84],fL:[45,109],fR:[48,109],eL:[58,60],hL:[63,50],eR:[59,61],hR:[64,51]});

const CROSS={eL:[42,44],hL:[55,38],eR:[58,44],hR:[45,38]};
POSE.hipIsoA=mod('hipsA',CROSS);POSE.hipIsoB=mod('hipsB',CROSS);
// Body check: seated turn and hip rotation (from the front), overhead squat, toe touch
POSE.seatA=mod('hipsA',{hd:[50,26],nk:[50,37],hp:[50,72],kL:[44,82],fL:[44,109],kR:[56,82],fR:[56,109],eL:[36,50],hL:[31,41],eR:[64,50],hR:[69,41]});
POSE.seatB=mod('seatA',{eL:[44,50],hL:[42,43],eR:[55,50],hR:[58,39]});
POSE.seatHip=mod('seatA',{fR:[76,104],eL:[42,56],hL:[44,72],eR:[58,56],hR:[56,72]});
POSE.seatHip0=mod('seatHip',{fR:[56,109]});
POSE.ohTall=mod('stand',{eL:[49,14],hL:[50,-2],eR:[52,14],hR:[53,-2]});
POSE.ohSquat=mod('squatGob',{eL:[55,38],hL:[57,22],eR:[57,38],hR:[59,22]});
POSE.toeTouch=mod('stand',{hp:[42,58],nk:[62,74],hd:[66,84],kL:[45,84],kR:[47,84],eL:[60,89],hL:[56,104],eR:[62,89],hR:[58,104]});

/* ---------- exercise library ---------- */
const EX={};
function X(id,name,o){
  const e=Object.assign({id,name,req:['bw'],sets:3,reps:10,secs:0,side:false,rest:60,avoid:[],prop:[],dur:2.6,cues:[]},o);
  if(e.w===undefined)e.w=e.req.some(r=>['db','cable','mb','bar'].includes(r));
  EX[id]=e;
}
// Power
X('box_jump','Box jump',{req:['box'],reps:5,rest:75,poses:['boxStart','onBox'],prop:['box@56,91,34,19'],avoid:['knee'],dur:1.8,cues:['Stand about a foot back from the box.','Swing arms back, then throw them up as you jump.','Land soft and quiet. Step down, never jump down.'],yt:'box jump technique'});
X('jump_squat','Squat jump',{reps:5,rest:75,poses:['squatBack','jumpTop'],avoid:['knee'],dur:1.6,cues:['Quick dip, arms swing back.','Explode straight up, reach high.','Land soft with knees over toes, reset, repeat.'],yt:'squat jump form'});
X('broad_jump','Broad jump',{reps:5,rest:75,poses:['squatBack','jumpFwd'],avoid:['knee'],dur:1.6,cues:['Load the hips, swing the arms back.','Jump out as far as you can.','Stick the landing, walk back, reset.'],yt:'broad jump technique'});
X('skater','Skater bounds',{reps:6,side:true,rest:60,poses:['skL','skR'],avoid:['knee'],dur:1.8,cues:['Push hard off one leg and bound sideways.','Land on the other leg and hold it for a beat.','This is the same push you feel into your lead side.'],yt:'skater bounds exercise'});
X('mb_throw','Med ball rotational throw',{req:['mb'],reps:6,side:true,poses:['rotMidR','rotMidL'],prop:['mb'],avoid:['back'],dur:1.5,cues:['Stand side-on to a wall, ball by your back hip.','Load into the back leg, then fire the hips first.','Let the arms whip through and throw hard into the wall.'],yt:'medicine ball rotational throw golf'});
X('cable_chop','Cable woodchop',{req:['cable'],reps:8,side:true,poses:['rotHighR','rotLowL'],prop:['cable@94,2'],dur:1.8,cues:['Set the cable high, stand side-on.','Pull across your body, high to low, turning your hips.','Arms stay long. Control it back up.'],yt:'cable woodchop golf'});
X('band_chop','Band woodchop',{req:['band'],reps:10,side:true,poses:['rotHighR','rotLowL'],prop:['band@94,2'],dur:1.8,cues:['Anchor the band high (door or post).','Pull high to low across your body, turning the hips.','Fast down, slow on the way back.'],yt:'band woodchop exercise'});
X('db_chop','Dumbbell woodchop',{req:['db'],reps:10,side:true,poses:['rotHighR','rotLowL'],prop:['kb'],dur:1.8,cues:['Hold one dumbbell with both hands.','Start high over one shoulder, chop down to the opposite knee.','Turn through the hips and pivot the back foot.'],yt:'dumbbell woodchop'});
X('overspeed','Overspeed swings',{reps:8,side:true,rest:45,poses:['halfBack','finishThru'],prop:['club'],dur:1.3,cues:['Flip a driver upside down and hold it by the head.','Swing as fast as you can. Hear the whoosh past your lead foot.','Do the same count from your other side.'],yt:'overspeed training golf club upside down'});
X('kb_swing','Kettlebell swing',{req:['db'],reps:12,poses:['swingBot','swingTop'],prop:['kb'],avoid:['back'],dur:1.3,cues:['Hinge at the hips, it is not a squat.','Snap the hips forward to float the bell to chest height.','Arms are just ropes. The hips do the work.'],yt:'kettlebell swing form'});
X('mb_slam','Med ball slam',{req:['mb'],reps:8,poses:['standUp','slamBot'],prop:['mb'],avoid:['back','shoulder'],dur:1.3,cues:['Reach the ball high overhead, up on your toes.','Slam it down hard in front of your feet.','Pick it up with a hinge, not a rounded back.'],yt:'medicine ball slam'});
X('plyo_push','Explosive push-up',{reps:6,rest:75,poses:['pushDown','plankHi'],avoid:['shoulder','wrist'],dur:1.3,cues:['Lower under control.','Push up fast so your hands leave the floor (or just push fast).','Body stays in one straight line.'],yt:'explosive push up'});
X('landmine_rot','Landmine rotation',{req:['bar'],reps:8,side:true,poses:['rotHighR','rotHighL'],prop:['kb'],avoid:['back'],dur:2,cues:['Hold the end of the bar at arm\'s length.','Swing it in an arc from one hip to the other.','Pivot the feet and turn the hips, not just the arms.'],yt:'landmine rotation'});
X('band_punch','Band rotational punch',{req:['band'],reps:8,side:true,poses:['rotMidR','rotMidL'],prop:['band@-2,44'],dur:1.4,cues:['Anchor the band behind you at chest height.','Rotate the hips and punch across your body.','Fast out, slow back.'],yt:'band rotational punch'});
// Strength
X('trapbar_dl','Trap bar deadlift',{req:['bar'],reps:6,rest:120,poses:['dlBot','stand'],prop:['bar'],avoid:['back'],cues:['Stand in the middle of the bar, grab the handles.','Chest up, push the floor away.','Stand tall, squeeze glutes, lower with control.'],yt:'trap bar deadlift form'});
X('goblet_squat','Goblet squat',{req:['db'],reps:10,rest:75,poses:['standGob','squatGob'],prop:['kb'],cues:['Hold the weight at your chest.','Sit down between your heels, chest up.','Drive up through the whole foot.'],yt:'goblet squat form'});
X('bw_squat','Bodyweight squat',{reps:15,poses:['standFwd','squatFwd'],cues:['Feet shoulder width, arms out front.','Sit back and down as low as feels good.','Stand up tall and squeeze the glutes.'],yt:'bodyweight squat form'});
X('db_rdl','Dumbbell Romanian deadlift',{req:['db'],reps:10,rest:75,poses:['hingeTop','hingeBot'],prop:['db'],avoid:['back'],cues:['Soft knees, push the hips straight back.','Weights slide down your legs, back stays flat.','Feel the hamstrings, then drive the hips through.'],yt:'dumbbell romanian deadlift'});
X('split_db','Dumbbell split squat',{req:['db'],reps:8,side:true,rest:75,poses:['splitTop','splitBot'],prop:['db'],avoid:['knee'],cues:['Long stance, weights at your sides.','Drop the back knee straight down.','Push through the front heel.'],yt:'dumbbell split squat'});
X('db_dl','Dumbbell deadlift',{req:['db'],reps:8,rest:90,poses:['dlBot','stand'],prop:['db'],avoid:['back'],cues:['Dumbbells outside your feet, hips back, chest up.','Push the floor away and stand tall.','Lower with a flat back, weights close to your legs.'],yt:'dumbbell deadlift form'});
X('db_step_up','Dumbbell step-up',{req:['db'],reps:8,side:true,rest:75,poses:['stepA','stepB'],prop:['db','box@54,92,34,18'],avoid:['knee'],cues:['Dumbbells at your sides, use a sturdy bench or box.','Drive through the top foot only.','Lower slow and controlled.'],yt:'dumbbell step up'});
X('goblet_lat','Goblet lateral lunge',{req:['db'],reps:8,side:true,rest:60,poses:['latL','latR'],prop:['kb'],avoid:['knee'],dur:3,cues:['Hold a weight at your chest.','Step wide, sit back into that hip.','Push back to centre. Builds a stable lead side.'],yt:'goblet lateral lunge'});
X('split_squat','Split squat',{reps:10,side:true,poses:['splitTop','splitBot'],avoid:['knee'],cues:['Long stance, tall chest.','Drop the back knee toward the floor.','Push through the front heel to stand.'],yt:'split squat form'});
X('step_up','Step-up',{reps:8,side:true,poses:['stepA','stepB'],prop:['box@54,92,34,18'],avoid:['knee'],cues:['Use a sturdy bench, box or stair.','Drive through the top foot, do not push off the bottom one.','Lower slow.'],yt:'step up exercise form'});
X('lat_lunge','Lateral lunge',{reps:8,side:true,poses:['latL','latR'],avoid:['knee'],dur:3,cues:['Step wide to the side.','Sit back into that hip, other leg straight.','Push back to centre. Great for lead-side stability.'],yt:'lateral lunge form'});
X('db_bench','Dumbbell bench press',{req:['db','bench'],reps:10,rest:75,poses:['benchDn','benchUp'],prop:['db','bench@6,76,60'],avoid:['shoulder'],cues:['Lie on the bench, feet flat.','Lower to the sides of your chest.','Press up and slightly together.'],yt:'dumbbell bench press form'});
X('pushup','Push-up',{reps:10,poses:['plankHi','pushDown'],avoid:['wrist'],cues:['Hands under shoulders, body straight.','Lower your chest to just above the floor.','Knees down is fine to hit the reps.'],yt:'push up proper form'});
X('cable_row','Cable row',{req:['cable'],reps:10,poses:['ath','bandRowB'],prop:['cable@100,38'],cues:['Tall posture, slight bend in the knees.','Pull elbows back, squeeze shoulder blades.','Slow on the way out.'],yt:'standing cable row'});
X('db_row','One-arm dumbbell row',{req:['db'],reps:10,side:true,poses:['rowDn','rowUp'],prop:['db1','bench@64,80,34'],cues:['One hand and knee on a bench, back flat.','Pull the weight to your hip.','Lower it all the way down.'],yt:'one arm dumbbell row'});
X('band_row','Band row',{req:['band'],reps:12,poses:['ath','bandRowB'],prop:['band@100,38'],cues:['Anchor the band at chest height.','Pull elbows back, squeeze shoulder blades.','Slow on the way out.'],yt:'resistance band row'});
X('prone_w','Prone W raise',{reps:12,poses:['proneA','proneB'],cues:['Lie face down, arms in a W shape.','Lift elbows and hands off the floor.','Squeeze the shoulder blades, hold 2 sec.'],yt:'prone w raise'});
X('lat_pd','Lat pulldown',{req:['cable'],reps:10,poses:['pdA','pdB'],prop:['barH'],avoid:['shoulder'],cues:['Grip a bit wider than shoulders.','Pull the bar to your upper chest.','Control it back up.'],yt:'lat pulldown form'});
X('pull_apart','Band pull-apart',{req:['band'],reps:15,rest:45,poses:['pullA','pullB'],prop:['bandH'],cues:['Arms straight out in front.','Pull the band apart to your chest.','Squeeze the upper back, slow back in.'],yt:'band pull apart'});
X('farmer','Farmer carry',{req:['db'],secs:30,poses:['carryA','carryB'],prop:['db'],dur:1.2,cues:['Heavy weight in each hand.','Walk tall, shoulders down and back.','Short, quick steps.'],yt:'farmer carry'});
X('suitcase','Suitcase carry',{req:['db'],secs:30,side:true,poses:['carryA','carryB'],prop:['db1'],dur:1.2,cues:['Heavy weight in one hand only.','Do not lean. Stay perfectly tall.','Switch hands each set.'],yt:'suitcase carry'});
X('glute_bridge','Glute bridge',{reps:15,rest:45,poses:['bridgeDn','bridgeUp'],cues:['Lie on your back, knees bent.','Drive the hips up, squeeze the glutes.','Hold 1 sec at the top.'],yt:'glute bridge form'});
X('sl_bridge','Single-leg glute bridge',{reps:10,side:true,rest:45,poses:['slBridgeDn','slBridgeUp'],cues:['One foot down, other leg up.','Drive up through the heel.','Keep hips level, no tipping.'],yt:'single leg glute bridge'});
// Core and balance
X('dead_bug','Dead bug',{reps:8,side:true,rest:45,poses:['bugA','bugB'],dur:3.2,cues:['On your back, arms up, knees over hips.','Press your low back into the floor.','Reach the opposite arm and leg out slow, then switch.'],yt:'dead bug exercise'});
X('bird_dog','Bird dog',{reps:8,side:true,rest:45,poses:['quad','birdExt'],dur:3.2,cues:['Hands and knees, back flat.','Reach the opposite arm and leg out long.','Hold 2 sec. Do not let the hips twist.'],yt:'bird dog exercise'});
X('plank','Plank',{secs:30,rest:45,poses:['plank','plank2'],dur:3,cues:['Elbows under shoulders.','Squeeze glutes and brace like you are about to get punched.','Straight line from head to heels.'],yt:'plank proper form'});
X('side_plank','Side plank',{sets:2,secs:25,side:true,rest:30,poses:['sideDown','sideUp'],avoid:['shoulder'],dur:3,cues:['Elbow under shoulder, feet stacked.','Lift the hips into a straight line.','Knees down to make it easier.'],yt:'side plank form'});
X('pallof_cable','Cable Pallof press',{req:['cable'],reps:10,side:true,rest:45,poses:['palA','ath'],prop:['cable@-2,40'],cues:['Stand side-on to the cable, handle at your chest.','Press straight out and do not let it pull you around.','This is your anti-sway, stay-centred muscle.'],yt:'pallof press'});
X('pallof_band','Band Pallof press',{req:['band'],reps:10,side:true,rest:45,poses:['palA','ath'],prop:['band@-2,40'],cues:['Anchor the band at chest height, stand side-on.','Press straight out, hold 2 sec.','Do not let the band twist you.'],yt:'band pallof press'});
X('plank_tap','Plank shoulder taps',{reps:10,side:true,rest:45,poses:['plankHi','plankTap'],avoid:['wrist','shoulder'],dur:1.8,cues:['High plank, feet wide.','Tap the opposite shoulder.','Keep the hips dead still.'],yt:'plank shoulder taps'});
X('sl_balance','Single-leg balance, eyes closed',{sets:2,secs:30,side:true,rest:15,poses:['balance','balance2'],dur:2.4,cues:['Stand on one leg, soft knee.','Close your eyes once you are steady.','Hold onto something nearby if needed.'],yt:'single leg balance eyes closed'});
X('sl_rdl','Single-leg RDL',{reps:8,side:true,rest:45,poses:['slTop','slBot'],avoid:['back'],dur:3,cues:['Stand on one leg, soft knee.','Tip forward as the back leg reaches behind you.','Hips stay square to the floor.'],yt:'single leg rdl form'});
X('sl_rdl_db','Single-leg dumbbell RDL',{req:['db'],reps:8,side:true,poses:['slTop','slBot'],prop:['db1'],avoid:['back'],dur:3,cues:['Weight in the hand opposite the standing leg.','Tip forward, back leg reaches long.','Hips square, slow and controlled.'],yt:'single leg dumbbell rdl'});
// Mobility
X('cat_cow','Cat-cow',{sets:2,reps:8,rest:15,poses:['cow','cat'],dur:4,cues:['Hands and knees.','Breathe in, drop the belly, look up.','Breathe out, round the back, tuck the chin.'],yt:'cat cow stretch'});
X('open_book','Open book',{sets:2,reps:8,side:true,rest:15,poses:['bookA','bookB'],dur:4,cues:['Lie on your side, knees bent and stacked.','Open the top arm across to the other side.','Follow your hand with your eyes, breathe out.'],yt:'open book stretch thoracic'});
X('hip_9090','90/90 hip stretch',{sets:2,reps:6,side:true,rest:15,poses:['n90','n90lean'],dur:4,cues:['Sit with both knees bent at 90 degrees.','Sit tall and lean over the front shin.','Switch sides by rotating the knees over.'],yt:'90 90 hip stretch'});
X('hip_flexor','Half-kneeling hip flexor stretch',{sets:2,secs:30,side:true,rest:15,poses:['halfKn','halfKnReach'],dur:4,cues:['One knee down, other foot forward.','Squeeze the glute of the down leg and shift forward.','Reach the same-side arm up and over.'],yt:'half kneeling hip flexor stretch'});
X('worlds_greatest',"World's greatest stretch",{sets:2,reps:5,side:true,rest:15,poses:['lowL','lowLReach'],dur:4,cues:['Step into a deep lunge, hands on the floor.','Rotate and reach the inside arm to the sky.','Hold 2 sec, back down, repeat.'],yt:'worlds greatest stretch'});
X('thread_needle','Thread the needle',{sets:2,reps:8,side:true,rest:15,poses:['threadIn','threadOut'],dur:4,cues:['Hands and knees.','Slide one arm under your body, then open it to the sky.','Move from your mid-back, not the low back.'],yt:'thread the needle stretch'});
X('deep_squat','Deep squat hold',{sets:2,secs:30,rest:20,poses:['squatFwd','squatFwd2'],avoid:['knee'],dur:3,cues:['Sit into the deepest squat you can.','Hold onto a post or door frame if needed.','Push the knees out with the elbows.'],yt:'deep squat hold mobility'});
X('club_rot','Club rotations',{sets:2,reps:10,side:true,rest:15,poses:['clubShA','clubShB'],prop:['clubSh'],dur:2.6,cues:['Club across your shoulders, golf posture.','Turn back and through like a swing.','Keep the hips steady, let the chest turn.'],yt:'golf club shoulder rotation stretch'});
// Warmup
X('arm_circles','Arm circles',{sets:1,reps:10,per:'each way',rest:0,poses:['armsOut','armsOutUp'],dur:1.2,cues:['Arms straight out to the sides.','Small circles growing bigger.','Forward, then backward.'],yt:'arm circles warm up'});
X('leg_swings','Leg swings',{sets:1,reps:10,side:true,rest:0,poses:['swA','swB'],dur:1.4,cues:['Hold your cart or a club for balance.','Swing one leg front to back, relaxed.','Then side to side.'],yt:'leg swings warm up'});
X('hip_circles','Hip circles',{sets:1,reps:8,per:'each way',rest:0,poses:['hipsA','hipsB'],dur:1.6,cues:['Hands on hips, feet wide.','Draw big circles with your hips.','Both directions.'],yt:'hip circles warm up'});
X('lunge_rot','Lunge with rotation',{sets:1,reps:5,side:true,rest:0,poses:['splitTop','splitBotRot'],avoid:['knee'],dur:2.6,cues:['Step into a lunge.','Rotate your chest over the front leg.','Step through and switch.'],yt:'lunge with rotation warm up'});
X('half_swings','Half swings, building speed',{sets:1,reps:10,rest:0,poses:['addr','halfBack'],prop:['club'],dur:2,cues:['Start with a wedge, hip to hip.','Build speed a little every swing.','Smooth, not hard.'],yt:'golf warm up half swings'});
X('full_swings','Full swings at 80%',{sets:1,reps:6,rest:0,poses:['halfBack','finishThru'],prop:['club'],dur:2,cues:['Move up to a mid iron or driver.','Full turn, 80 percent effort.','Hold your finish each time.'],yt:'golf warm up routine before round'});

// Added for the swing-fix program and the body check
X('ankle_rock','Ankle rocks',{sets:2,reps:10,side:true,rest:15,poses:['halfKn','kneeOver'],dur:2.6,cues:['Half kneeling, front foot flat.','Drive the front knee over your toes, heel glued down.','Back up slowly. Hold a wall if you need to.'],yt:'half kneeling ankle mobility'});
X('wall_hinge','Wall hip hinge',{sets:2,reps:10,rest:20,poses:['wallTall','wallTap'],prop:['box@14,14,8,96'],dur:2.8,cues:['Stand a foot in front of a wall, soft knees.','Push your hips straight back until they tap the wall.','Chest stays long. This is your golf posture.'],yt:'wall hip hinge drill'});
X('hip_iso','Hips-only turns',{sets:2,reps:10,rest:20,poses:['hipIsoA','hipIsoB'],dur:1.8,cues:['Golf posture, arms crossed on your chest.','Turn just your belt buckle left and right.','Keep your chest facing the ball the whole time.'],yt:'golf hip dissociation pelvic rotation drill'});

/* ---------- programs ---------- */
const PROGRAMS={
  // Exercises come from the swing review and body check (see pickSwing in
  // fitness.js); the template only sets how many slots a day has.
  swing:{name:'Swing Fix',short:'Swing Fix',color:'#c8ff5c',blurb:'Built from your swing videos and body check. Trains what is holding your swing back.',tpl:[Array(8).fill([]),Array(8).fill([])]},
  power:{name:'Power & Speed',short:'Power',color:'#ff8a3d',blurb:'Jumps, throws and fast rotations to add clubhead speed.',tpl:[
    [['box_jump','jump_squat','glute_bridge'],['mb_throw','cable_chop','band_chop','db_chop','overspeed'],['trapbar_dl','db_dl','kb_swing','broad_jump','sl_bridge'],['mb_slam','plyo_push','band_punch','pushup'],['pallof_cable','pallof_band','dead_bug'],['sl_rdl_db','sl_rdl','bird_dog'],['overspeed']],
    [['skater','glute_bridge'],['overspeed'],['landmine_rot','band_punch','db_chop','cable_chop','band_chop'],['goblet_squat','kb_swing','broad_jump','sl_bridge'],['plyo_push','pushup'],['side_plank','plank'],['lat_lunge','sl_balance']]
  ]},
  core:{name:'Core & Balance',short:'Core',color:'#4fb8ff',blurb:'A stable base so your swing repeats. Anti-rotation, single-leg work and holds.',tpl:[
    [['goblet_squat','bw_squat'],['sl_rdl_db','sl_rdl','sl_bridge'],['pallof_cable','pallof_band','plank_tap','bird_dog'],['suitcase','sl_balance'],['dead_bug'],['side_plank','plank'],['bird_dog'],['plank']],
    [['trapbar_dl','db_dl','glute_bridge'],['goblet_lat','lat_lunge','sl_bridge'],['cable_chop','band_chop','db_chop','dead_bug'],['farmer','side_plank'],['sl_balance'],['bird_dog'],['plank_tap','plank'],['dead_bug']]
  ]},
  mobility:{name:'Flexibility & Mobility',short:'Mobility',color:'#b48cff',blurb:'Hips, mid-back and shoulders. A bigger, easier turn.',tpl:[
    [['cat_cow'],['open_book'],['hip_9090'],['hip_flexor'],['worlds_greatest'],['thread_needle'],['deep_squat','hip_9090'],['club_rot']],
    [['cat_cow'],['thread_needle'],['worlds_greatest'],['hip_9090'],['open_book'],['hip_flexor'],['club_rot'],['deep_squat','cat_cow']]
  ]},
  strength:{name:'Strength',short:'Strength',color:'#2fd66b',blurb:'Full-body strength so you feel as good on 18 as on 1.',tpl:[
    [['goblet_squat','bw_squat','glute_bridge'],['trapbar_dl','db_dl','sl_bridge'],['db_row','cable_row','band_row','prone_w'],['db_bench','pushup'],['split_db','split_squat','sl_bridge'],['farmer','side_plank'],['pallof_cable','pallof_band','dead_bug'],['pull_apart','prone_w']],
    [['trapbar_dl','db_dl','glute_bridge'],['goblet_squat','bw_squat'],['db_rdl','sl_rdl','sl_bridge'],['lat_pd','db_row','band_row','prone_w'],['db_step_up','step_up','glute_bridge'],['suitcase','bird_dog'],['pushup','db_bench'],['goblet_lat','lat_lunge']]
  ]},
  warmup:{name:'Pre-round Warmup',short:'Warmup',color:'#f5c84c',single:true,blurb:'10 minutes before you tee off. Bodyweight and a club, no setup.',tpl:[
    [['arm_circles'],['leg_swings'],['hip_circles'],['bw_squat'],['lunge_rot','hip_circles'],['club_rot'],['half_swings'],['full_swings']]
  ]}
};
const PROG_ORDER=['swing','power','core','mobility','strength','warmup'];
const WEEKS=6;
const ICONS={
  swing:'<circle cx="12" cy="12" r="9"/><path d="M8 15.5 15.5 8M15.5 8v4.5M15.5 8H11"/>',
  power:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  core:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  mobility:'<path d="M4 18c4-10 12-10 16 0"/><path d="M8 18c2-5 6-5 8 0"/>',
  strength:'<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  warmup:'<path d="M12 3v10"/><path d="M12 3l7 3-7 3"/><path d="M5 21c2-3 12-3 14 0"/>'
};
const icon=(pid,c)=>`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="${c||PROGRAMS[pid].color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[pid]}</svg>`;

// Pictures for the body-check tests that aren't also exercises.
const TEST_ART={
  seated:{poses:['seatA','seatB'],prop:['box@36,74,28,35','clubSh'],dur:3},
  hipturn:{poses:['seatHip0','seatHip'],prop:['box@36,74,28,35'],dur:3},
  squat:{poses:['ohTall','ohSquat'],prop:[],dur:3},
  toe:{poses:['stand','toeTouch'],prop:[],dur:3}
};

export { POSE, EX, TEST_ART, PROGRAMS, PROG_ORDER, WEEKS, icon, figureSVG };
