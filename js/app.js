// RocketCraft prototype: a small hash-routed single-page app.
// No build step and no server: it runs from GitHub Pages or straight from disk.
// Progress, forum posts, and friends are kept in localStorage, standing in
// for the account system and back end that the MVP leaves out.

(function () {
  "use strict";

  const D = window.RC_DATA;
  const STORE_KEY = "rocketcraft.v1";
  const app = document.getElementById("app");

  // ---------- State ----------

  function defaultState() {
    return {
      lessonsDone: {},   // "moduleId/lessonId" -> true
      quizBest: {},      // moduleId -> best percent
      achievements: {},  // id -> ISO date earned
      xp: 0,
      posts: [],         // threads the user started
      replies: {},       // threadId or "moduleId/lessonId" -> [reply]
      votes: {},         // "threadId" or "threadId/index" -> 1
      days: [],          // dates the user learned something, like "2026-12-13"
      bestStreak: 0,
      quizFailed: {},    // moduleId -> true, for quizzes failed at least once
      friends: D.friends.slice(),
      requests: D.friendRequests.slice(),
      sent: [],
      sim: { current: null, saved: [] }, // simulator designs
      user: null         // mock login: { name, email }, or null for a guest
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      // This lesson was split into three, so carry its progress over.
      const old = "fundamentals/stability-motors";
      if (saved && saved.lessonsDone && saved.lessonsDone[old]) {
        delete saved.lessonsDone[old];
        ["stability", "motors", "safety"].forEach(l => { saved.lessonsDone["fundamentals/" + l] = true; });
      }
      return Object.assign(defaultState(), saved || {});
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function save() {
    checkRules();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  // ---------- Helpers ----------

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function moduleById(id) { return D.modules.find(m => m.id === id); }
  function userByHandle(h) {
    if (h === D.me.handle) return { handle: h, name: state.user ? state.user.name : D.me.name, club: "", xp: state.xp };
    return D.users.find(u => u.handle === h) || { handle: h, name: h, club: "", xp: 0 };
  }

  function initials(name) {
    return name.split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
  }

  function avatar(handle, size) {
    const u = userByHandle(handle);
    let hash = 0;
    for (const ch of handle) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
    return `<span class="avatar${size ? " avatar-" + size : ""}" style="--hue:${hash}" aria-hidden="true">${esc(initials(u.name))}</span>`;
  }

  function timeAgo(iso) {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    if (diff < 86400 * 30) return Math.floor(diff / 86400) + "d ago";
    return new Date(iso).toLocaleDateString();
  }

  function moduleProgress(m) {
    if (!m.available) return { done: 0, total: 0, pct: 0 };
    const done = m.lessons.filter(l => state.lessonsDone[m.id + "/" + l.id]).length;
    const total = m.lessons.length + 1;
    const passed = quizPassed(m), count = done + (passed ? 1 : 0);
    return { done, total, count, quizPassed: passed, pct: Math.round((count / total) * 100) };
  }

  // ---------- Courses and unlocking ----------

  // Every lesson and quiz is a step. A step unlocks when the steps it requires
  // are done. A course's first lessons require the quizzes of the courses before it.
  const quizId = modId => modId + "/quiz";
  const steps = D.modules.flatMap(m => {
    const before = m.requires.map(quizId);
    const list = m.available
      ? m.lessons.map(l => ({ id: m.id + "/" + l.id, module: m.id, lesson: l.id, icon: l.icon, title: l.title, kind: `Lesson · ${l.minutes} min`, summary: l.summary, href: `#/lesson/${m.id}/${l.id}`, requires: l.needs ? l.needs.map(x => m.id + "/" + x) : before }))
      : m.topics.map(([icon, title], i) => ({ id: m.id + "/" + i, module: m.id, icon, title, kind: "Planned lesson", summary: "", requires: i ? [m.id + "/" + (i - 1)] : before }));
    // The quiz comes after every lesson that nothing else in the course builds on.
    const ends = list.filter(s => !list.some(o => o.requires.includes(s.id)));
    return list.concat({
      id: quizId(m.id), module: m.id, quiz: true, icon: "🎯", title: `${m.title} Quiz`, kind: "Quiz", href: "#/quiz/" + m.id, requires: ends.map(s => s.id),
      summary: m.quiz ? `${m.quiz.questions.length} questions. Pass with ${m.quiz.passPercent}%.` : ""
    });
  });
  function stepById(id) { return steps.find(s => s.id === id); }
  function quizPassed(m) { return m.available && (state.quizBest[m.id] || 0) >= m.quiz.passPercent; }
  function stepDone(s) { return s.quiz ? quizPassed(moduleById(s.module)) : !!state.lessonsDone[s.id]; }

  // "done", "open", "locked" (prerequisites unfinished) or "soon" (not written yet)
  function stepStatus(s) {
    if (!moduleById(s.module).available) return "soon";
    if (stepDone(s)) return "done";
    return s.requires.every(id => stepDone(stepById(id))) ? "open" : "locked";
  }
  function courseStatus(m) {
    if (!m.available) return "soon";
    if (quizPassed(m)) return "done";
    return m.requires.every(id => quizPassed(moduleById(id))) ? "open" : "locked";
  }
  function isLocked(s) { return stepStatus(s) === "locked"; }
  function missingFor(s) { return s.requires.map(stepById).filter(r => !stepDone(r)); }
  function courseMinutes(m) { return m.lessons.reduce((a, l) => a + l.minutes, 0); }
  const statusText = { done: "Completed", open: "Ready to start", locked: "Locked", soon: "Coming soon" };

  function progressBar(pct, label) {
    return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label || "Progress")}"><span style="width:${pct}%"></span></div>`;
  }

  let toastTimer;
  function toast(html, time) {
    const el = document.getElementById("toast");
    el.innerHTML = html;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), time || 3200);
  }

  // ---------- Streak ----------

  // Days are counted in the user's own time zone.
  const dayKey = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  const daysAgo = n => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n); };
  const activeOn = n => state.days.includes(dayKey(daysAgo(n)));

  // Days in a row up to today. Today doesn't break the streak until it's over.
  function streak() {
    let n = activeOn(0) ? 0 : 1, count = 0;
    while (activeOn(n)) { n++; count++; }
    return count;
  }

  // Call when the user finishes a lesson or quiz, or flies a rocket.
  function learnedToday() {
    if (activeOn(0)) return;
    state.days.push(dayKey(new Date()));
    const n = streak();
    state.bestStreak = Math.max(state.bestStreak, n);
    celebrate({ icon: "🔥", title: n === 1 ? "Streak started" : n + "-day streak", text: n === 1 ? "Come back tomorrow to keep it going." : "You're on a roll.", xp: 0 });
    save();
  }

  function streakHtml() {
    const n = streak(), today = activeOn(0);
    const text = today ? "You're done for today. Come back tomorrow to keep it going." : `Finish a lesson, take a quiz, or fly a rocket in the simulator today to ${n ? "keep it going" : "start one"}.`;
    return `
  <div class="card streak">
    <span class="streak-flame ${today ? "lit" : ""}" aria-hidden="true">🔥</span>
    <div class="streak-text"><h2>${n ? n + "-day streak" : "No streak yet"}</h2><p class="muted">${text}${state.bestStreak > n ? ` Your best is ${state.bestStreak} ${state.bestStreak === 1 ? "day" : "days"}.` : ""}</p></div>
    <ol class="week">${[6, 5, 4, 3, 2, 1, 0].map(k => {
      const d = daysAgo(k), on = activeOn(k);
      return `<li class="${on ? "on" : ""} ${k ? "" : "today"}"><span aria-hidden="true">${d.toLocaleDateString("en-US", { weekday: "narrow" })}</span><i aria-hidden="true">${on ? "✓" : ""}</i><span class="sr-only">${d.toLocaleDateString("en-US", { weekday: "long" })}: ${on ? "done" : "not done"}</span></li>`;
    }).join("")}</ol>
  </div>`;
  }

  // ---------- Achievements ----------

  // Achievements that can be counted: id -> [how many so far, how many it takes].
  // They're checked on every save. The rest are given out by award() when they happen.
  const size = o => Object.keys(o).length;
  const repliesIn = lessons => Object.entries(state.replies).filter(([id]) => id.includes("/") === lessons).reduce((n, [, list]) => n + list.length, 0);
  const passed = () => D.modules.filter(quizPassed), perfect = () => Object.values(state.quizBest).filter(p => p === 100).length;
  const RULES = {
    "first-lesson": () => [size(state.lessonsDone), 1],
    "five-lessons": () => [size(state.lessonsDone), 5],
    "module-reader": () => [D.modules.filter(m => m.available && m.lessons.every(l => state.lessonsDone[m.id + "/" + l.id])).length, 1],
    "quiz-pass": () => [passed().length, 1],
    "two-courses": () => [passed().length, 2],
    "quiz-perfect": () => [perfect(), 1],
    "perfect-two": () => [perfect(), 2],
    "quiz-comeback": () => [passed().filter(m => state.quizFailed[m.id]).length, 1],
    "streak-3": () => [state.bestStreak, 3],
    "streak-7": () => [state.bestStreak, 7],
    "streak-30": () => [state.bestStreak, 30],
    "streak-100": () => [state.bestStreak, 100],
    "streak-365": () => [state.bestStreak, 365],
    "xp-5000": () => [state.xp, 5000],
    "every-course": () => [passed().length, D.modules.length],
    collector: () => { const rest = D.achievements.filter(a => a.tier !== "hole"); return [rest.filter(a => state.achievements[a.id]).length, rest.length]; },
    "xp-500": () => [state.xp, 500],
    "xp-1500": () => [state.xp, 1500],
    "first-design": () => [state.sim.saved.length, 1],
    "three-designs": () => [state.sim.saved.length, 3],
    "first-post": () => [state.posts.length, 1],
    "launch-report": () => [state.posts.filter(p => p.category === "launches").length, 1],
    "first-reply": () => [repliesIn(false), 1],
    "lesson-talk": () => [repliesIn(true), 1],
    "ten-posts": () => [state.posts.length + repliesIn(false) + repliesIn(true), 10],
    "five-votes": () => [size(state.votes), 5],
    "friend-request": () => [state.sent.length, 1]
  };

  const tierOf = a => D.tiers.find(t => t.id === a.tier);

  function grant(id) {
    if (state.achievements[id]) return false;
    const a = D.achievements.find(x => x.id === id);
    state.achievements[id] = new Date().toISOString();
    const tier = tierOf(a);
    state.xp += tier.xp;
    celebrate({ icon: a.icon, title: `${a.title} (${tier.name})`, text: a.desc, xp: tier.xp });
    return true;
  }

  function checkRules() {
    // Each one earns XP, which can earn another, so go around until nothing changes.
    let again = true;
    while (again) {
      again = false;
      for (const [id, rule] of Object.entries(RULES)) {
        if (state.achievements[id]) continue;
        const [have, need] = rule();
        if (have >= need && grant(id)) again = true;
      }
    }
  }

  function award(...ids) {
    if (ids.map(grant).some(Boolean)) save();
  }

  // Things earned at the same moment share one message.
  let earnedNow = [];
  function celebrate(item) {
    if (!earnedNow.length) setTimeout(() => {
      const list = earnedNow, xp = list.reduce((n, x) => n + x.xp, 0), badges = list.filter(x => x.xp);
      earnedNow = [];
      renderChips();
      const one = list[0];
      toast(list.length === 1
        ? `<span class="toast-icon">${one.icon}</span><span><strong>${one.xp ? "Achievement unlocked: " : ""}${esc(one.title)}</strong><br>${esc(one.text)}${xp ? ` +${xp} XP` : ""}</span>`
        : `<span class="toast-icon">${badges[0] ? badges[0].icon : one.icon}</span><span><strong>${badges.length > 1 ? badges.length + " achievements unlocked" : "Achievement unlocked"}</strong><br>${list.slice(0, 4).map(x => esc(x.title)).join(", ")}${list.length > 4 ? `, and ${list.length - 4} more` : ""}${xp ? `. +${xp} XP` : ""}</span>`, 3200 + list.length * 600);
    });
    earnedNow.push(item);
  }

  // The simulator calls this each time a flight is shown.
  function flew({ flight, upper, green, own, wind }) {
    learnedToday();
    award(...Object.entries({
      "first-flight": true,
      "all-green": green && own,
      "two-stage": upper && flight.staging,
      "mile-high": flight.apogee >= 1609.344,
      "mach-07": flight.maxMach >= 0.7,
      bullseye: !flight.ballistic && wind >= 3 && Math.abs(flight.drift) <= 10,
      "lawn-dart": flight.ballistic
    }).filter(x => x[1]).map(x => x[0]));
  }

  function renderChips() {
    const n = streak(), el = document.getElementById("nav-streak");
    document.getElementById("nav-xp").textContent = state.xp + " XP";
    el.innerHTML = `<span aria-hidden="true">🔥</span> ${n}`;
    el.setAttribute("aria-label", n + "-day streak. See your achievements.");
    el.classList.toggle("lit", activeOn(0));
  }

  function badgeHtml(a) {
    const got = state.achievements[a.id], [have, need] = RULES[a.id] ? RULES[a.id]() : [0, 1];
    return `
      <div class="badge tier-${a.tier} ${got ? "earned" : ""}">
        <span class="badge-icon" aria-hidden="true"><span>${a.icon}</span></span>
        <span class="badge-tier">${tierOf(a).name}</span>
        <strong>${esc(a.title)}</strong>
        <span class="muted small">${esc(a.desc)}</span>
        ${got ? `<span class="badge-foot">✓ Earned ${new Date(got).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>`
          : need > 1 ? `<span class="badge-foot">${progressBar(Math.min(100, Math.round(have / need * 100)), a.title)}${Math.min(have, need).toLocaleString("en-US")} of ${need.toLocaleString("en-US")}</span>` : ""}
      </div>`;
  }

  // For the dashboard: the latest few earned, then whatever is closest to being earned.
  function badgePreview() {
    const near = a => { const [have, need] = RULES[a.id] ? RULES[a.id]() : [0, 1]; return have / need; };
    const got = D.achievements.filter(a => state.achievements[a.id]).sort((p, q) => state.achievements[q.id].localeCompare(state.achievements[p.id]));
    const rest = D.achievements.filter(a => !state.achievements[a.id]).sort((p, q) => near(q) - near(p));
    const show = got.slice(0, 3).concat(rest);
    return show.concat(got.slice(3)).slice(0, 6);
  }

  function viewAchievements() {
    const got = D.achievements.filter(a => state.achievements[a.id]).length, count = t => { const list = D.achievements.filter(a => a.tier === t.id); return [list.filter(a => state.achievements[a.id]).length, list.length]; };
    return `
<div class="container page">
  <div class="dash-head"><div><h1>Achievements</h1><p class="muted">${got} of ${D.achievements.length} earned. Harder tiers are worth more XP.</p></div></div>
  ${streakHtml()}
  <div class="tiers">${D.tiers.map(t => `<div class="tier tier-${t.id}"><span class="badge-icon" aria-hidden="true"></span><strong>${t.name}</strong><span class="muted small">${count(t)[0]} of ${count(t)[1]}</span></div>`).join("")}</div>
  ${D.tiers.map(t => `<h2 class="section-title left tier-title">${t.name} <span class="muted small">${t.xp.toLocaleString("en-US")} XP each</span></h2>
  <p class="muted tier-desc">${t.desc}</p>
  <div class="badges">${D.achievements.filter(a => a.tier === t.id).map(badgeHtml).join("")}</div>`).join("")}
</div>`;
  }

  // ---------- Views ----------

  function viewLanding() {
    const m = D.modules[0];
    return `
<section class="hero">
  <div class="container hero-inner">
    <div class="hero-copy">
      <p class="eyebrow">Learn rocketry, from first kit to Level 1</p>
      <h1>Learn rocketry one lesson at a time.</h1>
      <p class="lead">RocketCraft puts short lessons, quizzes, a flight simulator, and a community of rocketeers in one place. It's built for hobbyists who want to level up and for university teams training new members.</p>
      <div class="hero-actions">
        <a class="btn btn-primary btn-lg" href="#/learn">Start learning, it's free</a>
        <a class="btn btn-ghost btn-lg" href="#/forum">Browse the forum</a>
      </div>
      <p class="fine">Preview build: the first two courses are open now. No account needed.</p>
    </div>
    <div class="hero-art" aria-hidden="true">
      <svg viewBox="0 0 200 260" class="hero-rocket">
        <defs>
          <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#ffd166"/><stop offset="1" stop-color="#ff6b35" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <path class="flame" d="M86 196 Q100 260 114 196 Z" fill="url(#flame)"/>
        <path d="M100 18 C120 44 124 70 124 96 L124 190 L76 190 L76 96 C76 70 80 44 100 18 Z" fill="#e8edf7"/>
        <path d="M100 18 C120 44 124 70 124 96 L76 96 C76 70 80 44 100 18 Z" fill="#ff6b35"/>
        <circle cx="100" cy="124" r="11" fill="#1b2a4a" stroke="#9fb3d9" stroke-width="3"/>
        <path d="M76 150 L52 196 L76 190 Z" fill="#ff6b35"/>
        <path d="M124 150 L148 196 L124 190 Z" fill="#ff6b35"/>
        <rect x="94" y="150" width="12" height="44" fill="#c9d3e6"/>
      </svg>
    </div>
  </div>
</section>

<section class="container section">
  <h2 class="section-title">Everything a new rocketeer needs, in one place</h2>
  <div class="grid grid-4">
    <div class="feature"><div class="feature-icon">📘</div><h3>Guided lessons</h3><p>Focused lessons with real equations and worked examples, from Newton's laws to high-power certification.</p></div>
    <div class="feature"><div class="feature-icon">🎯</div><h3>Quizzes and achievements</h3><p>Check what you've learned, earn XP, and track your progress through each course.</p></div>
    <div class="feature"><div class="feature-icon">🛰️</div><h3>Flight simulator</h3><p>Design a rocket and predict its altitude and stability before you build.</p></div>
    <div class="feature"><div class="feature-icon">💬</div><h3>Community forum</h3><p>Ask build questions, share launch reports, and connect with clubs near you.</p></div>
  </div>
</section>

<section class="band">
  <div class="container section split">
    <div>
      <p class="eyebrow">Available now</p>
      <h2>${esc(m.title)}</h2>
      <p>${esc(m.blurb)}</p>
      <ol class="lesson-mini">
        ${m.lessons.map(l => `<li><strong>${esc(l.title)}</strong> <span class="muted">· ${l.minutes} min</span></li>`).join("")}
        <li><strong>Course quiz</strong> <span class="muted">· ${m.quiz.questions.length} questions</span></li>
      </ol>
      <a class="btn btn-primary" href="#/module/${m.id}">Open the course</a>
    </div>
    <div class="card audience">
      <h3>Built for</h3>
      <div class="audience-row"><span class="feature-icon">🧑‍🔧</span><div><strong>Hobbyists</strong><p>Learn the theory behind the kits and get ready for your first certification flight.</p></div></div>
      <div class="audience-row"><span class="feature-icon">🎓</span><div><strong>University rocketry teams</strong><p>Onboard new members with a shared curriculum, so experienced members can spend their time on the competition build.</p></div></div>
    </div>
  </div>
</section>

<section class="container section cta">
  <h2>Ready for liftoff?</h2>
  <p class="lead">Start with ${esc(m.title)}. It takes about ${courseMinutes(m)} minutes.</p>
  <a class="btn btn-primary btn-lg" href="#/learn">Go to my dashboard</a>
</section>`;
  }

  function viewDashboard() {
    const earned = D.achievements.filter(a => state.achievements[a.id]);
    const step = nextStep(), next = step && { href: step.href, label: step.title, mod: moduleById(step.module) };

    return `
<div class="container page">
  <div class="dash-head">
    <div>
      <h1>Welcome back, rocketeer</h1>
      <p class="muted">Pick up where you left off, or explore what's coming next.</p>
    </div>
    <div class="stats">
      <div class="stat"><span class="stat-num">${streak()}</span><span class="stat-label">Streak</span></div>
      <div class="stat"><span class="stat-num">${state.xp}</span><span class="stat-label">XP</span></div>
      <div class="stat"><span class="stat-num">${Object.keys(state.lessonsDone).length}</span><span class="stat-label">Lessons</span></div>
      <div class="stat"><span class="stat-num">${earned.length}/${D.achievements.length}</span><span class="stat-label">Badges</span></div>
    </div>
  </div>

  ${next ? `
  <a class="card continue" href="${next.href}">
    <div>
      <p class="eyebrow">Continue · ${esc(next.mod.title)}</p>
      <h2>${esc(next.label)}</h2>
    </div>
    <span class="btn btn-primary">Continue →</span>
  </a>` : `
  <div class="card continue done">
    <div><p class="eyebrow">All caught up</p><h2>You've finished every available course 🎉</h2><p class="muted">New courses are on the way.</p></div>
  </div>`}

  ${streakHtml()}

  <div class="title-row">
    <h2 class="section-title left">Your courses</h2>
    <a class="btn btn-ghost btn-sm" href="#/course">See all courses</a>
  </div>
  <div class="course-grid">
    ${D.modules.filter(m => m.available).map(courseCard).join("")}
  </div>

  <div class="title-row">
    <h2 class="section-title left">Achievements</h2>
    <a class="btn btn-ghost btn-sm" href="#/achievements">See all ${D.achievements.length}</a>
  </div>
  <div class="badges">${badgePreview().map(badgeHtml).join("")}</div>
</div>`;
  }

  function courseCard(m) {
    const status = courseStatus(m), p = moduleProgress(m);
    const lessons = (m.available ? m.lessons : m.topics).length + " lessons";
    const needs = m.requires.map(id => moduleById(id).title).join(", ").replace(/, ([^,]*)$/, " and $1");
    const foot = status === "soon" ? `<span>${lessons}</span><span class="pill pill-soon">Coming soon</span>`
      : status === "locked" ? `<span class="course-needs">🔒 Pass ${esc(needs)} first</span>`
      : `<span>${lessons}</span><span>${courseMinutes(m)} min</span><span>${status === "done" ? "✓ Completed" : p.pct + "% done"}</span>`;
    return `
<a class="course-card ${status}" href="#/module/${m.id}">
  <span class="course-cover" style="--c1:${m.colors[0]};--c2:${m.colors[1]}" aria-hidden="true">${m.icon}</span>
  <span class="course-info">
    <span class="course-level">${m.level}</span>
    <strong>${esc(m.title)}</strong>
    <span class="course-blurb">${esc(m.blurb)}</span>
    <span class="course-foot">${foot}</span>
  </span>
  ${status === "open" && p.pct ? `<span class="course-bar" style="width:${p.pct}%"></span>` : ""}
</a>`;
  }

  // Every course on one big flowchart, with arrows showing what unlocks what.
  // pan-zoom.js lets you move around it.
  const FLOW = { cw: 216, ch: 68, gx: 56, gy: 34 };
  const flowX = m => m.at[0] * (FLOW.cw + FLOW.gx), flowY = m => m.at[1] * (FLOW.ch + FLOW.gy);

  // A small card for the flowchart. The course page has the rest.
  function flowCard(m) {
    const status = courseStatus(m), pct = moduleProgress(m).pct;
    const sub = { done: "✓ Completed", open: pct ? pct + "% done" : "Ready to start", locked: "🔒 Locked" }[status];
    return `
<a class="course-card mini ${status}" href="#/module/${m.id}" title="${esc(m.blurb)}">
  <span class="mini-icon" style="--c1:${m.colors[0]};--c2:${m.colors[1]}" aria-hidden="true">${m.icon}</span>
  <span class="mini-text"><strong>${esc(m.title)}</strong>${sub ? `<span>${sub}</span>` : `<span class="sr-only">Coming soon</span>`}</span>
  ${m.free ? "" : `<span class="pro-tag">Pro</span>`}
  ${status === "open" && pct ? `<span class="course-bar" style="width:${pct}%"></span>` : ""}
</a>`;
  }

  let flowView = {}; // where the user left the flowchart

  function courseFlow() {
    const { cw, ch, gx } = FLOW;
    const W = Math.max(...D.modules.map(flowX)) + cw, H = Math.max(...D.modules.map(flowY)) + ch;
    const edges = D.modules.flatMap(m => m.requires.map(id => {
      const from = moduleById(id), lit = m.available && quizPassed(from);
      // Run level until the last gap, then bend, so longer arrows only need their row kept clear.
      const x0 = flowX(from) + cw, y0 = flowY(from) + ch / 2, x1 = flowX(m) - 6, y1 = flowY(m) + ch / 2, start = flowX(m) - gx, bend = x1 - 14, mid = (start + bend) / 2;
      return `<path class="${lit ? "lit" : ""}" marker-end="url(#${lit ? "flow-lit" : "flow-arrow"})" d="M${x0} ${y0}H${start}C${mid} ${y0} ${mid} ${y1} ${bend} ${y1}H${x1}"/>`;
    }));
    return `
<div class="flow" style="width:${W}px;height:${H}px">
  <svg width="${W}" height="${H}" aria-hidden="true"><defs>${[["flow-arrow", "#b4bed1"], ["flow-lit", "#1f9d55"]].map(([id, c]) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`).join("")}</defs>${edges.join("")}</svg>
  ${D.modules.map(m => `<div class="flow-item" style="left:${flowX(m)}px;top:${flowY(m)}px;width:${cw}px;height:${ch}px">${flowCard(m)}</div>`).join("")}
</div>`;
  }

  function mountFlow() {
    const next = nextStep(), m = next ? moduleById(next.module) : D.modules[0];
    window.RC_PAN_ZOOM(app.querySelector(".flow-view"), app.querySelector(".flow"), {
      view: flowView, focus: { x: flowX(m), y: flowY(m), w: FLOW.cw, h: FLOW.ch }
    });
  }

  function nextStep() { return steps.find(s => stepStatus(s) === "open"); }

  function viewCourses() {
    const next = nextStep();
    return `
<div class="flow-page">
  <div class="container dash-head">
    <div><h1>Courses</h1><p class="muted">${D.modules.filter(m => m.free).length} free courses. The ${D.modules.filter(m => !m.free).length} marked <span class="pro-tag">Pro</span> are coming soon to the <a href="#/plans">Pro plan</a>.</p></div>
    ${next ? `<a class="btn btn-primary" href="${next.href}">${Object.keys(state.lessonsDone).length ? "Continue" : "Start"}: ${esc(next.title)} →</a>` : ""}
  </div>
  <div class="flow-view" tabindex="0" role="group" aria-label="Course flowchart. Arrow keys move, plus and minus zoom, zero shows everything.">
    ${courseFlow()}
    <div class="flow-zoom">
      <button class="tool" data-zoom="in" aria-label="Zoom in">+</button>
      <button class="tool" data-zoom="out" aria-label="Zoom out">−</button>
      <button class="tool" data-zoom="fit" aria-label="Show all courses">Fit</button>
    </div>
  </div>
</div>`;
  }

  // The lessons of one course as a tree, laid out in rows by how deep they are.
  function lessonMap(m) {
    const mine = steps.filter(s => s.module === m.id), inside = s => s.requires.map(id => mine.find(o => o.id === id)).filter(Boolean);
    const depth = s => inside(s).reduce((d, r) => Math.max(d, depth(r) + 1), 0);
    const place = {};
    mine.forEach(s => {
      const row = depth(s), peers = mine.filter(o => depth(o) === row);
      place[s.id] = { x: (peers.indexOf(s) + 0.5) / peers.length * 100, y: 80 + row * 165 };
    });
    const height = Math.max(...Object.values(place).map(p => p.y)) + 250, current = mine.find(s => stepStatus(s) === "open");
    const edges = mine.flatMap(s => inside(s).map(r => {
      // Run straight down past the label, then curve across.
      const a = place[r.id], b = place[s.id], y0 = a.y + 80, mid = (y0 + b.y - 38) / 2;
      return `<path class="${stepStatus(s) === "soon" ? "soon" : stepDone(r) ? "lit" : ""}" d="M${a.x} ${a.y} V${y0} C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y - 38}"/>`;
    }));
    return `
<div class="map" style="height:${height}px">
  <svg class="map-edges" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${edges.join("")}</svg>
  ${mine.map(s => {
    const st = stepStatus(s), p = place[s.id], label = s.quiz ? "Course quiz" : s.title;
    return `<button class="node ${st} ${s.quiz ? "quiz" : ""} ${s === current ? "current" : ""}" style="left:${p.x}%;top:${p.y}px"
      data-action="node" data-node="${s.id}" data-x="${p.x}" data-y="${p.y}" aria-expanded="false" aria-label="${esc(label)}: ${statusText[st]}">
      ${s === current ? `<span class="node-start">Start</span>` : ""}
      <span class="node-dot">${s.icon}${st === "done" ? `<span class="node-mark">✓</span>` : st === "locked" ? `<span class="node-mark">🔒</span>` : ""}</span>
      <span class="node-label">${esc(label)}</span>
    </button>`;
  }).join("")}
</div>`;
  }

  function nodePopover(btn) {
    const s = stepById(btn.dataset.node), st = stepStatus(s);
    let action;
    if (st === "soon") action = `<span class="pill pill-soon">Coming soon</span>`;
    else if (st === "locked") action = `<p class="small node-need">🔒 Finish first:${missingFor(s).map(r => `<br><strong>${esc(r.title)}</strong>`).join("")}</p>`;
    else action = `<a class="btn btn-primary block" href="${s.href}">${st === "done" ? (s.quiz ? "Retake quiz" : "Review lesson") : (s.quiz ? "Take quiz" : "Start lesson")}</a>`;
    return `<div class="node-pop" style="--x:${btn.dataset.x}%;top:${Number(btn.dataset.y) + 46}px">
      <p class="eyebrow">${esc(s.kind)}</p>
      <h3>${esc(s.title)}</h3>
      ${s.summary ? `<p class="small muted">${esc(s.summary)}</p>` : ""}
      ${action}
    </div>`;
  }

  function closeNode() {
    const pop = app.querySelector(".node-pop");
    if (!pop) return null;
    const btn = pop.previousElementSibling;
    btn.setAttribute("aria-expanded", "false");
    pop.remove();
    return btn;
  }

  function viewLocked(s) {
    return `
<div class="container page narrow center">
  <div class="sim-art" aria-hidden="true">🔒</div>
  <h1>${esc(s.title)} is locked</h1>
  <p class="lead">Finish ${missingFor(s).map(r => `<strong>${esc(r.title)}</strong>`).join(" and ")} first.</p>
  <a class="btn btn-primary" href="#/module/${s.module}">Back to the course</a>
</div>`;
  }

  function viewModule(id) {
    const m = moduleById(id);
    if (!m) return viewNotFound();
    const status = courseStatus(m), p = moduleProgress(m), best = state.quizBest[m.id], mine = steps.filter(s => s.module === m.id);
    const needs = m.requires.map(moduleById).filter(x => !quizPassed(x));
    const unlocks = D.modules.filter(x => x.requires.includes(m.id));
    const link = x => `<a href="#/module/${x.id}">${esc(x.title)}</a>`;
    return `
<div class="course-hero" style="--c1:${m.colors[0]};--c2:${m.colors[1]}"><div class="container">
  <a class="btn btn-sm back-btn" href="#/course">← Back to courses</a>
  <h1><span aria-hidden="true">${m.icon}</span> ${esc(m.title)}</h1>
  <p class="lead">${esc(m.blurb)}</p>
  <p class="course-facts">${m.free ? "" : `<span class="pro-tag">Pro</span>`}<span>${m.level}</span>${m.available ? `<span>${m.lessons.length} lessons</span><span>${m.quiz.questions.length}-question quiz</span><span>About ${courseMinutes(m)} minutes</span>` : `<span>Coming soon</span>`}</p>
</div></div>
<div class="container page course-page">
  <section>
    ${status === "soon" ? `<div class="card notice">This course isn't written yet. These are the planned lessons.${m.free ? "" : ` It will be part of the <a href="#/plans">Pro plan</a>.`}</div>`
      : status === "locked" ? `<div class="card notice">🔒 Pass the ${needs.map(link).join(" and ")} quiz to unlock this course.</div>`
      : `${progressBar(p.pct, "Course progress")}<p class="small muted">${p.count} of ${p.total} steps complete</p>`}
    <a class="cheat-link" href="#/cheats/${m.id}"><span aria-hidden="true">🧮</span><span><strong>Cheat sheet</strong><span class="muted small">The common formulas on one page</span></span><span class="step-go">Open</span></a>
    <ol class="steps">
      ${mine.map((s, i) => {
        const st = stepStatus(s), l = s.lesson && m.lessons.find(x => x.id === s.lesson);
        const title = s.quiz ? "Course quiz" : s.title;
        const sub = s.quiz ? s.summary + (best != null ? ` Best score ${best}%.` : "") : l ? `${l.summary} · ${l.minutes} min` : "";
        const go = st === "soon" ? "" : st === "locked" ? "🔒 Locked" : st === "done" ? (s.quiz ? "Retake" : "Review") : s.quiz ? "Take quiz" : "Start";
        const inner = `<span class="step-dot">${st === "done" ? "✓" : s.quiz ? "?" : i + 1}</span><span class="step-text"><strong>${esc(title)}</strong>${sub ? `<span class="muted small">${esc(sub)}</span>` : ""}</span><span class="step-go">${go}</span>`;
        return `<li class="step ${s.quiz ? "quiz-step" : ""} ${st}">${st === "soon" ? `<div>${inner}</div>` : `<a href="${s.href}">${inner}</a>`}</li>`;
      }).join("")}
    </ol>
    ${unlocks.length ? `<p class="small muted">Leads to ${unlocks.map(link).join(", ").replace(/, ([^,]*)$/, " and $1")}.</p>` : ""}
  </section>
  <section class="card">
    <h2>Lesson map</h2>
    ${lessonMap(m)}
  </section>
</div>`;
  }

  // Rocketry clubs, nearest first. A precise location is only kept until the page reloads.
  let here = null;
  function miles([lat1, lon1], [lat2, lon2]) {
    const rad = Math.PI / 180, a = Math.sin((lat2 - lat1) * rad / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin((lon2 - lon1) * rad / 2) ** 2;
    return 2 * 3959 * Math.asin(Math.sqrt(a));
  }

  // Clubs sorted by distance from the chosen place.
  function nearClubs() {
    const C = window.RC_CLUBS, from = here || (C.areas.find(a => a.id === state.area) || C.areas[0]).at;
    return { from, near: C.clubs.map(c => ({ c, d: miles(from, c.at) })).sort((p, q) => p.d - q.d) };
  }
  const distance = d => d < 5 ? "Under 5 mi" : "About " + Math.round(d / 5) * 5 + " mi";
  const clubLink = c => `<a class="btn btn-ghost btn-sm" href="${esc(c.url)}" target="_blank" rel="noopener" aria-label="${esc(c.name)}: ${c.link || "Website"}">${c.link || "Website"} ↗</a>`;

  // The map (Leaflet, with US Geological Survey images, which also work when the site is opened as a file). Pins are numbered to match the list.
  let clubMap = null, clubPins = null, clubMarks = [];
  // How much of the map the panel covers. On small screens it sits below the map instead.
  const panelCover = () => innerWidth > 820 ? document.querySelector(".club-panel").offsetWidth + 16 : 0;
  function mountClubs() {
    const L = window.L, box = document.getElementById("club-map");
    clubMap = L.map(box);
    clubMap.attributionControl.setPosition("bottomleft"); // the panel covers the right side
    clubMap.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer("https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}", {
      maxZoom: 16, attribution: 'Map: <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map" target="_blank" rel="noopener">USGS The National Map</a>'
    }).on("tileerror", () => { document.getElementById("map-error").hidden = false; }).addTo(clubMap);
    clubPins = L.layerGroup().addTo(clubMap);
    drawPins();
  }

  // Leaflet 1.9 doesn't cancel a zoom that's waiting or running when its map is removed, which then throws an error.
  function closeClubs() {
    if (!clubMap) return;
    clearTimeout(clubMap.scrollWheelZoom._timer);
    clubMap._animatingZoom = false;
    clubMap.remove();
    clubMap = null;
  }

  function drawPins() {
    const L = window.L, { from, near } = nearClubs();
    clubMap.closePopup();
    clubPins.clearLayers();
    // Show the chosen place and the closest few clubs, or every club when they're all far away.
    const close = near[0].d > 150 ? near.map(n => n.c.at) : near.slice(0, 5).map(n => n.c.at).concat([from]);
    clubMap.fitBounds(close, { paddingTopLeft: [60, 40], paddingBottomRight: [panelCover() + 40, 40], maxZoom: 11, animate: false });
    clubMarks = near.map(({ c, d }, i) => {
      const pin = L.marker(c.at, {
        icon: L.divIcon({ className: "map-pin", html: `<span class="pin-dot">${i + 1}</span>`, iconSize: [28, 28] }),
        title: c.name, zIndexOffset: (near.length - i) * 100, riseOnHover: true
      }).bindPopup(`<strong>${esc(c.name)}</strong><p>${esc(c.town)} · ${distance(d)}</p>${clubLink(c)}`, { autoPanPaddingTopLeft: [60, 20], autoPanPaddingBottomRight: [panelCover() + 20, 20] }).addTo(clubPins);
      // Opening a pin also finds its club in the panel.
      const card = () => document.querySelectorAll(".club")[i];
      pin.on("popupopen", () => { card().classList.add("picked"); card().scrollIntoView({ block: "nearest" }); });
      pin.on("popupclose", () => { if (card()) card().classList.remove("picked"); });
      pin.getElement().setAttribute("aria-label", `${i + 1}. ${c.name}, ${c.town}`);
      return pin;
    });
    L.circleMarker(from, { radius: 8, weight: 3, color: "#fff", fillColor: "#2a78d6", fillOpacity: 1, interactive: false, className: "map-me" }).addTo(clubPins);
  }

  function clubList() {
    const { near } = nearClubs();
    return `
  ${near[0].d > 150 ? `<div class="card notice">We don't have a club near you yet. Try the <a href="https://nar.org/localclub" target="_blank" rel="noopener">NAR club finder</a> or <a href="https://www.tripoli.org" target="_blank" rel="noopener">Tripoli</a>, which cover the whole country. These are the closest ones we list.</div>` : ""}
  <ol class="clubs">${near.map(({ c, d }, i) => `
    <li class="club">
      <span class="pin-dot" aria-hidden="true">${i + 1}</span>
      <div class="club-text">
        <h2><button data-action="show-club" data-club="${i}" title="Show on the map">${esc(c.name)}</button></h2>
        ${c.full ? `<p class="muted small">${esc(c.full)}</p>` : ""}
        <p>${esc(c.about)}</p>
        <p class="small muted">${esc(c.town)} · ${esc(c.orgs)}</p>
      </div>
      <div class="club-side"><strong>${distance(d)}</strong>${clubLink(c)}</div>
    </li>`).join("")}
  </ol>`;
  }

  function viewClubs() {
    const C = window.RC_CLUBS;
    return `
<div class="clubs-page">
  <div id="club-map" role="region" aria-label="Map of clubs"></div>
  <section class="club-panel" aria-label="Club list" tabindex="0">
  <h1>Rocketry clubs near you</h1>
  <p class="muted">Clubs have the launch site, the safety officer, and people who'll help with your first flight.</p>
  <div class="club-tools">
    <label>Near <select id="club-area">${here ? `<option value="" selected>My location</option>` : ""}${C.areas.map(a => `<option value="${a.id}" ${!here && a.id === (state.area || C.areas[0].id) ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></label>
    <button class="btn btn-ghost" data-action="locate">Use my location</button>
  </div>
  <p class="small muted map-key"><span class="map-dot" aria-hidden="true"></span><span>${here ? "You" : "Your area"}. Numbers match the list below, and pins are approximate.</span></p>
  <p class="small" id="map-error" hidden>Some map images couldn't load. Check your internet connection. The list still works.</p>
  <div id="club-list">${clubList()}</div>
  <p class="small muted">We list ${C.clubs.length} clubs in the Northeast so far. Distances are straight lines. Check a club's site before you go, since launches move or get canceled for weather.</p>
  </section>
</div>`;
  }

  // About, contact, investors, careers, and the legal pages. The text is in pages.js.
  function viewPage(id) {
    const P = window.RC_PAGES, p = P[id];
    return `
<div class="container page info-page">
  <h1>${esc(p.title)}</h1>
  <p class="lead">${esc(p.lead)}</p>
  ${p.legal ? `<nav class="info-tabs" aria-label="Legal">${Object.keys(P).filter(k => P[k].legal).map(k => `<a href="#/${k}" ${k === id ? 'aria-current="page"' : ""}>${esc(P[k].title)}</a>`).join("")}</nav>` : ""}
  <div class="prose">${p.body}</div>
</div>`;
  }

  function viewCheats(id) {
    const m = moduleById(id);
    if (!m) return viewNotFound();
    return `
<div class="container page cheats">
  <nav class="crumbs"><a href="#/course">Courses</a> / <a href="#/module/${m.id}">${esc(m.title)}</a> / <span>Cheat sheet</span></nav>
  <div class="dash-head">
    <div><h1>${esc(m.title)} Cheat Sheet</h1><p class="muted">${m.available ? "The formulas from this course in one place." : "This course isn't written yet, but you can use its formulas now."} Units are SI unless a note says otherwise.</p></div>
    <button class="btn btn-ghost" data-action="print">Print</button>
  </div>
  ${window.RC_CHEATS[m.id].map(([title, list]) => `
  <section>
    <h2 class="section-title left">${esc(title)}</h2>
    <div class="formulas">${list.map(([name, tex, note]) => `<div class="formula"><h3>${esc(name)}</h3>${[].concat(tex).map(x => window.RC_MATH("$$" + x + "$$")).join("")}<p>${window.RC_MATH(note)}</p></div>`).join("")}</div>
  </section>`).join("")}
  <nav class="cheat-more" aria-label="Other cheat sheets">
    <h2 class="section-title left">Other cheat sheets</h2>
    <p>${D.modules.filter(x => x !== m).map(x => `<a href="#/cheats/${x.id}"><span aria-hidden="true">${x.icon}</span> ${esc(x.title)}</a>`).join("")}</p>
  </nav>
</div>`;
  }

  function viewLesson(modId, lessonId) {
    const m = moduleById(modId);
    if (!m || !m.available) return viewNotFound();
    const idx = m.lessons.findIndex(l => l.id === lessonId);
    if (idx < 0) return viewNotFound();
    const l = m.lessons[idx];
    const step = stepById(m.id + "/" + l.id);
    if (isLocked(step)) return viewLocked(step);
    const prev = m.lessons[idx - 1];
    const done = state.lessonsDone[m.id + "/" + l.id];

    return `
<div class="container page">
  <article class="lesson">
    <div class="lesson-top">
      <a class="btn btn-ghost btn-sm" href="#/module/${m.id}">← Back to ${esc(m.title)}</a>
      <a class="btn btn-ghost btn-sm" href="#/cheats/${m.id}"><span aria-hidden="true">🧮</span> Cheat sheet</a>
    </div>
    <p class="eyebrow">Lesson ${idx + 1} of ${m.lessons.length} · about ${l.minutes} min</p>
    <h1>${esc(l.title)}</h1>
    <div class="prose">${window.RC_MATH(l.body)}</div>
    <div class="lesson-foot">
      ${prev ? `<a class="btn btn-ghost" href="#/lesson/${m.id}/${prev.id}">← ${esc(prev.title)}</a>` : `<span></span>`}
      ${done
        ? `<a class="btn btn-primary" href="#/module/${m.id}">✓ Completed. Back to course</a>`
        : `<button class="btn btn-primary" data-action="complete-lesson" data-mod="${m.id}" data-lesson="${l.id}">Mark complete ✓</button>`}
    </div>
    ${discussionHtml(m.id + "/" + l.id)}
  </article>
</div>`;
  }

  // Quiz: one question at a time with instant feedback.
  let quiz = null;

  function startQuiz(modId) {
    const m = moduleById(modId);
    quiz = { modId, i: 0, picked: null, correct: 0, answers: [], total: m.quiz.questions.length };
  }

  function viewQuiz(modId) {
    const m = moduleById(modId);
    if (!m || !m.available) return viewNotFound();
    if (isLocked(stepById(quizId(modId)))) return viewLocked(stepById(quizId(modId)));
    if (!quiz || quiz.modId !== modId) startQuiz(modId);

    if (quiz.i >= quiz.total) return viewQuizResult(m);

    const q = m.quiz.questions[quiz.i];
    const answered = quiz.picked !== null;
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/course">Courses</a> / <a href="#/module/${m.id}">${esc(m.title)}</a> / <span>Quiz</span></nav>
  <div class="quiz-head">
    <p class="eyebrow">${esc(m.title)} quiz</p>
    <span class="small muted">Question ${quiz.i + 1} of ${quiz.total}</span>
  </div>
  ${progressBar(Math.round((quiz.i / quiz.total) * 100), "Quiz progress")}
  <div class="card quiz-card">
    <h2 class="quiz-q">${esc(q.q)}</h2>
    <div class="options" role="radiogroup">
      ${q.options.map((opt, k) => {
        let cls = "";
        if (answered) {
          if (k === q.answer) cls = "correct";
          else if (k === quiz.picked) cls = "wrong";
        }
        return `<button class="option ${cls}" data-action="pick" data-k="${k}" ${answered ? "disabled" : ""}>
          <span class="option-key">${String.fromCharCode(65 + k)}</span><span>${esc(opt)}</span></button>`;
      }).join("")}
    </div>
    ${answered ? `
      <div class="feedback ${quiz.picked === q.answer ? "ok" : "bad"}">
        <strong>${quiz.picked === q.answer ? "Correct!" : "Not quite."}</strong> ${esc(q.explain)}
      </div>
      <div class="quiz-actions"><button class="btn btn-primary" data-action="next-q">${quiz.i + 1 < quiz.total ? "Next question →" : "See results →"}</button></div>`
      : ""}
  </div>
</div>`;
  }

  // What passing this course's quiz opened up.
  function unlockedBy(m) {
    const opened = D.modules.filter(x => x.requires.includes(m.id) && courseStatus(x) === "open");
    return "Course complete." + (opened.length ? ` You've unlocked <strong>${opened.map(x => esc(x.title)).join(" and ")}</strong>.` : "");
  }

  function viewQuizResult(m) {
    const pct = Math.round((quiz.correct / quiz.total) * 100);
    const passed = pct >= m.quiz.passPercent;
    const missed = quiz.answers.filter(a => !a.ok);
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/course">Courses</a> / <a href="#/module/${m.id}">${esc(m.title)}</a> / <span>Quiz results</span></nav>
  <div class="card result ${passed ? "pass" : "fail"}">
    <div class="score-ring" style="--pct:${pct}"><span>${pct}%</span></div>
    <div>
      <h1>${passed ? (pct === 100 ? "Perfect flight! 🏆" : "You passed! 🚀") : "Almost there"}</h1>
      <p>You got <strong>${quiz.correct} of ${quiz.total}</strong> right. ${passed ? unlockedBy(m) : `You need ${m.quiz.passPercent}% to pass. Review the lessons and try again.`}</p>
      <div class="hero-actions">
        <button class="btn ${passed ? "btn-ghost" : "btn-primary"}" data-action="retake" data-mod="${m.id}">Retake quiz</button>
        <a class="btn ${passed ? "btn-primary" : "btn-ghost"}" href="#/course">Back to courses</a>
      </div>
    </div>
  </div>
  ${missed.length ? `
  <h2 class="section-title left">Review what you missed</h2>
  <div class="review">
    ${missed.map(a => {
      const q = m.quiz.questions[a.qi];
      return `<div class="card review-item">
        <strong>${esc(q.q)}</strong>
        <p class="small"><span class="tag-bad">Your answer:</span> ${esc(q.options[a.picked])}</p>
        <p class="small"><span class="tag-ok">Correct answer:</span> ${esc(q.options[q.answer])}</p>
        <p class="small muted">${esc(q.explain)}</p>
      </div>`;
    }).join("")}
  </div>` : ""}
</div>`;
  }

  function finishQuiz(m) {
    const pct = Math.round((quiz.correct / quiz.total) * 100);
    const prevBest = state.quizBest[m.id];
    if (prevBest == null || pct > prevBest) state.quizBest[m.id] = pct;
    if (pct >= m.quiz.passPercent && (prevBest == null || prevBest < m.quiz.passPercent)) state.xp += 100;
    if (pct < m.quiz.passPercent) state.quizFailed[m.id] = true;
    learnedToday();
    save();
  }

  // ---------- Forum ----------

  function allThreads() {
    const mine = state.posts.map(p => Object.assign({ replies: [] }, p));
    return mine.concat(D.forum.threads).map(t => {
      const extra = state.replies[t.id] || [];
      return Object.assign({}, t, { replies: t.replies.concat(extra) });
    });
  }

  function voteCount(key, base) { return base + (state.votes[key] ? 1 : 0); }

  function voteBtn(key, base) {
    const on = state.votes[key];
    return `<button class="vote ${on ? "on" : ""}" data-action="vote" data-key="${esc(key)}" aria-pressed="${on ? "true" : "false"}" aria-label="Upvote">▲ <span>${voteCount(key, base)}</span></button>`;
  }

  // Finds one of the user's own posts by its vote key: a thread id, or "threadId/index" for a reply.
  // Returns undefined for anyone else's post, so those can't be edited.
  function myPost(key) {
    const thread = state.posts.find(p => p.id === key);
    if (thread) return thread;
    const cut = key.lastIndexOf("/"), id = key.slice(0, cut);
    // Replies are numbered after the sample ones that come with the site.
    const sample = (D.forum.threads.find(x => x.id === id) || {}).replies || (D.discussions[id] || {}).comments || [];
    return (state.replies[id] || [])[key.slice(cut + 1) - sample.length];
  }

  // The inside of a post. Threads have a title; replies don't.
  function postHtml(key, p) {
    const name = esc(userByHandle(p.author).name);
    return `${p.title ? `<h1>${esc(p.title)}</h1>` : ""}
        <p class="muted small">${avatar(p.author, "sm")} ${p.title ? `<a href="#/friends">${name}</a>` : name} · ${timeAgo(p.created)}${p.edited ? " · edited" : ""}${myPost(key) ? `<button class="link-btn post-edit" data-action="edit-post">Edit</button>` : ""}</p>
        <div class="post-body">${esc(p.body)}</div>`;
  }

  function editHtml(p) {
    return `
<form class="composer" data-form="edit-post">
  ${p.title ? `<label>Title<input name="title" required maxlength="120" value="${esc(p.title)}"></label>
  <label>Category<select name="category">${D.forum.categories.map(c => `<option value="${c.id}" ${c.id === p.category ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>` : ""}
  <label>${p.title ? "Post" : "Reply"}<textarea name="body" required rows="4">\n${esc(p.body)}</textarea></label>
  <div class="row-end"><button type="button" class="btn btn-ghost" data-action="cancel-edit">Cancel</button><button class="btn btn-primary">Save</button></div>
</form>`;
  }

  // Redraws one post after editing, leaving the rest of the page (and any half-written reply) alone.
  function closeEdit(card) {
    const key = card.dataset.post;
    card.querySelector(".post-main").innerHTML = postHtml(key, myPost(key));
    card.querySelector(".post-edit").focus();
  }

  function replyHtml(threadId, r, i) {
    const key = threadId + "/" + i;
    return `
    <div class="card post" data-post="${esc(key)}">
      ${voteBtn(key, r.votes || 0)}
      <div class="post-main">${postHtml(key, r)}</div>
    </div>`;
  }

  function threadCrumbs(t) {
    const cat = D.forum.categories.find(c => c.id === t.category);
    return `<a href="#/forum">Forum</a> / <a href="#/forum/c/${t.category}">${esc(cat ? cat.name : t.category)}</a>`;
  }

  // The discussion at the end of a lesson. Its id ("moduleId/lessonId") works like a thread id.
  function discussionHtml(id) {
    const d = D.discussions[id] || { comments: [] }, list = d.comments.concat(state.replies[id] || []);
    return `
<section class="discussion" id="discussion">
  <h2>Discussion <span class="muted">(${list.length})</span></h2>
  ${d.prompt ? `<p class="discussion-prompt"><strong>Talk about it:</strong> ${esc(d.prompt)}</p>` : ""}
  <form class="card composer" data-form="reply" data-thread="${esc(id)}">
    <label>Add to the discussion<textarea name="body" required rows="3" placeholder="Ask a question or share your answer…"></textarea></label>
    <div class="row-end"><button class="btn btn-primary">Post</button></div>
  </form>
  ${list.map((r, i) => replyHtml(id, r, i)).join("") || `<p class="muted">No comments yet. Start the discussion!</p>`}
</section>`;
  }

  function viewForum(cat) {
    const cats = D.forum.categories;
    let threads = allThreads();
    if (cat) threads = threads.filter(t => t.category === cat);
    threads.sort((a, b) => new Date(b.created) - new Date(a.created));
    const catName = id => (cats.find(c => c.id === id) || {}).name || id;

    return `
<div class="container page forum-layout">
  <aside class="forum-side">
    <button class="btn btn-primary block" data-action="new-thread">+ New thread</button>
    <nav class="cat-list">
      <a class="${!cat ? "active" : ""}" href="#/forum">All threads</a>
      ${cats.map(c => `<a class="${cat === c.id ? "active" : ""}" href="#/forum/c/${c.id}">${esc(c.name)}</a>`).join("")}
    </nav>
  </aside>
  <section>
    <div class="forum-head">
      <div>
        <h1>${cat ? esc(catName(cat)) : "Community forum"}</h1>
        <p class="muted">${cat ? esc((cats.find(c => c.id === cat) || {}).desc || "") : "Ask questions, share builds, and post launch reports."}</p>
      </div>
    </div>
    <div id="composer"></div>
    <div class="thread-list">
      ${threads.length ? threads.map(t => `
        <div class="card thread-row">
          ${voteBtn(t.id, t.votes || 0)}
          <a class="thread-main" href="#/forum/t/${t.id}">
            <h3>${esc(t.title)}</h3>
            <p class="muted small">${avatar(t.author, "sm")} ${esc(userByHandle(t.author).name)} · ${timeAgo(t.created)} · <span class="pill pill-sm">${esc(catName(t.category))}</span></p>
          </a>
          <span class="reply-count" title="Replies">💬 ${t.replies.length}</span>
        </div>`).join("") : `<div class="card empty">No threads here yet. Start one!</div>`}
    </div>
  </section>
</div>`;
  }

  function composerHtml() {
    return `
<form class="card composer" data-form="thread">
  <h3>Start a thread</h3>
  <label>Title<input name="title" required maxlength="120" placeholder="What's your question or topic?"></label>
  <label>Category
    <select name="category">${D.forum.categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select>
  </label>
  <label>Post<textarea name="body" required rows="4" placeholder="Add details: your rocket, motor, what you've tried…"></textarea></label>
  <div class="row-end"><button type="button" class="btn btn-ghost" data-action="cancel-thread">Cancel</button><button class="btn btn-primary">Post thread</button></div>
</form>`;
  }

  function viewThread(id) {
    const t = allThreads().find(x => x.id === id);
    if (!t) return viewNotFound();
    return `
<div class="container page narrow">
  <nav class="crumbs">${threadCrumbs(t)}</nav>
  <article class="card post op" data-post="${esc(t.id)}">
    ${voteBtn(t.id, t.votes || 0)}
    <div class="post-main">${postHtml(t.id, t)}</div>
  </article>
  <h2 class="section-title left">${t.replies.length} ${t.replies.length === 1 ? "reply" : "replies"}</h2>
  ${t.replies.map((r, i) => replyHtml(t.id, r, i)).join("")}
  <form class="card composer" data-form="reply" data-thread="${t.id}">
    <label>Add a reply<textarea name="body" required rows="3" placeholder="Share what you know…"></textarea></label>
    <div class="row-end"><button class="btn btn-primary">Reply</button></div>
  </form>
</div>`;
  }

  // ---------- Friends ----------

  function viewFriends() {
    const friends = state.friends.map(userByHandle);
    const requests = state.requests.map(userByHandle);
    const suggestions = D.users.filter(u => !state.friends.includes(u.handle) && !state.requests.includes(u.handle));
    const board = friends.concat([{ handle: "you", name: "You", xp: state.xp, club: "" }]).sort((a, b) => b.xp - a.xp);

    return `
<div class="container page">
  <h1>Friends</h1>
  <p class="muted">Follow fellow rocketeers, see what they're learning, and compare progress.</p>
  <div class="friends-layout">
    <div>
      ${requests.length ? `
      <h2 class="section-title left">Friend requests</h2>
      ${requests.map(u => `
        <div class="card person">
          ${avatar(u.handle)}
          <div class="person-info"><strong>${esc(u.name)}</strong><span class="muted small">@${esc(u.handle)} · ${esc(u.club)}</span></div>
          <div class="person-actions">
            <button class="btn btn-primary btn-sm" data-action="accept" data-h="${u.handle}">Accept</button>
            <button class="btn btn-ghost btn-sm" data-action="decline" data-h="${u.handle}">Decline</button>
          </div>
        </div>`).join("")}` : ""}

      <h2 class="section-title left">Your friends (${friends.length})</h2>
      ${friends.length ? friends.map(u => `
        <div class="card person">
          ${avatar(u.handle)}
          <div class="person-info">
            <strong>${esc(u.name)} ${u.online ? `<span class="dot-online" title="Online"></span>` : ""}</strong>
            <span class="muted small">@${esc(u.handle)} · ${esc(u.club)} · ${esc(u.level || "")}</span>
          </div>
          <div class="person-actions">
            <span class="small muted">${u.xp} XP</span>
            <button class="btn btn-ghost btn-sm" data-action="unfriend" data-h="${u.handle}">Remove</button>
          </div>
        </div>`).join("") : `<div class="card empty">No friends yet. Add someone below.</div>`}

      <h2 class="section-title left">People you may know</h2>
      <input class="search" type="search" placeholder="Search by name, handle, or club" data-action="search-people" aria-label="Search people">
      <div id="suggestions">
        ${suggestionList(suggestions)}
      </div>
    </div>

    <aside>
      <div class="card">
        <h3>Leaderboard</h3>
        <p class="muted small">You and your friends, ranked by XP.</p>
        <ol class="leaderboard">
          ${board.map((u, i) => `<li class="${u.handle === "you" ? "me" : ""}"><span class="rank">${i + 1}</span>${avatar(u.handle, "sm")}<span class="lb-name">${esc(u.name)}</span><span class="lb-xp">${u.xp}</span></li>`).join("")}
        </ol>
      </div>
    </aside>
  </div>
</div>`;
  }

  function suggestionList(list) {
    if (!list.length) return `<div class="card empty">No matches.</div>`;
    return list.map(u => {
      const sent = state.sent.includes(u.handle);
      return `
        <div class="card person">
          ${avatar(u.handle)}
          <div class="person-info"><strong>${esc(u.name)}</strong><span class="muted small">@${esc(u.handle)} · ${esc(u.club)}</span></div>
          <div class="person-actions">
            ${sent ? `<span class="small muted">Request sent</span>` : `<button class="btn btn-ghost btn-sm" data-action="add-friend" data-h="${u.handle}">+ Add friend</button>`}
          </div>
        </div>`;
    }).join("");
  }

  // The page itself is built by sim-ui.js once this container is in place.
  function viewSimulator() {
    return `<h1 class="skip">Rocket simulator</h1><div id="sim"></div>`;
  }

  // ---------- Account (mockup) ----------
  // There is no server: "logging in" only remembers a name and email in this
  // browser. Passwords are never read or stored.

  function viewLogin(signup) {
    if (state.user) return `
<div class="container page auth"><div class="card center">
  <h1>You're logged in</h1>
  <p class="muted">${esc(state.user.name)} · ${esc(state.user.email)}</p>
  <a class="btn btn-primary block" href="#/learn">Go to dashboard</a>
</div></div>`;
    return `
<div class="container page auth">
  <div class="card">
    <h1>${signup ? "Create your account" : "Log in"}</h1>
    <p class="note">This is a demo. Any details work, so don't enter a real password.</p>
    <form class="composer" data-form="login">
      ${signup ? `<label>Name<input name="name" required maxlength="40" autocomplete="off"></label>` : ""}
      <label>Email<input name="email" type="email" required maxlength="80" autocomplete="off" placeholder="you@example.com"></label>
      <label>Password<input type="password" required autocomplete="off"></label>
      <button class="btn btn-primary block">${signup ? "Create account" : "Log in"}</button>
    </form>
    <p class="small muted center">${signup ? `Already have an account? <a href="#/login">Log in</a>` : `New here? <a href="#/signup">Create an account</a>`}</p>
  </div>
</div>`;
  }

  function viewPlans() {
    return `
<div class="container page">
  <div class="center">
    <h1>Plans</h1>
    <p class="lead">You're on the Free plan. Upgrade when you're ready for bigger rockets.</p>
  </div>
  <div class="plans">
    ${D.plans.map(p => {
      const current = p.id === D.currentPlan;
      return `
    <section class="card plan ${current ? "current" : ""}">
      <div class="plan-head"><h2>${esc(p.name)}</h2>${current ? `<span class="pill pill-soon">Current plan</span>` : ""}</div>
      <p class="plan-price"><strong>$${p.price}</strong> <span class="muted">${esc(p.per)}</span></p>
      <p class="muted">${esc(p.blurb)}</p>
      <ul>${p.features.map(f => `<li>${esc(f)}</li>`).join("")}</ul>
      ${current ? `<button class="btn btn-ghost block" disabled>Your plan</button>` : `<button class="btn btn-primary block" data-action="upgrade" data-plan="${esc(p.name)}">Choose ${esc(p.name)}</button>`}
    </section>`;
    }).join("")}
  </div>
  <p class="small muted center">Preview only. Paid plans aren't on sale yet, and prices may change.</p>
</div>`;
  }

  function renderUserMenu() {
    const u = state.user, plan = D.plans.find(p => p.id === D.currentPlan).name;
    document.getElementById("user-menu").innerHTML = `
      <summary aria-label="Account menu">${u ? avatar(D.me.handle) : `<span class="avatar guest" aria-hidden="true">G</span>`}<span class="user-name">${u ? esc(u.name) : "Guest"}</span><span class="plan-tag">${esc(plan)}</span></summary>
      <div class="user-drop">
        <p><strong>${u ? esc(u.name) : "Browsing as a guest"}</strong><br><span class="small muted">${u ? esc(u.email) : "Log in to show your name"}</span></p>
        ${u ? "" : `<a href="#/login">Log in</a><a href="#/signup">Create an account</a>`}
        <a href="#/plans">Plans</a>
        ${u ? `<button data-action="logout">Log out</button>` : ""}
      </div>`;
    document.getElementById("user-menu").open = false;
  }

  function viewNotFound() {
    return `
<div class="container page narrow center">
  <h1>Lost in orbit</h1>
  <p class="lead">We couldn't find that page.</p>
  <a class="btn btn-primary" href="#/learn">Go to dashboard</a>
</div>`;
  }

  // ---------- Router ----------

  function route() {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const [a, b, c] = parts;
    let html, nav = a || "home";

    if (!a) html = viewLanding();
    else if (a === "learn") html = viewDashboard();
    else if (a === "course") html = viewCourses();
    else if (a === "module") html = viewModule(b), nav = "course";
    else if (a === "cheats") html = viewCheats(b), nav = "course";
    else if (a === "lesson") html = viewLesson(b, c), nav = "course";
    else if (a === "quiz") html = viewQuiz(b), nav = "course";
    else if (a === "achievements") html = viewAchievements();
    else if (a === "clubs") html = viewClubs();
    else if (Object.prototype.hasOwnProperty.call(window.RC_PAGES, a)) html = viewPage(a);
    else if (a === "forum" && b === "t") html = viewThread(c);
    else if (a === "forum" && b === "c") html = viewForum(c);
    else if (a === "forum") html = viewForum();
    else if (a === "friends") html = viewFriends();
    else if (a === "simulator") html = viewSimulator();
    else if (a === "altitudes") html = "";
    else if (a === "plans") html = viewPlans();
    else if (a === "login" || a === "signup") html = viewLogin(a === "signup");
    else html = viewNotFound();

    closeClubs();
    app.innerHTML = html;
    // Set before mounting: the simulator measures the space it has.
    document.body.classList.toggle("on-sim", a === "simulator");
    document.body.classList.toggle("on-flow", ["course", "altitudes", "clubs"].includes(a));
    if (a === "altitudes") window.RC_ALTITUDES.mount(app, { sawStation: () => award("sightseer") });
    if (a === "course") mountFlow();
    if (a === "clubs") mountClubs();
    if (a !== "simulator" && document.fullscreenElement) document.exitFullscreen();
    renderUserMenu();
    if (a === "simulator") {
      window.RC_SIM_UI.mount(app, {
        store: state.sim,
        persist: save,
        flew,
        notify: (icon, text) => toast(`<span class="toast-icon">${icon}</span><span>${esc(text)}</span>`)
      });
    }
    document.querySelectorAll(".site-nav a").forEach(el => el.classList.toggle("active", el.dataset.nav === nav));
    const more = document.getElementById("more-menu");
    more.open = false;
    more.classList.toggle("active", !!more.querySelector("a.active"));
    document.body.classList.toggle("on-landing", !a);
    renderChips();
    document.querySelector(".site-nav").classList.remove("open");

    const h1 = app.querySelector("h1");
    const title = h1 ? h1.textContent.trim() : "";
    document.title = a && title ? `${title} · RocketCraft` : "RocketCraft · Learn rocketry";
  }

  function rerender(keepScroll) {
    const y = window.scrollY;
    route();
    if (keepScroll) window.scrollTo(0, y);
  }

  window.addEventListener("hashchange", e => {
    // Leaving the quiz resets it, so a return visit starts fresh.
    if (!location.hash.startsWith("#/quiz/")) quiz = null;
    route();
    window.scrollTo({ top: 0, behavior: "instant" });
    // Switching between forum tabs is instant.
    const forumTab = url => /#\/forum(\/c\/[^/]+)?\/?$/.test(url);
    if (!(forumTab(e.oldURL) && forumTab(e.newURL))) enterPage();
  });

  // Fades the new page in. Pages that scroll also rise a little. Full-window ones, like the simulator, stay put.
  function enterPage() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    app.getAnimations().forEach(x => x.cancel());
    const still = document.body.matches(".on-sim, .on-flow");
    app.animate([{ opacity: 0, transform: still ? "none" : "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(.2, .7, .3, 1)" });
  }

  // ---------- Events ----------

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    // Any click outside the open course map popover closes it.
    const closed = e.target.closest(".node-pop") ? null : closeNode();
    for (const id of ["user-menu", "more-menu"]) if (!e.target.closest("#" + id)) document.getElementById(id).open = false;
    if (!el) return;
    const act = el.dataset.action;

    if (act === "node") {
      if (el === closed) return;
      el.insertAdjacentHTML("afterend", nodePopover(el));
      el.setAttribute("aria-expanded", "true");
      el.nextElementSibling.scrollIntoView({ block: "nearest" });
      return;
    }

    if (act === "complete-lesson") {
      const key = el.dataset.mod + "/" + el.dataset.lesson;
      if (!state.lessonsDone[key]) {
        state.lessonsDone[key] = true;
        state.xp += 20;
        const hour = new Date().getHours();
        learnedToday();
        if (hour >= 22 || hour < 5) award("night-launch");
        save();
      }
      location.hash = `#/module/${el.dataset.mod}`;
    }

    else if (act === "pick" && quiz && quiz.picked === null) {
      const m = moduleById(quiz.modId);
      const k = Number(el.dataset.k);
      const ok = k === m.quiz.questions[quiz.i].answer;
      quiz.picked = k;
      if (ok) quiz.correct++;
      quiz.answers.push({ qi: quiz.i, picked: k, ok });
      rerender(true);
    }

    else if (act === "next-q" && quiz) {
      quiz.i++;
      quiz.picked = null;
      if (quiz.i >= quiz.total) finishQuiz(moduleById(quiz.modId));
      rerender(false);
      window.scrollTo(0, 0);
    }

    else if (act === "retake") {
      startQuiz(el.dataset.mod);
      rerender(false);
    }

    else if (act === "vote") {
      const k = el.dataset.key;
      const on = !state.votes[k], count = el.querySelector("span");
      if (on) state.votes[k] = 1; else delete state.votes[k];
      save();
      // Update just this button, so a half-written reply isn't lost.
      el.classList.toggle("on", on);
      el.setAttribute("aria-pressed", on);
      count.textContent = Number(count.textContent) + (on ? 1 : -1);
    }

    else if (act === "edit-post") {
      const card = el.closest("[data-post]"), box = card.querySelector(".post-main");
      box.innerHTML = editHtml(myPost(card.dataset.post));
      box.querySelector("input, textarea").focus();
    }

    else if (act === "cancel-edit") closeEdit(el.closest("[data-post]"));

    else if (act === "new-thread") {
      const c = document.getElementById("composer");
      c.innerHTML = composerHtml();
      const cat = location.hash.split("/")[3];
      if (cat) c.querySelector("select").value = cat;
      c.querySelector("input").focus();
    }

    else if (act === "cancel-thread") {
      document.getElementById("composer").innerHTML = "";
    }

    else if (act === "accept") {
      const h = el.dataset.h;
      state.requests = state.requests.filter(x => x !== h);
      if (!state.friends.includes(h)) state.friends.push(h);
      save();
      toast(`<span class="toast-icon">🤝</span><span>You and ${esc(userByHandle(h).name)} are now friends.</span>`);
      award("wingmate");
      rerender(true);
    }

    else if (act === "decline") {
      state.requests = state.requests.filter(x => x !== el.dataset.h);
      save();
      rerender(true);
    }

    else if (act === "unfriend") {
      state.friends = state.friends.filter(x => x !== el.dataset.h);
      save();
      rerender(true);
    }

    else if (act === "add-friend") {
      state.sent.push(el.dataset.h);
      save();
      toast(`<span class="toast-icon">📨</span><span>Friend request sent to ${esc(userByHandle(el.dataset.h).name)}.</span>`);
      el.outerHTML = `<span class="small muted">Request sent</span>`;
    }

    else if (act === "upgrade") {
      toast(`<span class="toast-icon">💳</span><span>${esc(el.dataset.plan)} isn't on sale yet. You're still on the Free plan.</span>`);
    }

    else if (act === "logout") {
      state.user = null;
      save();
      toast(`<span class="toast-icon">👋</span><span>You're logged out. Your progress is still saved in this browser.</span>`);
      location.hash = "#/";
      route();
    }

    else if (act === "print") window.print();

    else if (act === "show-club") clubMarks[el.dataset.club].openPopup();

    else if (act === "locate") {
      const sorry = () => toast(`<span class="toast-icon">📍</span><span>We couldn't get your location. Pick the closest city instead.</span>`);
      if (!navigator.geolocation) return sorry();
      el.disabled = true;
      el.textContent = "Finding you…";
      const done = pos => {
        if (pos) here = [pos.coords.latitude, pos.coords.longitude]; else sorry();
        if (location.hash === "#/clubs") rerender(true);
      };
      navigator.geolocation.getCurrentPosition(done, () => done(null), { timeout: 10000, maximumAge: 600000 });
    }

    else if (act === "discord") {
      document.getElementById("more-menu").open = false;
      if (D.discord) return; // it's a normal link
      e.preventDefault();
      toast(`<span class="toast-icon">💬</span><span>Our Discord isn't open yet. Use the <a href="#/forum">forum</a> for now.</span>`);
    }

    else if (act === "menu") {
      document.querySelector(".site-nav").classList.toggle("open");
    }
  });

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    const menu = document.querySelector("#more-menu[open], #user-menu[open]");
    if (menu) { menu.open = false; menu.querySelector("summary").focus(); return; }
    const btn = closeNode();
    if (btn) btn.focus();
  });

  document.addEventListener("input", e => {
    if (e.target.dataset.action !== "search-people") return;
    const q = e.target.value.trim().toLowerCase();
    const pool = D.users.filter(u => !state.friends.includes(u.handle) && !state.requests.includes(u.handle));
    const list = pool.filter(u => !q || (u.name + " " + u.handle + " " + u.club).toLowerCase().includes(q));
    document.getElementById("suggestions").innerHTML = suggestionList(list);
  });

  document.addEventListener("change", e => {
    if (e.target.id !== "club-area" || !e.target.value) return;
    here = null;
    state.area = e.target.value;
    save();
    rerender(true);
    document.getElementById("club-area").focus({ preventScroll: true });
  });

  document.addEventListener("submit", e => {
    const f = e.target;
    if (!f.dataset.form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(f));
    const now = new Date().toISOString();

    if (f.dataset.form === "contact") {
      f.reset();
      toast(`<span class="toast-icon">✉️</span><span>This is a demo, so your message wasn't sent.</span>`);
    } else if (f.dataset.form === "login") {
      const email = data.email.trim();
      state.user = { email, name: (data.name || "").trim() || email.split("@")[0] };
      save();
      toast(`<span class="toast-icon">👋</span><span>Welcome, ${esc(state.user.name)}!</span>`);
      location.hash = "#/learn";
    } else if (f.dataset.form === "thread") {
      const id = "u" + Date.now();
      state.posts.unshift({ id, category: data.category, author: D.me.handle, title: data.title.trim(), body: data.body.trim(), created: now, votes: 0 });
      save();
      location.hash = "#/forum/t/" + id;
    } else if (f.dataset.form === "edit-post") {
      const card = f.closest("[data-post]"), p = myPost(card.dataset.post), body = data.body.trim(), title = (data.title || "").trim();
      if (!body || (p.title && !title)) return;
      if (body !== p.body || (p.title && (title !== p.title || data.category !== p.category))) {
        p.body = body;
        if (p.title) { p.title = title; p.category = data.category; }
        p.edited = now;
        save();
      }
      closeEdit(card);
      if (p.title) document.querySelector(".crumbs").innerHTML = threadCrumbs(p);
    } else if (f.dataset.form === "reply") {
      const id = f.dataset.thread, body = data.body.trim(), box = f.closest(".discussion");
      if (!body) return;
      (state.replies[id] = state.replies[id] || []).push({ author: D.me.handle, body, created: now, votes: 0 });
      save();
      if (!box) return rerender(true);
      box.outerHTML = discussionHtml(id);
      document.querySelector("#discussion .post:last-child").scrollIntoView({ block: "nearest" });
    }
  });

  if (D.discord) document.querySelectorAll("[data-action=discord]").forEach(a => Object.assign(a, { href: D.discord, target: "_blank", rel: "noopener" }));

  document.getElementById("reset-progress").addEventListener("click", e => {
    e.preventDefault();
    state = defaultState();
    quiz = null;
    flowView = {};
    save();
    toast(`<span class="toast-icon">🔄</span><span>Demo progress reset.</span>`);
    route();
  });

  save(); // gives out anything earned before an achievement existed
  route();
})();
