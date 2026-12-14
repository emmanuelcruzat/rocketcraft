# RocketCraft: MVP prototype

A static prototype of RocketCraft with a landing page, a course catalog with unlockable courses, two full courses with equations and quizzes, a rocket design and flight simulator, and frontend UI for the forum and friends features. It has no build step, no back end, and no real accounts: the login and plans pages are mockups. Progress, posts, friends, and rocket designs are saved in the browser's `localStorage`.

## Run locally
Open `index.html` in a browser. That's all you need.

## Deploy to GitHub Pages
1. Create a GitHub repository and push this folder's contents to it (`index.html` at the root).
2. In the repository, go to **Settings → Pages**, set **Source** to "Deploy from a branch", and pick `main` / `(root)`.
3. The site will be live at `https://<user>.github.io/<repo>/` after a minute or two.

## Structure
| File | Purpose |
|---|---|
| `index.html` | Page shell: header, footer, and script tags |
| `css/style.css` | All styles |
| `js/cheats.js` | Formulas on each course's cheat sheet |
| `js/clubs.js` | Rocketry clubs and where they fly |
| `vendor/leaflet/` | [Leaflet](https://leafletjs.com) 1.9.4, which draws the club map. Map images come from the US Geological Survey, so they need internet |
| `js/sound.js` | Launch sounds, made in the browser from the simulated thrust and speed |
| `js/launch.js` | The animated launch, with rewind and fast forward. It plays back the flight from `sim.js` |
| `js/pages.js` | Text of the company and legal pages |
| `js/home.js` | Homepage, with a flight chart drawn from the real simulator |
| `js/uses.js` | Real-world examples shown at the end of each lesson |
| `js/data.js` | Courses and what unlocks them, plans, achievements, and sample forum and friends data |
| `js/lessons.js` | Lesson text, figures, and quizzes |
| `js/math.js` | Turns LaTeX-style equations into MathML |
| `js/pan-zoom.js` | Dragging and zooming for the course flowchart |
| `js/altitudes.js` | Altitude chart, with the rockets on it and their sources |
| `js/app.js` | Hash router, views, quiz engine, progress tracking, and forum and friends interactions |
| `js/sim.js` | Simulator physics: mass, stability, drag, and flight |
| `js/sim-ui.js` | Simulator workspace: canvas, popup editor, checks, replay, charts, and motor comparison |
| `js/motors.js` | Motor specs and thrust curves from ThrustCurve.org |

## Routes
`#/` landing · `#/learn` dashboard · `#/course` course catalog · `#/module/:id` · `#/cheats/:module` · `#/lesson/:module/:lesson` · `#/quiz/:module` · `#/forum` · `#/forum/c/:category` · `#/forum/t/:thread` · `#/friends` · `#/simulator` · `#/achievements` · `#/altitudes` · `#/plans` · `#/clubs` · `#/about` · `#/contact` · `#/investors` · `#/careers` · `#/terms` · `#/privacy` · `#/safety` · `#/login` · `#/signup`

## Simulator
The simulator is a simplified take on OpenRocket. It adds up mass and CG from the parts, finds the CP with the Barrowman equations, estimates drag from the rocket's shape, and steps the flight through time with wind. Two-stage rockets work too: the booster drops off at burnout, and the upper stage then flies on its own mass, drag, and stability.

Rockets can have several body tubes, transitions, fin sets, masses, parachutes, and streamers, including dual deployment. It leaves out some things OpenRocket has: multiple stages, motor clusters, rotation (a stable rocket is assumed to point into the airflow), and drag near or above the speed of sound. Use OpenRocket for a real certification flight.

## Adding content
**A lesson:** add it to its course in `js/lessons.js`. Use `needs` to list the lessons that must come first. The lesson map and the quiz lock work themselves out from that.

**A lesson's discussion:** every lesson ends with one. Add an opening question and sample comments under `discussions` in `js/data.js`.

**Equations:** write `$...$` for inline math and `$$...$$` for a separate line, using the LaTeX commands listed at the top of `js/math.js`.

**A course:** add its lessons and quiz to `js/lessons.js`. Then, in `js/data.js`, replace the planned course's `topics` with the new content and set `available: true`, following the first two courses. `requires` controls what unlocks it, and `at` sets its [column, row] on the flowchart. If an arrow skips a column, keep that row empty in between so it doesn't run behind a card.
