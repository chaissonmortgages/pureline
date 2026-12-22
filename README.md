# Pureline Golf: AI swing coach (PWA)

Film a swing, either down the line or face on. On-device pose tracking (MediaPipe) measures your angles and draws the swing plane, the spine and sway lines, and your hand path over the video. Those numbers become coaching, drills, a workout aimed at what is holding the swing back, and a weekly plan. Putting is the merged **Greenkeeper** app and workouts are the merged **Swing Fit** app, both under the Train tab.

## Run locally
```bash
cd server
npm install
node dev-server.mjs          # http://localhost:8422
```
To turn on the Claude coach, put `ANTHROPIC_API_KEY=sk-ant-...` in `server/.env` (this file is git-ignored). Without a key, the app falls back to its on-device rules coach. The Profile tab shows which coach is active.

**On your phone:** open `http://<PC-LAN-IP>:8422` on the same Wi-Fi, then use Share → Add to Home Screen. Record and upload work through the phone's native file picker.

## Layout
| Path | What |
|---|---|
| `js/pose.js` | MediaPipe Pose Landmarker (CDN). Two passes: a quick scan to find the swing, then frame-by-frame tracking of just the swing at the clip's native rate (up to 60 fps) so the downswing isn't skipped. |
| `js/analysis.js` | Keeps only the shot with the swing in it if the video cuts, then landmark cleanup (drops low-confidence points, impossible bone lengths and one-frame spikes, then fills and smooths), phase detection, metrics, faults, swing score |
| `js/drillart.js` | Cartoon drill animations: a rigged golfer posed by angles, output as looping SVG |
| `js/body.js` | Links each swing fault to the body parts behind it, runs the 8-test body check, and picks the matching exercises |
| `js/fitness.js`, `js/fitness-data.js` | Swing Fit, merged: workouts, player, 6-week programs, calendar, progress. Uses the same `sf_*` storage and backup file as the original, so a Swing Fit backup restores here. |
| `js/overlay.js` | Canvas drawing: plane lines, sway lines, skeleton, hand path, angle tags |
| `js/coach.js` | Calls `/api/coach`, with the on-device coach as a fallback |
| `js/drills.js` | Drill library (home and practice), workouts, the fault catalog, and the recommender |
| `js/plan.js` | Weekly schedule built from the profile, the latest faults, the fitness plan and the weakest putting range |
| `js/greenkeeper.js` | Greenkeeper putting app, wrapped as a module (its XP counts toward your Pureline level) |
| `server/coach.mjs` | The Claude call (Opus 5.5, structured JSON output). The prompt lives on the server. |
| `server/worker.mjs` | Cloudflare Worker for production |

## Tests
```bash
node --test test/analysis.test.mjs
```
Synthetic golfers with known faults, plus pose data tracked from a real slow-motion swing video (`test/real/`, from a CC0 clip on Wikimedia Commons).

## Hosting and updates
Same setup as the other phone apps: the code is on GitHub and Netlify publishes it (`netlify.toml` holds the build step). Only the app itself is published, not `server/` or `test/`. Each deploy stamps a build id into `sw.js`, and installed phones reload into the new version on their own. The phone's data belongs to the web address, so keep the same address.

On Android, open the link in Chrome, then menu (three dots) > Install app.

## Going public
1. Deploy the coach: in `server/`, run `npx wrangler secret put ANTHROPIC_API_KEY`, set `ALLOWED_ORIGIN` in `wrangler.toml`, then run `npx wrangler deploy`.
2. Host the static app (any HTTPS host). Set the default `coachUrl` in `js/store.js` to the Worker URL.
3. Before launch, add rate limiting on `/api/coach`, plus accounts and sync (data is localStorage-only today).

Measurements are estimates from 2D video and are not launch-monitor data. The app says so in the UI and in the coach prompt.
