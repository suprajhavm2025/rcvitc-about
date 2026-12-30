# Architecture

## Layout

| Path | What it holds |
| --- | --- |
| `app/about/page.tsx` | The page. Loads content on the server and lays out the sections |
| `app/api/*` | API routes |
| `content/*.json` | Milestones, departments, numbers |
| `lib/content.ts` | The only place content is read. Swap in a CMS here |
| `lib/robot-model.ts` | The 3D robot: every part, its material and where it flies in from |
| `lib/robot-scene.ts` | Camera, lights and animation for the 3D robot |
| `lib/soccer.ts` | The rules and physics of the soccer game, with no drawing |
| `lib/soccer-scene.ts` | Draws the soccer field in 3D |
| `lib/track.ts` | Builds the line through the milestones |
| `lib/follower.ts` | Steers the robot |
| `components/` | One component and one CSS Module each |

## Data flow

The server renders the page from `lib/content.ts`, so content appears at once and search engines can read it.
In the browser, each section then fetches its API route and updates if anything has changed. If that fails, the
server-rendered content stays.

## The 3D build

`BuildRobot.tsx` is a tall section with a canvas that sticks to the screen. How far you have scrolled through it, from
0 to 1, is the only input that decides how much of the robot is built.

- The first 88% is split into six steps, one for each entry in `content/build.json`. The last 12% moves the camera overhead.
- Each part has a home and a `from` offset. Its progress goes from 0 to 1 with a small overshoot, so it clicks into place.
- Outlines are drawn separately from the solid part, so one can fade out as the other fades in.
- Tapping gives every part a push along its own `from` direction, and a spring pulls it back.
- Three.js loads only when the section is close, and the animation runs only while the section is near the screen.
- With reduced motion, no JavaScript or no WebGL, the section becomes a plain list of the six steps.

## The soccer game

`lib/soccer.ts` moves the match in steps of 1/120 s and knows nothing about the screen, so `npm test` can play it.

- The robot turns towards the stick and drives only as fast as it is already facing that way.
- A ball that is close and in front is held by the scoop. Kick sends it straight ahead.
- The keeper follows the ball in proportion to its error, up to a top speed. Fast shots and changes of side beat it.
- The edges of the field push the ball back in, so it can't get stuck.
- On tall screens the camera turns so the goal is at the top, and `Soccer.tsx` turns the controls to match.
- Arrow keys and space only stop the page scrolling while a match is on. It ends if you scroll away or press Escape.

To change the difficulty, edit `KEEPER_SPEED`, `FIELD.goal` or `RADIUS.keeper`, then run `npm test`. A simple computer
player plays 20 matches, and the test prints how many it won and how long they took.

## The track robot

1. `Timeline.tsx` measures where each milestone card landed and calls `buildTrack`. It measures again on resize.
2. Scrolling sets a target: 55% of the way down the window.
3. Each frame, `stepRobot` moves the robot towards the target in steps of 1/240 s:
   - every 30 ms the sensor bar, 34 px ahead of the wheels, reads its distance from the line
   - turn rate = gain × distance × speed
   - the motors take about 15 ms to respond
4. The delay between readings is why high gain twitches, as on a real robot.
5. The loop stops when the robot reaches its target, so an idle page does no work.

With reduced motion on, the robot sits on the line and moves directly with the scroll.

## Moving it into rcvitc.in

- Copy `content/`, `lib/` and the section components, then use the site's own header and footer.
- Set `NEXT_PUBLIC_SITE_URL` to an empty string so links become relative.
- `Join` fills in the form through `components/Interest.tsx`. The site's form needs to read `message` from it, and
  needs the ids `contact` and `contact-name`.
