# Workout

A small web app for **hip mobility** and **knee strength** exercises. Every exercise has a looping animated figure and a written description, and a guided player takes you through each routine.

- **Exercise library**: 14 exercises (8 hip, 6 knee). Filter them by area or search, and open one for its steps, cues and common mistakes.
- **Routines**: three preset routines (Hip Mobility Flow, Knee Strength Basics, Desk Break Hip Opener).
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
  pages/                 library, exercise detail, routines, player
```

## Adding an exercise

1. Add an animation to `src/figure/animations.ts`. It is a list of keyframes, each a set of joint angles in degrees: limbs are measured from straight down, and positive angles point forward. The comment at the top of `kinematics.ts` explains every angle.
2. Add the exercise to `src/data/exercises.ts`, pointing at that animation.
3. Open `http://localhost:5173/#/dev/figures` to see every animation frozen at several points in its loop while you tune the poses.
4. Run `npm test`. It checks that ids are valid and that every frame stays inside the drawing.

---

For general fitness only, not medical advice.
