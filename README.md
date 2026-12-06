# RocketCraft: MVP prototype

A static prototype of RocketCraft with a landing page, a learner dashboard, a three-lesson module, a quiz system, and frontend UI for the forum and friends features. It has no build step, no back end, and no account system. Progress, posts, and friends are saved in the browser's `localStorage`.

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
| `js/data.js` | Course content, quiz questions, achievements, and sample forum and friends data |
| `js/app.js` | Hash router, views, quiz engine, progress tracking, and forum and friends interactions |

## Routes
`#/` landing · `#/learn` dashboard · `#/module/:id` · `#/lesson/:module/:lesson` · `#/quiz/:module` · `#/forum` · `#/forum/c/:category` · `#/forum/t/:thread` · `#/friends` · `#/simulator` (placeholder)

## Adding content
Add lessons, or a whole new module, to `js/data.js`. Set a module's `available: true` and give it `lessons` and a `quiz` to unlock it on the dashboard.
