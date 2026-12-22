// Drill library, fault catalog, and recommendation logic.
// `fixes` tags link drills to swing faults (from video review) and to
// profile tags (shot shape / biggest weakness from onboarding).

export const CATEGORIES = [
  { key: 'foryou',   label: 'For You' },
  { key: 'driver',   label: 'Driver' },
  { key: 'irons',    label: 'Irons' },
  { key: 'wedges',   label: 'Wedges' },
  { key: 'chipping', label: 'Chipping' },
  { key: 'putting',  label: 'Putting' },
  { key: 'swing',    label: 'Swing' }
];

export const CAT_COLOR = {
  swing: 'lime', driver: 'blue', irons: 'purple', wedges: 'orange',
  chipping: 'gold', putting: 'turf'
};

/* ------------------------------------------------------------------ */
/* Fault catalog                                                       */
/* ------------------------------------------------------------------ */

export const FAULTS = {
  sway: {
    title: 'Hip sway off the ball',
    what: 'Your hips slide away from the target in the backswing instead of turning.',
    why: 'Sliding moves the low point of your swing around, which makes contact unpredictable (fat and thin shots) and robs you of rotational power.',
    feel: 'Feel your trail hip turn behind you, like closing a car door with your back pocket. Pressure stays on the inside of your trail foot.',
    flight: 'Fat/thin contact, weak pushes'
  },
  hang_back: {
    title: 'Hanging back at impact',
    what: 'Your weight and hips stay on your trail side through impact.',
    why: 'If pressure does not get to your lead side, the club bottoms out behind the ball, which causes fat shots, thin shots and flips.',
    feel: 'Start the downswing by bumping your lead hip toward the target. Finish with roughly 90% of your weight on your lead foot and your trail toe on the ground.',
    flight: 'Fat/thin, high weak shots, hooks from flipping'
  },
  head_move: {
    title: 'Too much head movement',
    what: 'Your head drifts noticeably during the backswing.',
    why: 'Your head is the anchor for the swing arc. When it moves a lot, the bottom of the swing moves with it.',
    feel: 'Feel like you swing around a post through your spine. Keep your eyes fixed on the back of the ball until after impact.',
    flight: 'Inconsistent strike'
  },
  lunge: {
    title: 'Lunging toward the target',
    what: 'Your head and upper body move ahead of the ball on the downswing.',
    why: 'Getting ahead steepens the attack angle and opens the face, which leads to pulls, slices and thin shots.',
    feel: 'Keep your head behind the ball at impact while your hips move forward. Picture a slight "K" shape at impact.',
    flight: 'Pulls, slices, low thin shots'
  },
  short_turn: {
    title: 'Limited shoulder turn',
    what: 'Your shoulders stop turning well short of a full backswing.',
    why: 'A short turn costs speed and usually makes the arms take over, which leads to an over-the-top move.',
    feel: 'Turn your lead shoulder under your chin and point your back at the target. Let your lead heel lift a little if you need to.',
    flight: 'Loss of distance, over the top'
  },
  bent_lead_arm: {
    title: 'Collapsing lead arm',
    what: 'Your lead arm bends a lot at the top of the swing.',
    why: 'A collapsed lead arm shrinks the swing arc, which costs width, speed and consistency.',
    feel: 'Push your hands away from your chest in the backswing to keep it wide. The arm should be extended, not locked.',
    flight: 'Inconsistent distance, thin shots'
  },
  tempo_rushed: {
    title: 'Rushed backswing',
    what: 'Your backswing is too quick compared with your downswing.',
    why: 'Most tour players swing at about a 3:1 ratio (backswing 3 counts, downswing 1). Rushing the top throws off sequencing.',
    feel: 'Count "one-two-three" on the way back and "four" through the ball. Feel a smooth change of direction.',
    flight: 'Over the top, inconsistent'
  },
  tempo_slow: {
    title: 'Decelerating downswing',
    what: 'Your downswing is slow compared with your backswing.',
    why: 'Steering the club down kills speed and lets the clubface wander.',
    feel: 'Let the club fall from the top and swish past the ball. Make the loudest swoosh happen in front of you.',
    flight: 'Short, weak shots'
  },
  posture: {
    title: 'Setup posture',
    what: 'Your spine angle at address is outside the normal range.',
    why: 'Posture sets the plane. Standing too tall flattens the swing, and bending too far makes it steep and tough on your back.',
    feel: 'Hinge from the hips with your back flat until your arms hang straight down from your shoulders.',
    flight: 'Plane and contact issues'
  },
  early_ext: {
    title: 'Early extension',
    what: 'Your hips thrust toward the ball through impact.',
    why: 'This is one of the most common amateur faults. It leaves no room for the arms, which causes blocks, hooks and shanks.',
    feel: 'Keep your backside "on the wall" through impact, and feel your belt buckle rotate rather than push toward the ball.',
    flight: 'Blocks, hooks, toe and heel strikes'
  },
  lose_posture: {
    title: 'Standing up through impact',
    what: 'Your spine gets more upright between address and impact.',
    why: 'Losing your posture moves the low point, so you catch the ball thin or have to flip your hands to save it.',
    feel: 'Keep your chest over the ball through impact. Feel your head stay at the same height until your hands pass your trail thigh.',
    flight: 'Thin shots, blocks'
  },
  knee_flex: {
    title: 'Knee flex at setup',
    what: 'Your knee bend is outside the athletic range.',
    why: 'Straight legs restrict hip turn, and too much squat makes it hard to rotate and stay balanced.',
    feel: 'Use soft, athletic knees, like a shortstop waiting for the ball, with your weight in the balls of your feet.',
    flight: 'Balance and contact'
  },
  head_height: {
    title: 'Head height changes',
    what: 'Your head rises or dips noticeably in the backswing.',
    why: 'Changing height in the backswing has to be undone in the downswing, and the timing rarely works out.',
    feel: 'Keep your eye line level, as if a book were balanced on your head.',
    flight: 'Fat/thin'
  },
  over_top: {
    title: 'Over the top',
    what: 'From the top, your hands and club move out toward the ball (above the shoulder plane line).',
    why: 'This makes an out-to-in path, which is the classic cause of slices and pulls.',
    feel: 'Start down by dropping your trail elbow toward your trail hip pocket, with your back still facing the target for a split second.',
    flight: 'Slice, pull'
  },
  too_inside: {
    title: 'Stuck / too far inside',
    what: 'Your hands drop well under the shaft plane coming down.',
    why: 'An extreme in-to-out path leads to blocks and snap hooks.',
    feel: 'Feel your chest keep turning through impact and your hands stay in front of your body.',
    flight: 'Blocks, hooks'
  },
  steep_top: {
    title: 'Steep at the top',
    what: 'Your hands finish the backswing above the shoulder plane.',
    why: 'A steep top makes it harder to shallow the club, so you are more likely to come over the top and take deep divots.',
    feel: 'Feel the backswing go more "around" you, with your lead arm across your chest rather than straight up.',
    flight: 'Deep divots, pulls'
  },
  flat_top: {
    title: 'Flat at the top',
    what: 'Your hands finish the backswing below the shaft plane, behind you.',
    why: 'A flat, laid-off top often leads to a loop over the top or blocks.',
    feel: 'Feel your hands go "up" more, with your lead arm matching your shoulder plane at the top.',
    flight: 'Blocks or over-the-top loop'
  },
  arms_first: {
    title: 'Arms starting the downswing',
    what: 'Your arms hit their top speed before your chest does, so they are racing ahead of your body.',
    why: 'Good swings pass speed along in order: hips, chest, arms, club. When the arms go first you lose speed and the club tends to get thrown outside the line.',
    feel: 'At the top, feel your hands wait while your belt buckle starts to turn. Your arms are along for the ride until your hands reach hip height.',
    flight: 'Lost distance, pulls and slices'
  },
  tight_hips: {
    title: 'Restricted hip turn',
    what: 'Your hips barely turn in the backswing.',
    why: 'Without some hip turn your chest runs out of room, so the arms lift or the lower back takes the strain.',
    feel: 'Let your lead knee drift in and your trail pocket turn behind you. Your trail leg can straighten a little.',
    flight: 'Lost distance, steep contact'
  },
  no_separation: {
    title: 'Hips and chest turning together',
    what: 'Your chest and hips turn back by nearly the same amount, so there is little stretch between them.',
    why: 'That stretch is stored speed. Without it the downswing has to be muscled with the arms.',
    feel: 'Keep your belt buckle pointing closer to the ball while your lead shoulder reaches your chin.',
    flight: 'Lost distance'
  },
  reverse_spine: {
    title: 'Leaning toward the target at the top',
    what: 'Your upper body tips toward the target at the top of the backswing.',
    why: 'It leaves your weight on the wrong foot, leads to hanging back, and puts extra load on your lower back.',
    feel: 'Turn your chest over your trail leg. At the top, your head is behind the ball and your spine leans slightly away from the target.',
    flight: 'Slices, fat and thin contact'
  },
  flip: {
    title: 'Hands behind at impact',
    what: 'Your hands are behind where they started when the club reaches the ball.',
    why: 'The clubhead passes your hands too early, which adds loft and moves the low point behind the ball.',
    feel: 'Feel the grip end reach the target side of the ball first, with your lead wrist flat and your chest still turning.',
    flight: 'High weak shots, thin and fat contact'
  },
  chicken_wing: {
    title: 'Lead arm folding after impact',
    what: 'Your lead elbow bends and pulls away from your body just after the ball.',
    why: 'It usually means your body stopped turning, so the arms have nowhere to go. It costs speed and leaves the face open.',
    feel: 'Keep your chest turning and let both arms stretch out toward the target until your hands reach chest height.',
    flight: 'Weak slices, thin shots'
  },
  off_balance: {
    title: 'Falling back in the finish',
    what: 'You finish with your hips well behind your lead foot.',
    why: 'If you cannot hold your finish, your weight never got to your lead side and your strike point moves around.',
    feel: 'Finish tall with your belt buckle facing the target and your trail toe just resting. Hold it until the ball lands.',
    flight: 'Fat and thin contact, inconsistent direction'
  },
  poor_tilt: {
    title: 'Shoulder tilt at setup',
    what: 'Your trail shoulder is not set slightly lower than your lead shoulder.',
    why: 'A little tilt away from the target presets an inside path and better launch, especially with the driver.',
    feel: 'Set up with your trail hand lower on the grip so your trail shoulder sits below your lead shoulder.',
    flight: 'Slice, low launch'
  }
};

/* ------------------------------------------------------------------ */
/* Drill library                                                       */
/* ------------------------------------------------------------------ */

// unit: reps | balls | sec | min
export const DRILLS = [
  // ---------------- SWING (fault fixers) ----------------
  { id: 'wall-butt', name: 'Wall Butt Drill', cat: 'swing', where: 'home', fixes: ['early_ext', 'lose_posture', 'posture'], sets: 3, reps: 10, unit: 'reps', mins: 8, equip: 'A wall, any club or none',
    steps: ['Take your setup with your backside lightly touching a wall.', 'Make slow backswings and keep your trail glute on the wall.', 'In the downswing, keep your lead glute moving back onto the wall.', 'Hold your finish for 2 seconds and check you are still touching.'],
    feel: 'Your backside stays on the wall the whole swing, and your belt buckle rotates instead of pushing toward the ball.' },
  { id: 'chair-hips', name: 'Chair Behind Hips', cat: 'swing', where: 'practice', fixes: ['early_ext', 'lose_posture'], sets: 3, reps: 8, unit: 'balls', mins: 12, equip: 'Chair, bag or alignment stick',
    steps: ['Put a chair or your bag just behind your backside at address.', 'Hit half shots and keep contact with the object through impact.', 'Build up to three-quarter swings once you stay in contact.'],
    feel: 'You turn "into" the chair instead of standing up away from it.' },
  { id: 'sway-stick', name: 'Sway Stopper', cat: 'swing', where: 'home', fixes: ['sway', 'head_move', 'reverse_spine', 'tight_hips'], sets: 3, reps: 10, unit: 'reps', mins: 7, equip: 'Alignment stick, umbrella, or a door frame',
    steps: ['Stand with your trail hip about 2 inches from a stick or door frame.', 'Make backswings without bumping it.', 'Load into the inside of your trail foot, not the outside.'],
    feel: 'Your trail hip turns back and away, but never slides into the stick.' },
  { id: 'head-shadow', name: 'Still Head Drill', cat: 'swing', where: 'practice', fixes: ['head_move', 'lunge', 'head_height', 'reverse_spine'], sets: 2, reps: 10, unit: 'balls', mins: 10, equip: 'Sun behind you, or a friend holding a club on your head',
    steps: ['Set up so your head shadow sits on a tee or ball marker.', 'Hit shots while keeping the shadow within a ball-width of the marker.', 'Indoors, have a friend lightly rest a club grip on your head instead.'],
    feel: 'Your head is the hub of a wheel and everything spins around it.' },
  { id: 'pump', name: 'Pump Drill', cat: 'swing', where: 'practice', fixes: ['over_top', 'tempo_rushed', 'slice', 'arms_first'], sets: 3, reps: 5, unit: 'balls', mins: 10, equip: 'Mid iron',
    steps: ['Swing to the top and stop.', 'Pump down to hip height with your trail elbow dropping in front of your trail hip, then go back to the top.', 'Pump twice, then swing through and hit.'],
    feel: 'The club drops behind your hands and your trail elbow leads the downswing.' },
  { id: 'headcover-gate', name: 'Headcover Blocker', cat: 'swing', where: 'practice', fixes: ['over_top', 'slice', 'steep_top'], sets: 4, reps: 5, unit: 'balls', mins: 12, equip: 'Headcover',
    steps: ['Put a headcover 4 inches outside the ball and 4 inches behind it.', 'Hit shots without touching the headcover.', 'An over-the-top swing hits it, so swing from the inside.'],
    feel: 'You swing "out to right field" (for a righty) from inside the line.' },
  { id: 'towel-arms', name: 'Towel Under Arms', cat: 'swing', where: 'home', fixes: ['bent_lead_arm', 'over_top', 'consistency', 'chicken_wing'], sets: 3, reps: 10, unit: 'reps', mins: 8, equip: 'Hand towel',
    steps: ['Tuck a towel under both armpits.', 'Make half swings (9 to 3 o\'clock) without dropping the towel.', 'Turn your chest to move the club, not your arms.'],
    feel: 'Your arms and chest move together as one unit.' },
  { id: 'lead-arm-only', name: 'Lead Arm Swings', cat: 'swing', where: 'practice', fixes: ['bent_lead_arm', 'thin_fat', 'chicken_wing'], sets: 3, reps: 8, unit: 'balls', mins: 10, equip: 'Wedge or short iron, tee the ball',
    steps: ['Grip down and hold the club in your lead hand only.', 'Make half swings with your lead arm extended.', 'Brush the turf just after the ball.'],
    feel: 'Your lead arm stays long and the club swings like a pendulum off your shoulder.' },
  { id: 'step-through', name: 'Step Drill', cat: 'swing', where: 'practice', fixes: ['hang_back', 'short_turn', 'tempo_slow', 'arms_first', 'off_balance', 'no_separation'], sets: 3, reps: 6, unit: 'balls', mins: 10, equip: 'Mid iron',
    steps: ['Start with your feet together.', 'As you swing back, step your lead foot toward the target.', 'Plant it and swing through. The step starts the downswing.'],
    feel: 'The ground starts the downswing: lead foot plants, then hips, chest, arms.' },
  { id: 'feet-together', name: 'Feet Together', cat: 'swing', where: 'practice', fixes: ['sway', 'consistency', 'thin_fat', 'off_balance'], sets: 2, reps: 10, unit: 'balls', mins: 10, equip: 'Short iron',
    steps: ['Set your feet touching.', 'Make three-quarter swings at 70% speed.', 'Hold a balanced finish for 3 seconds.'],
    feel: 'You can only rotate, not slide, or you lose your balance.' },
  { id: 'cross-arm-turn', name: 'Cross-Arm Turns', cat: 'swing', where: 'home', fixes: ['short_turn', 'sway', 'tight_hips', 'no_separation'], sets: 3, reps: 12, unit: 'reps', mins: 6, equip: 'Club across chest',
    steps: ['Hold a club across your chest in golf posture.', 'Turn back until the shaft points at the ball.', 'Turn through until it points at the target line again.'],
    feel: 'Your lead shoulder goes under your chin, and your back faces the target.' },
  { id: 'tempo-321', name: '3:1 Tempo Trainer', cat: 'swing', where: 'home', fixes: ['tempo_rushed', 'tempo_slow', 'consistency'], sets: 3, reps: 10, unit: 'reps', mins: 8, equip: 'Phone (built-in beeps)', tool: 'tempo',
    steps: ['Start the beeps below.', 'Start the takeaway on beep 1, reach the top on beep 2, and hit impact on beep 3.', 'Make practice swings first, then hit balls on the range.'],
    feel: 'Smooth and unhurried going back, then a quick swoosh through.' },
  { id: 'pause-top', name: 'Pause at the Top', cat: 'swing', where: 'practice', fixes: ['tempo_rushed', 'over_top', 'arms_first'], sets: 3, reps: 5, unit: 'balls', mins: 8, equip: 'Mid iron',
    steps: ['Swing to the top and hold for a full one-second count.', 'Start down with your lower body, not your arms.', 'Hit at 75% speed.'],
    feel: 'A calm top, then a downswing that starts from the ground up.' },
  { id: 'plane-stick', name: 'Plane Stick Drill', cat: 'swing', where: 'practice', fixes: ['steep_top', 'flat_top', 'over_top', 'too_inside'], sets: 3, reps: 6, unit: 'balls', mins: 12, equip: 'Alignment stick',
    steps: ['Push a stick into the ground behind the ball, angled along your shaft at address.', 'Take the club back and down under the stick.', 'Brush under it on the way down. Never go over it.'],
    feel: 'The club travels on the "tilted wheel" of the stick.' },
  { id: 'mirror-top', name: 'Mirror Checkpoints', cat: 'swing', where: 'home', fixes: ['steep_top', 'flat_top', 'bent_lead_arm', 'posture'], sets: 5, reps: 5, unit: 'sec', mins: 5, equip: 'Mirror or phone camera',
    steps: ['Hold address, check posture, and hold for 5 seconds.', 'Hold the top position. Your lead arm should match your shoulder line.', 'Hold impact: hips open, hands ahead.'],
    feel: 'You learn what "correct" feels like with your eyes closed.' },
  { id: 'posture-hinge', name: 'Hip Hinge Setup', cat: 'swing', where: 'home', fixes: ['posture', 'knee_flex', 'lose_posture'], sets: 2, reps: 10, unit: 'reps', mins: 5, equip: 'Club along your spine',
    steps: ['Hold a club along your spine so it touches your head, upper back and tailbone.', 'Hinge from your hips with all three touching.', 'Soften your knees and let your arms hang.'],
    feel: 'Your back stays flat like a tabletop and your weight is in the balls of your feet.' },
  { id: 'lead-hip-bump', name: 'Lead Hip Bump', cat: 'swing', where: 'home', fixes: ['hang_back', 'thin_fat', 'arms_first', 'flip', 'off_balance'], sets: 3, reps: 10, unit: 'reps', mins: 6, equip: 'Wall on your lead side',
    steps: ['Stand with your lead hip 4 inches from a wall.', 'Swing to the top, then start down by bumping your lead hip into the wall.', 'Then rotate to a full finish.'],
    feel: 'Your hips go toward the target first, then turn.' },
  { id: 'baseball-swing', name: 'Baseball Swings', cat: 'swing', where: 'practice', fixes: ['over_top', 'slice', 'short_turn', 'chicken_wing', 'no_separation'], sets: 2, reps: 8, unit: 'reps', mins: 6, equip: 'Any club',
    steps: ['Stand upright and swing the club around you at chest height, like a baseball bat.', 'Tilt forward a little more each swing until you are in golf posture.', 'Hit a ball, keeping the same around-the-body feel.'],
    feel: 'The club swings around you from the inside, and your forearms rotate through.' },
  { id: 'split-hand', name: 'Split-Hand Release', cat: 'swing', where: 'home', fixes: ['slice', 'hang_back', 'chicken_wing', 'flip'], sets: 3, reps: 10, unit: 'reps', mins: 6, equip: 'Any club',
    steps: ['Grip with your hands 4 inches apart.', 'Make waist-high swings back and through.', 'Let your trail hand roll over your lead hand after impact.'],
    feel: 'The toe of the club points up at waist height on both sides.' },
  { id: 'toe-up', name: 'Toe-Up to Toe-Up', cat: 'swing', where: 'practice', fixes: ['slice', 'hook', 'consistency'], sets: 3, reps: 8, unit: 'balls', mins: 10, equip: 'Mid iron',
    steps: ['Swing to waist height. The toe points to the sky.', 'Swing through to waist height. The toe points to the sky again.', 'Hit small shots and watch the start line.'],
    feel: 'Square face control from rotation, with no flipping.' },
  { id: 'grip-check', name: 'Grip Check', cat: 'swing', where: 'home', fixes: ['slice', 'hook'], sets: 1, reps: 15, unit: 'reps', mins: 4, equip: 'Any club',
    steps: ['Take your grip and look down.', 'Slicers: see 2–3 knuckles on your lead hand. Hookers: see 1–2.', 'Re-grip 15 times until it feels automatic.'],
    feel: 'The new grip feels "wrong" at first, and that is normal.' },
  { id: 'hold-off', name: 'Hold-Off Finish', cat: 'swing', where: 'practice', fixes: ['hook', 'too_inside'], sets: 3, reps: 5, unit: 'balls', mins: 8, equip: 'Mid iron',
    steps: ['Hit shots with an abbreviated finish.', 'The clubface points at the sky after impact, with no roll-over.', 'Keep your chest turning to the target.'],
    feel: 'Your body rotation squares the face, not your hands.' },
  { id: 'tilt-setup', name: 'Tilt Setup', cat: 'swing', where: 'home', fixes: ['poor_tilt', 'slice', 'driving'], sets: 2, reps: 10, unit: 'reps', mins: 4, equip: 'Driver',
    steps: ['Set up to the ball, then slide your trail hand down the grip.', 'Feel your trail shoulder sit lower than your lead shoulder.', 'Check your sternum is slightly behind the ball.'],
    feel: 'You are "leaning back" a touch, ready to hit up on the ball.' },

  // ---------------- DRIVER ----------------
  { id: 'tee-hit-up', name: 'Second Tee Hit-Up', cat: 'driver', where: 'practice', fixes: ['driving', 'slice', 'poor_tilt'], sets: 3, reps: 5, unit: 'balls', mins: 10, equip: 'Driver, 2 tees',
    steps: ['Tee your ball, then push a second tee into the ground 4 inches in front of it.', 'Hit drives that miss the front tee.', 'That forces an upward attack angle.'],
    feel: 'You hit up on the ball and finish with your belt buckle facing the target.' },
  { id: 'driver-setup', name: 'Driver Setup Routine', cat: 'driver', where: 'home', fixes: ['driving', 'poor_tilt', 'posture'], sets: 1, reps: 10, unit: 'reps', mins: 5, equip: 'Driver',
    steps: ['Ball off your lead heel, stance wider than shoulders.', 'Tee height: half the ball above the crown.', 'Tilt your trail shoulder low and rehearse it 10 times.'],
    feel: 'A wide, stable base with a slight lean away from the target.' },
  { id: 'speed-whoosh', name: 'Speed Whoosh', cat: 'driver', where: 'home', fixes: ['driving', 'tempo_slow', 'short_turn'], sets: 3, reps: 5, unit: 'reps', mins: 6, equip: 'Driver held upside down',
    steps: ['Hold the club by the head so the grip end swings.', 'Make max-effort swings and make the "whoosh" loud in front of you.', 'Rest 20 seconds between sets. Alternate one set lead-handed.'],
    feel: 'Speed peaks after the ball, not before.' },
  { id: 'fairway-finder', name: 'Fairway Finder Game', cat: 'driver', where: 'practice', fixes: ['driving', 'consistency'], sets: 1, reps: 14, unit: 'balls', mins: 15, equip: 'Driver, range targets',
    steps: ['Pick two targets about 30 yards apart as your "fairway".', 'Hit 14 drives with a full pre-shot routine each time.', 'Score it: 10+ fairways is tour level. Track your best.'],
    feel: 'Play golf, not golf swing. Trust one shape.' },

  // ---------------- IRONS ----------------
  { id: 'line-drill', name: 'Line Drill', cat: 'irons', where: 'practice', fixes: ['thin_fat', 'irons', 'hang_back', 'flip'], sets: 3, reps: 10, unit: 'reps', mins: 10, equip: 'Spray paint, chalk or a towel edge',
    steps: ['Draw a line on the turf, or use the edge of a mat.', 'Make swings where the divot starts on the target side of the line.', 'Add a ball on the line once you pass 8 of 10.'],
    feel: 'Ball first, then turf. Your hands lead the clubhead.' },
  { id: 'towel-behind', name: 'Towel Behind Ball', cat: 'irons', where: 'practice', fixes: ['thin_fat', 'hang_back', 'irons'], sets: 3, reps: 6, unit: 'balls', mins: 10, equip: 'Towel',
    steps: ['Lay a towel 4 inches behind the ball.', 'Hit iron shots without touching the towel.', 'Fat shots hit the towel, so move your pressure forward.'],
    feel: 'Your weight is on your lead side at impact, and the low point is in front of the ball.' },
  { id: 'nine-to-three', name: '9-to-3 Punch', cat: 'irons', where: 'practice', fixes: ['irons', 'consistency', 'bent_lead_arm', 'chicken_wing', 'flip'], sets: 3, reps: 8, unit: 'balls', mins: 10, equip: '7-iron',
    steps: ['Swing back until your lead arm points at 9 o\'clock.', 'Swing through to 3 o\'clock and stop.', 'Focus only on a centered strike and a low, solid flight.'],
    feel: 'Your chest drives the swing, with quiet hands and a compressed strike.' },
  { id: 'iron-ladder', name: '3-Speed Ladder', cat: 'irons', where: 'practice', fixes: ['irons', 'tempo_rushed'], sets: 3, reps: 3, unit: 'balls', mins: 10, equip: '7-iron',
    steps: ['Hit 1 ball at 50% effort, 1 at 75%, and 1 at 100%.', 'Note the carry of each shot.', 'Repeat the ladder 3 times.'],
    feel: 'You can control distance with speed, without changing your swing.' },
  { id: 'coin-compression', name: 'Coin Compression', cat: 'irons', where: 'home', fixes: ['thin_fat', 'hang_back', 'irons', 'flip'], sets: 3, reps: 10, unit: 'reps', mins: 6, equip: 'Coin, hitting mat or carpet',
    steps: ['Put a coin where the ball would be.', 'Make half swings, brushing the carpet just after the coin.', 'Your hands should be ahead of the clubhead at contact.'],
    feel: 'Your lead wrist is flat and your shaft leans toward the target at impact.' },

  // ---------------- WEDGES ----------------
  { id: 'clock-wedges', name: 'Clock System', cat: 'wedges', where: 'practice', fixes: ['wedges'], sets: 3, reps: 5, unit: 'balls', mins: 15, equip: 'All wedges',
    steps: ['Picture your lead arm as a clock hand: 7:30, 9:00 and 10:30.', 'Hit 5 balls at each length with one wedge and note the carry.', 'Write your numbers down. That is your wedge matrix.'],
    feel: 'Same tempo every time. Only the length of the backswing changes.' },
  { id: 'wedge-ladder', name: 'Wedge Ladder 30–70', cat: 'wedges', where: 'practice', fixes: ['wedges', 'consistency'], sets: 1, reps: 15, unit: 'balls', mins: 15, equip: 'Wedges, range flags',
    steps: ['Hit 3 balls each to 30, 40, 50, 60 and 70 yards.', 'Count a ball as good when it lands within 5 yards of the number.', 'Beat your score each session.'],
    feel: 'Distance control comes from rhythm, not from hitting harder.' },
  { id: 'landing-towel', name: 'Landing Towel', cat: 'wedges', where: 'practice', fixes: ['wedges', 'chipping'], sets: 3, reps: 5, unit: 'balls', mins: 10, equip: 'Towel',
    steps: ['Lay a towel on the green as your landing spot.', 'Pitch balls so they land on the towel.', 'Move the towel after every 5 balls.'],
    feel: 'Pick a spot, then commit to it.' },

  // ---------------- CHIPPING ----------------
  { id: 'hinge-hold', name: 'Hinge & Hold', cat: 'chipping', where: 'practice', fixes: ['chipping', 'thin_fat'], sets: 3, reps: 8, unit: 'balls', mins: 10, equip: 'Wedge',
    steps: ['Hinge your wrists early in the backswing.', 'Through impact, hold the hinge so the clubhead never passes your hands.', 'Finish short with the handle pointing at your lead hip.'],
    feel: 'Crisp contact with no flipping. The bounce brushes the turf.' },
  { id: 'one-hand-chip', name: 'Lead Hand Chips', cat: 'chipping', where: 'practice', fixes: ['chipping', 'hang_back'], sets: 2, reps: 10, unit: 'balls', mins: 8, equip: 'Wedge',
    steps: ['Chip with your lead hand only.', 'Keep your weight 70% on your lead side.', 'Then hit 5 with both hands, keeping the same feel.'],
    feel: 'Your lead wrist stays flat and your body turns through.' },
  { id: 'three-club', name: 'Three-Club Chip', cat: 'chipping', where: 'practice', fixes: ['chipping'], sets: 3, reps: 3, unit: 'balls', mins: 10, equip: 'SW, PW, 8-iron',
    steps: ['From one spot, hit the same stroke with SW, then PW, then 8-iron.', 'Watch how the carry/roll ratio changes.', 'Learn which club fits which shot.'],
    feel: 'One stroke, different clubs. Let the loft do the work.' },
  { id: 'up-down-9', name: 'Up & Down Challenge', cat: 'chipping', where: 'practice', fixes: ['chipping', 'wedges', 'putting'], sets: 1, reps: 9, unit: 'balls', mins: 20, equip: 'Wedge, putter',
    steps: ['Drop 9 balls in different lies around the green.', 'Chip and then putt out each one.', 'Score your up-and-downs out of 9. Scratch players average about 5.'],
    feel: 'Real pressure: every ball counts.' },
  { id: 'carpet-chip', name: 'Living Room Chips', cat: 'chipping', where: 'home', fixes: ['chipping', 'thin_fat'], sets: 3, reps: 10, unit: 'reps', mins: 8, equip: 'Foam balls, laundry basket',
    steps: ['Put a basket or cushion 10 feet away.', 'Chip foam balls into it.', 'Change the distance each set.'],
    feel: 'Soft hands and a steady rhythm.' },

  // ---------------- PUTTING ----------------
  { id: 'gk-round', name: 'Greenkeeper Round', cat: 'putting', where: 'practice', fixes: ['putting'], sets: 1, reps: 18, unit: 'balls', mins: 20, equip: 'Putter, practice green', action: 'greenkeeper',
    steps: ['Opens the Greenkeeper putting game.', 'Play randomized stations with strokes-gained scoring.', 'Voice mode lets you call out "made" or a miss direction hands-free.'],
    feel: 'Treat every putt like it is for a score.' },
  { id: 'gate-putt', name: 'Gate Drill', cat: 'putting', where: 'home', fixes: ['putting'], sets: 3, reps: 10, unit: 'balls', mins: 8, equip: 'Putter, 2 tees or coins',
    steps: ['Place two tees just wider than your putter head.', 'Stroke putts through the gate without touching either tee.', 'Add a second gate 1 foot ahead for your start line.'],
    feel: 'A square face and a centered strike.' },
  { id: 'clock-putt', name: 'Clock Drill', cat: 'putting', where: 'practice', fixes: ['putting'], sets: 2, reps: 6, unit: 'balls', mins: 10, equip: 'Putter, 6 balls',
    steps: ['Put 6 balls in a circle 3 feet around the cup.', 'Make all 6 in a row. A miss restarts the set.', 'Move out to 4 feet when it gets easy.'],
    feel: 'Short putts are automatic. Trust the line.' },
  { id: 'ladder-lag', name: 'Lag Ladder', cat: 'putting', where: 'practice', fixes: ['putting'], sets: 2, reps: 5, unit: 'balls', mins: 10, equip: 'Putter, tees',
    steps: ['Putt to 20, 30, 40 and 50 feet.', 'Each ball must finish within a 3-foot circle.', 'Then try to finish each one a little past the one before.'],
    feel: 'Speed matters first. Let your eyes set the distance.' },
  { id: 'coin-putt', name: 'Coin Roll', cat: 'putting', where: 'home', fixes: ['putting'], sets: 3, reps: 10, unit: 'balls', mins: 6, equip: 'Putter, coin, carpet',
    steps: ['Putt balls so they roll over a coin 6 feet away.', 'Then aim at a smaller target, like a dime.', 'Count how many you make in a row.'],
    feel: 'A steady head and a quiet lower body.' }
];

export const drillById = (id) => DRILLS.find(d => d.id === id);

/* ------------------------------------------------------------------ */
/* Onboarding-driven tags + tips                                        */
/* ------------------------------------------------------------------ */

export const SHOT_SHAPES = {
  slice:    { label: 'Slice',    tags: ['slice', 'over_top'],
    tips: ['A slice comes from an out-to-in path with an open face. Fix the face first: check your grip (see 2–3 knuckles on your lead hand).', 'Feel your trail elbow drop in front of your trail hip to start down, so you swing "out to right field".', 'Set your trail shoulder slightly lower at setup, especially with the driver.'] },
  fade:     { label: 'Fade',     tags: ['consistency'],
    tips: ['A controlled fade is a great shot. Own it: aim down the left edge (for a righty) and let it work.', 'Keep the curve under 10 yards by holding your posture through impact.'] },
  straight: { label: 'Straight', tags: ['consistency'],
    tips: ['Straight is hard to repeat. Pick a slight preferred shape so your misses become predictable.', 'Work on centered contact and distance control. That is where your strokes are.'] },
  draw:     { label: 'Draw',     tags: ['consistency'],
    tips: ['A draw is the power shape. Keep it from turning into a hook by keeping your chest rotating through impact.', 'Aim down the right side (for a righty) and let it fall back.'] },
  hook:     { label: 'Hook',     tags: ['hook', 'too_inside'],
    tips: ['A hook comes from a closed face to the path. Check for an overly strong grip (more than 3 knuckles showing).', 'Keep your body rotating through impact. When your hips stall, your hands flip and close the face.', 'Feel an abbreviated, "held-off" finish with the face pointing at the sky.'] },
  both:     { label: 'Both ways', tags: ['consistency', 'thin_fat'],
    tips: ['Two-way misses usually mean a timing problem. Fix tempo first (3:1).', 'Low-point control comes next: ball-first contact steadies the face.', 'Pick one shape and commit to it on every shot for a week.'] }
};

export const WEAKNESSES = {
  driving:     { label: 'Driving',        tags: ['driving'],     tip: 'Tee it higher, play it off your lead heel and hit up. Finding the fairway beats an extra 10 yards.' },
  irons:       { label: 'Iron play',      tags: ['irons', 'thin_fat'], tip: 'Ball first, then turf. Pressure should be on your lead side at impact, and the divot should start after the ball.' },
  wedges:      { label: 'Wedges',         tags: ['wedges'],      tip: 'Build a wedge matrix (3 swing lengths × each wedge) so you have a stock swing for every number inside 100.' },
  chipping:    { label: 'Chipping',       tags: ['chipping'],    tip: 'Use the least loft that lands it on the green and lets it roll. Keep your weight forward and your hands quiet.' },
  putting:     { label: 'Putting',        tags: ['putting'],     tip: 'Most 3-putts come from lag speed. Spend half your putting time on 20–50 footers.' },
  consistency: { label: 'Consistent contact', tags: ['consistency', 'thin_fat'], tip: 'Fix your low point. Line drills and towel-behind-the-ball drills will clean up your strike fast.' }
};

export const SKILLS = {
  beginner: { label: 'New (36+)',  mult: 0.7 },
  high:     { label: '20–36',      mult: 0.85 },
  mid:      { label: '10–19',      mult: 1 },
  low:      { label: '3–9',        mult: 1.1 },
  scratch:  { label: '0–2 / plus', mult: 1.25 }
};

// Scale reps to skill so beginners aren't buried and better players get volume.
export function repsFor(drill, profile) {
  const mult = (SKILLS[profile?.skill] || SKILLS.mid).mult;
  if (drill.unit === 'sec') return drill.reps;
  if (drill.action) return drill.reps;
  return Math.max(3, Math.round(drill.reps * mult));
}

export function profileTags(profile) {
  if (!profile) return [];
  const s = SHOT_SHAPES[profile.shotShape]?.tags || [];
  const w = WEAKNESSES[profile.weakness]?.tags || [];
  return [...new Set([...s, ...w])];
}

/**
 * Rank drills for a golfer. Faults (ordered by priority) weigh most,
 * then shot shape / weakness tags.
 */
export function recommend({ faults = [], profile, where = null, limit = 8, cats = null }) {
  const ptags = profileTags(profile);
  const scored = DRILLS
    .filter(d => (!where || d.where === where) && (!cats || cats.includes(d.cat)))
    .map(d => {
      let s = 0;
      faults.forEach((f, i) => { if (d.fixes.includes(f)) s += 6 - Math.min(i, 4); });
      ptags.forEach(t => { if (d.fixes.includes(t)) s += 2; });
      return { d, s };
    })
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s);
  return scored.slice(0, limit).map(x => x.d);
}
