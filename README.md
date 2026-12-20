# Workout

A small web app for **mobility** and **calisthenics strength** training. Every exercise has a looping animated figure and a written description, and a guided player takes you through each routine.

Live at https://sandroschedl.github.io/workout/ (deployed by GitHub Actions on every push to `main`).

- **Exercise library**: 30 exercises across hips, knees, legs, back, chest, shoulders, core and spine. Filter by mobility or strength and by body area, or search. Each one has steps, cues, common mistakes and, for strength exercises, a progression ladder from easier versions up to weighted ones (pull-ups, dips, push-ups, split squats and so on).
- **Routines**: eight presets: Hip Mobility Flow, Knee Strength Basics, Desk Break Hip Opener, Calisthenics Pull Day, Calisthenics Push Day, Single-Leg Strength, Calisthenics Core, and Shoulder & Spine Mobility.
- **Your own targets**: on any exercise page, set your own reps or seconds, sets and added weight. Routines use them in place of the defaults.
- **Logging and history**: every set you finish in a routine is saved with the reps or seconds you actually did and any added weight. You can also log a set by hand on an exercise page. The History page groups everything by day and can export or import a backup. The data lives in your browser's localStorage, so it stays on that device.
- **Player**: a "get ready" countdown, timers for holds and rests, a Done button after each set of reps, prompts to switch sides, and pause, skip and back. It beeps between steps, can be muted, and keeps the screen awake where the browser allows it.

The animations are drawn in code as SVG, so they need no video files or external services. Users who turn on "reduce motion" see a still pose.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (data, kinematics, player)
npm run build    # static build in dist/
```

## Project layout

```
src/
  data/exercises.ts      exercise texts and settings
  data/routines.ts       preset routines
  figure/kinematics.ts   stick-figure model: angles -> joint positions
  figure/animations.ts   keyframes for every exercise animation
  figure/Figure.tsx      SVG renderer and animation loop
  player/player.ts       routine -> steps, player state machine (pure, tested)
  store/store.ts         personal targets and the workout log (localStorage)
  pages/                 library, exercise detail, routines, player
```

## Adding an exercise

1. Add an animation to `src/figure/animations.ts`. It is a list of keyframes, each a set of joint angles in degrees: limbs are measured from straight down, and positive angles point forward. The comment at the top of `kinematics.ts` explains every angle. To keep a hand on a bar or a foot on a bench, pin the limb to a point with `ik` and the elbow or knee bends by itself.
2. Add the exercise to `src/data/exercises.ts`, pointing at that animation.
3. Open `http://localhost:5173/#/dev/figures` to see every animation frozen at several points in its loop while you tune the poses.
4. Run `npm test`. It checks that ids are valid and that every frame stays inside the drawing.

---

For general fitness only, not medical advice.
