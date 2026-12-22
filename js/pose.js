// On-device body tracking with MediaPipe Pose Landmarker. The video never
// leaves the phone — only the landmark numbers are used downstream.
//
// Fast-motion tracking: a golf downswing takes ~0.25s, so sampling the whole
// clip evenly leaves only 2–3 frames for it and the tracker loses the arms.
// We do two passes instead:
//   1. Scout: a quick, sparse pass over the clip to find where the swing is.
//   2. Swing pass: re-track just the swing window at the video's native frame
//      rate (up to 60 fps), so every downswing frame is seen.

const VER = '0.10.14';
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VER}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

export const MAX_SECONDS = 20;
const SCOUT_FRAMES = 120;     // sparse pass budget
const SWING_FRAMES = 240;     // dense pass budget
const MAX_FPS = 60;
const BEFORE_PEAK = 2.0;      // seconds of clip kept before peak hand speed
const AFTER_PEAK = 1.5;       // ...and after

let landmarker = null;
// MediaPipe VIDEO mode needs strictly increasing timestamps for the life of
// the landmarker, across passes and across separate analyses.
let clock = 0;

export async function loadPose() {
  if (landmarker) return landmarker;
  const vision = await import(`${CDN}/vision_bundle.mjs`);
  const fileset = await vision.FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  const opts = (delegate) => ({
    baseOptions: { modelAssetPath: MODEL, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.4,
    minPosePresenceConfidence: 0.4,
    minTrackingConfidence: 0.4
  });
  try {
    landmarker = await vision.PoseLandmarker.createFromOptions(fileset, opts('GPU'));
  } catch (e) {
    landmarker = await vision.PoseLandmarker.createFromOptions(fileset, opts('CPU'));
  }
  return landmarker;
}

// Seek and wait until the decoded frame is actually ready to read. Some
// browsers fire `seeked` before the new frame is painted, which would pair a
// stale image with the new timestamp.
function seek(video, t) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = () => { if (!finished) { finished = true; resolve(); } };
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      if (video.requestVideoFrameCallback) {
        video.requestVideoFrameCallback(() => finish());
        setTimeout(finish, 120);
      } else finish();
    };
    video.addEventListener('seeked', onSeeked);
    video.currentTime = t;
    setTimeout(() => { video.removeEventListener('seeked', onSeeked); finish(); }, 2500);
  });
}

export function loadVideo(video, file) {
  return new Promise((resolve, reject) => {
    if (video.src && video.src.startsWith('blob:')) URL.revokeObjectURL(video.src);
    video.src = URL.createObjectURL(file);
    video.muted = true;
    video.playsInline = true;
    video.onloadeddata = async () => {
      // iOS won't decode frames for seeking until playback has started once.
      try { await video.play(); video.pause(); } catch (e) { /* desktop is fine */ }
      resolve();
    };
    video.onerror = () => reject(new Error('That video format could not be opened. Try recording again in the app.'));
  });
}

// Estimate the clip's frame rate by watching a few presented frames.
async function nativeFps(video) {
  if (!video.requestVideoFrameCallback) return 30;
  const times = [];
  await new Promise((resolve) => {
    const tick = (now, meta) => {
      times.push(meta.mediaTime);
      if (times.length < 8) video.requestVideoFrameCallback(tick); else resolve();
    };
    video.requestVideoFrameCallback(tick);
    video.currentTime = 0;
    video.play().catch(resolve);
    setTimeout(resolve, 700);
  });
  video.pause();
  const diffs = times.slice(1).map((t, i) => t - times[i]).filter(d => d > 0.002);
  if (!diffs.length) return 30;
  const fps = 1 / Math.min(...diffs);
  return Math.max(24, Math.min(240, Math.round(fps)));
}

// Turn (yaw) of the shoulder and hip lines in 3D, in degrees. MediaPipe's
// world landmarks are metric and hip-centred, so this works from either camera
// angle, where the flat picture can only show how wide the shoulders look.
function turnAngles(world) {
  if (!world) return null;
  const yaw = (l, r) => Math.atan2(world[l].z - world[r].z, world[l].x - world[r].x) * 180 / Math.PI;
  return [yaw(11, 12), yaw(23, 24)];
}

// Box around the golfer over the scout pass, with room for the arms. The
// tracker shrinks every picture to a small square, so a golfer filmed from far
// away is only a few pixels tall unless we crop in first.
export function golferBox(frames, aspect) {
  const xs = [], ys = [];
  frames.forEach(f => f.p && f.p.forEach((q, j) => { if (q.v > 0.3 && (j === 0 || j > 10)) { xs.push(q.x / aspect); ys.push(q.y); } }));
  if (xs.length < 40) return null;
  const pct = (a, k) => a.sort((m, n) => m - n)[Math.round(k * (a.length - 1))];
  const x0 = pct(xs, 0.03), x1 = pct(xs, 0.97), y0 = pct(ys, 0.03), y1 = pct(ys, 0.97), h = y1 - y0;
  const w = Math.max(x1 - x0, h * 0.7 / aspect);
  const cx = (x0 + x1) / 2;
  const box = { x0: Math.max(0, cx - w / 2 - h * 0.35 / aspect), x1: Math.min(1, cx + w / 2 + h * 0.35 / aspect), y0: Math.max(0, y0 - h * 0.35), y1: Math.min(1, y1 + h * 0.15) };
  // Not worth it when the golfer already fills the frame.
  return (box.x1 - box.x0) * (box.y1 - box.y0) < 0.75 ? box : null;
}

const CROP_PX = 720;
let cropCanvas = null;
function cropFrame(video, b) {
  const sw = (b.x1 - b.x0) * video.videoWidth, sh = (b.y1 - b.y0) * video.videoHeight;
  const k = CROP_PX / Math.max(sw, sh);
  cropCanvas = cropCanvas || document.createElement('canvas');
  const W = Math.round(sw * k), H = Math.round(sh * k);
  if (cropCanvas.width !== W || cropCanvas.height !== H) { cropCanvas.width = W; cropCanvas.height = H; }
  cropCanvas.getContext('2d').drawImage(video, b.x0 * video.videoWidth, b.y0 * video.videoHeight, sw, sh, 0, 0, W, H);
  return cropCanvas;
}

async function track(video, lm, times, onEach, box = null) {
  const aspect = video.videoWidth / video.videoHeight;
  const out = [];
  clock += 1000; // gap so the tracker treats this pass as a new sequence
  let prevT = null;
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    await seek(video, t);
    clock += prevT == null ? 1 : Math.max(1, Math.round((t - prevT) * 1000));
    prevT = t;
    let res = null;
    try { res = lm.detectForVideo(box ? cropFrame(video, box) : video, clock); } catch (e) { res = null; }
    const pts = res && res.landmarks && res.landmarks[0];
    out.push({
      t,
      p: pts ? pts.map(q => ({ x: (box ? box.x0 + q.x * (box.x1 - box.x0) : q.x) * aspect, y: box ? box.y0 + q.y * (box.y1 - box.y0) : q.y, v: q.visibility ?? 1 })) : null,
      r: pts ? turnAngles(res.worldLandmarks && res.worldLandmarks[0]) : null
    });
    onEach && onEach(i + 1, times.length);
  }
  return out;
}

// Thrown when the clip has no golfer in it, or nobody swings.
export function noSwingError(why) {
  const e = new Error(why);
  e.noSwing = true;
  return e;
}
const seen = (frames) => frames.filter(f => f.p).length / Math.max(1, frames.length);
const NO_GOLFER = "We couldn't see a golfer in this video. Film your whole body, club and ball, about 10 feet away, in good light.";

const range = (a, b, fps) => {
  const n = Math.max(2, Math.floor((b - a) * fps) + 1);
  return Array.from({ length: n }, (_, i) => Math.min(b, a + i / fps));
};

// Find the swing in the sparse pass: when the hands peak in speed, and how
// long the hands took to come down. A slow-mo clip stretches time 2-8x, so the
// window we keep has to stretch with it or the backswing gets cut off.
export function findSwing(all) {
  // Once the golfer walks half out of the picture the tracker makes up the
  // rest, arms included. Only judge frames with the legs in shot, unless the
  // whole clip is framed that way.
  const whole = (p) => [23, 24, 25, 26, 27, 28].every(j => p[j].y < 1.01 && p[j].y > 0);
  const tracked = all.filter(f => f.p).length, inShot = all.filter(f => f.p && whole(f.p)).length;
  const frames = inShot > tracked * 0.4 ? all.map(f => f.p && !whole(f.p) ? { ...f, p: null } : f) : all;
  const H = frames.map(f => f.p ? { x: (f.p[15].x + f.p[16].x) / 2, y: (f.p[15].y + f.p[16].y) / 2 } : null);
  // Speed is measured from the hips and in body lengths, so walking toward the
  // camera after the shot, or a moving camera, doesn't look like a swing.
  const mid = (p, a, b) => ({ x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2 });
  const hip = frames.map(f => f.p ? mid(f.p, 23, 24) : null);
  const size = frames.map((f, i) => { if (!f.p) return null; const s = mid(f.p, 11, 12); return Math.hypot(s.x - hip[i].x, s.y - hip[i].y); });
  const sizes = size.filter(Boolean).sort((a, b) => a - b), usual = sizes[sizes.length >> 1] || 0.2;
  const sp = H.map((h, i) => {
    const g = H[i - 1]; if (!i || !h || !g) return 0;
    const d = Math.hypot((h.x - hip[i].x) - (g.x - hip[i - 1].x), (h.y - hip[i].y) - (g.y - hip[i - 1].y));
    return d / Math.max(usual * 0.6, (size[i] + size[i - 1]) / 2) / (frames[i].t - frames[i - 1].t);
  });
  // median of 3 ignores one-frame glitches
  const med = sp.map((_, i) => [sp[i - 1] ?? 0, sp[i], sp[i + 1] ?? 0].sort((a, b) => a - b)[1]);
  const best = Math.max(...med);
  if (!(best > 0)) return null;
  // Practice swings come first: take the last burst that is nearly as fast.
  let pi = med.indexOf(best);
  for (let i = pi + 1; i < med.length; i++) if (med[i] >= best * 0.9 && frames[i].t - frames[pi].t > 2.5) pi = i;
  // Walk back to the top of the backswing: hands stop getting higher.
  let ti = pi, low = pi;
  for (let i = pi; i >= 0; i--) {
    if (!H[i]) continue;
    if (H[i].y < (H[ti]?.y ?? Infinity)) { ti = i; low = i; }
    else if (H[i].y > H[ti].y + 0.3 * (size[pi] || usual) && low - i > 1) break;
  }
  const down = Math.max(0.2, frames[pi].t - frames[ti].t);
  return { t: frames[pi].t, stretch: Math.max(1, Math.min(8, down / 0.35)) };
}

/**
 * Track the swing. Returns { frames, aspect, duration, fps, truncated }.
 * onProgress gets 0..1. `from` is where to start in a clip that is longer than
 * we can track in one go.
 */
export async function extractPose(video, onProgress, from = 0) {
  const lm = await loadPose();
  if (!video.duration || !isFinite(video.duration)) throw new Error('Could not read the video length.');
  const end = Math.min(video.duration, from + MAX_SECONDS) - 0.01, duration = end - from;
  const aspect = video.videoWidth / video.videoHeight;
  const vfps = await nativeFps(video);
  const denseFps = Math.min(vfps, MAX_FPS);

  let win = [from, end];
  const longClip = duration > (BEFORE_PEAK + AFTER_PEAK) * 1.15;
  const scoutFps = Math.min(longClip ? 12 : 6, SCOUT_FRAMES / duration);
  const scout = await track(video, lm, range(from, end, scoutFps), (i, n) => onProgress && onProgress(0.3 * i / n));
  if (longClip) {
    // Bail out early rather than dense-tracking a clip with nobody in it.
    if (seen(scout) < 0.2) throw noSwingError(NO_GOLFER);
    const sw = findSwing(scout);
    if (sw) win = [Math.max(from, sw.t - BEFORE_PEAK * sw.stretch), Math.min(end, sw.t + AFTER_PEAK * sw.stretch)];
  }
  // Frame the golfer as they are during the swing, not walking off after it.
  const near = scout.filter(f => f.t >= win[0] - 0.2 && f.t <= win[1] + 0.2);
  const box = golferBox(near, aspect) || (near.length < 4 ? golferBox(scout, aspect) : null);
  const fps = Math.min(denseFps, SWING_FRAMES / Math.max(0.5, win[1] - win[0]));
  const frames = await track(video, lm, range(win[0], win[1], fps), (i, n) => onProgress && onProgress(0.3 + 0.7 * i / n), box);
  if (seen(frames) < 0.25) throw noSwingError(NO_GOLFER);
  return { frames, aspect, duration, window: win, scout, fps: Math.round(fps), videoFps: vfps, truncated: video.duration > end + 0.1 };
}

/* ---------------- sound of impact ---------------- */

const MAX_AUDIO_BYTES = 120e6;

// The club hitting the ball is a sharp click, far more exact than guessing
// impact from blurry hands. Returns candidate times (s) inside the window,
// loudest onset first, or [] when there is no usable sound.
export async function impactSounds(file, [from, to]) {
  const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!AC || !file || file.size > MAX_AUDIO_BYTES) return [];
  try {
    const buf = await new AC(1, 1, 44100).decodeAudioData(await file.arrayBuffer());
    return clicks(buf.getChannelData(0), buf.sampleRate, from, to);
  } catch (e) { return []; }   // no audio track, or a codec we can't decode
}

export function clicks(x, rate, from, to) {
  const hop = Math.round(rate * 0.002);
  const a = Math.max(1, Math.floor(from * rate)), b = Math.min(x.length, Math.floor(to * rate));
  // Energy of the first difference: favours clicks over wind and voices.
  const E = [];
  for (let i = a; i + hop < b; i += hop) {
    let s = 0;
    for (let k = i; k < i + hop; k++) { const d = x[k] - x[k - 1]; s += d * d; }
    E.push(s);
  }
  if (E.length < 40) return [];
  const floor = E.slice().sort((m, n) => m - n)[E.length >> 1] || 1e-12;
  const out = [];
  for (let i = 10; i < E.length - 1; i++) {
    let before = 0;
    for (let k = i - 10; k < i - 1; k++) before = Math.max(before, E[k]);
    if (E[i] > floor * 40 && E[i] > before * 6) { out.push({ t: (a + i * hop) / rate, e: E[i] }); i += 15; }
  }
  return out.sort((m, n) => n.e - m.e).slice(0, 8).map(o => o.t);
}
