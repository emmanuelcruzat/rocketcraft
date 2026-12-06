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
      replies: {},       // threadId -> [reply]
      votes: {},         // "threadId" or "threadId/index" -> 1
      friends: D.friends.slice(),
      requests: D.friendRequests.slice(),
      sent: []
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY));
      return Object.assign(defaultState(), saved || {});
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  // ---------- Helpers ----------

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function moduleById(id) { return D.modules.find(m => m.id === id); }
  function userByHandle(h) {
    if (h === D.me.handle) return { handle: h, name: D.me.name, club: "", xp: state.xp };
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
    if (!m.lessons.length) return { done: 0, total: 0, pct: 0 };
    const done = m.lessons.filter(l => state.lessonsDone[m.id + "/" + l.id]).length;
    const quizPassed = (state.quizBest[m.id] || 0) >= m.quiz.passPercent;
    const total = m.lessons.length + 1;
    const count = done + (quizPassed ? 1 : 0);
    return { done, total, count, quizPassed, pct: Math.round((count / total) * 100) };
  }

  function progressBar(pct, label) {
    return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label || "Progress")}"><span style="width:${pct}%"></span></div>`;
  }

  let toastTimer;
  function toast(html) {
    const el = document.getElementById("toast");
    el.innerHTML = html;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function award(id) {
    if (state.achievements[id]) return;
    const a = D.achievements.find(x => x.id === id);
    state.achievements[id] = new Date().toISOString();
    state.xp += 50;
    save();
    toast(`<span class="toast-icon">${a.icon}</span><span><strong>Achievement unlocked: ${esc(a.title)}</strong><br>${esc(a.desc)} +50 XP</span>`);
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
      <p class="fine">Preview build: Module 1 is open now. No account needed.</p>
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
    <div class="feature"><div class="feature-icon">📘</div><h3>Guided lessons</h3><p>Short, focused readings that build from Newton's laws to high-power certification.</p></div>
    <div class="feature"><div class="feature-icon">🎯</div><h3>Quizzes and achievements</h3><p>Check what you've learned, earn XP, and track your progress through each module.</p></div>
    <div class="feature"><div class="feature-icon">🛰️</div><h3>Flight simulator</h3><p>Design a rocket and predict its altitude and stability before you build. <em>Coming soon.</em></p></div>
    <div class="feature"><div class="feature-icon">💬</div><h3>Community forum</h3><p>Ask build questions, share launch reports, and connect with clubs near you.</p></div>
  </div>
</section>

<section class="band">
  <div class="container section split">
    <div>
      <p class="eyebrow">Available now</p>
      <h2>Module ${m.number}: ${esc(m.title)}</h2>
      <p>${esc(m.blurb)}</p>
      <ol class="lesson-mini">
        ${m.lessons.map(l => `<li><strong>${esc(l.title)}</strong> <span class="muted">· ${l.minutes} min</span></li>`).join("")}
        <li><strong>Module quiz</strong> <span class="muted">· ${m.quiz.questions.length} questions</span></li>
      </ol>
      <a class="btn btn-primary" href="#/module/${m.id}">Open Module 1</a>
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
  <p class="lead">Start with Module 1. It takes about ${m.minutes} minutes.</p>
  <a class="btn btn-primary btn-lg" href="#/learn">Go to my dashboard</a>
</section>`;
  }

  function viewDashboard() {
    const earned = D.achievements.filter(a => state.achievements[a.id]);
    // Continue where the user left off: first unfinished lesson, else the quiz.
    let next = null;
    for (const m of D.modules.filter(x => x.available)) {
      const l = m.lessons.find(l => !state.lessonsDone[m.id + "/" + l.id]);
      if (l) { next = { href: `#/lesson/${m.id}/${l.id}`, label: l.title, mod: m }; break; }
      if (!moduleProgress(m).quizPassed) { next = { href: `#/quiz/${m.id}`, label: "Module quiz", mod: m }; break; }
    }

    return `
<div class="container page">
  <div class="dash-head">
    <div>
      <h1>Welcome back, rocketeer</h1>
      <p class="muted">Pick up where you left off, or explore what's coming next.</p>
    </div>
    <div class="stats">
      <div class="stat"><span class="stat-num">${state.xp}</span><span class="stat-label">XP</span></div>
      <div class="stat"><span class="stat-num">${Object.keys(state.lessonsDone).length}</span><span class="stat-label">Lessons</span></div>
      <div class="stat"><span class="stat-num">${earned.length}/${D.achievements.length}</span><span class="stat-label">Badges</span></div>
    </div>
  </div>

  ${next ? `
  <a class="card continue" href="${next.href}">
    <div>
      <p class="eyebrow">Continue · Module ${next.mod.number}</p>
      <h2>${esc(next.label)}</h2>
    </div>
    <span class="btn btn-primary">Continue →</span>
  </a>` : `
  <div class="card continue done">
    <div><p class="eyebrow">All caught up</p><h2>You've finished every available module 🎉</h2><p class="muted">New modules are on the way.</p></div>
  </div>`}

  <h2 class="section-title left">Modules</h2>
  <div class="grid grid-2">
    ${D.modules.map(moduleCard).join("")}
  </div>

  <h2 class="section-title left">Achievements</h2>
  <div class="badges">
    ${D.achievements.map(a => `
      <div class="badge ${state.achievements[a.id] ? "earned" : ""}" title="${esc(a.desc)}">
        <span class="badge-icon">${a.icon}</span>
        <strong>${esc(a.title)}</strong>
        <span class="muted small">${esc(a.desc)}</span>
      </div>`).join("")}
  </div>
</div>`;
  }

  function moduleCard(m) {
    if (!m.available) {
      return `
<div class="card module-card locked">
  <div class="module-num">${m.number}</div>
  <div class="module-body">
    <h3>${esc(m.title)}</h3>
    <p class="muted">${esc(m.blurb)}</p>
    <div class="meta"><span class="pill">${m.level}</span><span class="pill pill-soon">Coming soon</span></div>
  </div>
</div>`;
    }
    const p = moduleProgress(m);
    return `
<a class="card module-card" href="#/module/${m.id}">
  <div class="module-num">${m.number}</div>
  <div class="module-body">
    <h3>${esc(m.title)}</h3>
    <p class="muted">${esc(m.blurb)}</p>
    <div class="meta"><span class="pill">${m.level}</span><span class="muted small">${m.lessons.length} lessons + quiz · ${m.minutes} min</span></div>
    ${progressBar(p.pct, m.title + " progress")}
    <span class="small muted">${p.pct}% complete</span>
  </div>
</a>`;
  }

  function viewModule(id) {
    const m = moduleById(id);
    if (!m || !m.available) return viewNotFound();
    const p = moduleProgress(m);
    const best = state.quizBest[m.id];
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/learn">Dashboard</a> / <span>Module ${m.number}</span></nav>
  <p class="eyebrow">Module ${m.number} · ${m.level}</p>
  <h1>${esc(m.title)}</h1>
  <p class="lead">${esc(m.blurb)}</p>
  ${progressBar(p.pct, "Module progress")}
  <p class="small muted">${p.count} of ${p.total} steps complete</p>

  <ol class="steps">
    ${m.lessons.map((l, i) => {
      const done = state.lessonsDone[m.id + "/" + l.id];
      return `
      <li class="step ${done ? "done" : ""}">
        <a href="#/lesson/${m.id}/${l.id}">
          <span class="step-dot">${done ? "✓" : i + 1}</span>
          <span class="step-text"><strong>${esc(l.title)}</strong><span class="muted small">${esc(l.summary)} · ${l.minutes} min read</span></span>
          <span class="step-go">${done ? "Review" : "Start"}</span>
        </a>
      </li>`;
    }).join("")}
    <li class="step quiz-step ${p.quizPassed ? "done" : ""}">
      <a href="#/quiz/${m.id}">
        <span class="step-dot">${p.quizPassed ? "✓" : "?"}</span>
        <span class="step-text"><strong>Module quiz</strong><span class="muted small">${m.quiz.questions.length} questions · pass with ${m.quiz.passPercent}%${best != null ? ` · best score ${best}%` : ""}</span></span>
        <span class="step-go">${best != null ? "Retake" : "Take quiz"}</span>
      </a>
    </li>
  </ol>
</div>`;
  }

  function viewLesson(modId, lessonId) {
    const m = moduleById(modId);
    if (!m || !m.available) return viewNotFound();
    const idx = m.lessons.findIndex(l => l.id === lessonId);
    if (idx < 0) return viewNotFound();
    const l = m.lessons[idx];
    const prev = m.lessons[idx - 1];
    const nextL = m.lessons[idx + 1];
    const done = state.lessonsDone[m.id + "/" + l.id];
    const nextHref = nextL ? `#/lesson/${m.id}/${nextL.id}` : `#/quiz/${m.id}`;
    const nextLabel = nextL ? `Next: ${esc(nextL.title)}` : "Take the module quiz";

    return `
<div class="container page lesson-layout">
  <aside class="lesson-nav">
    <a class="small muted" href="#/module/${m.id}">← Module ${m.number}</a>
    <h4>${esc(m.title)}</h4>
    <ol>
      ${m.lessons.map(x => `<li class="${x.id === l.id ? "current" : ""} ${state.lessonsDone[m.id + "/" + x.id] ? "done" : ""}"><a href="#/lesson/${m.id}/${x.id}">${esc(x.title)}</a></li>`).join("")}
      <li class="${moduleProgress(m).quizPassed ? "done" : ""}"><a href="#/quiz/${m.id}">Module quiz</a></li>
    </ol>
  </aside>
  <article class="lesson">
    <nav class="crumbs"><a href="#/learn">Dashboard</a> / <a href="#/module/${m.id}">Module ${m.number}</a> / <span>Lesson ${idx + 1}</span></nav>
    <p class="eyebrow">Lesson ${idx + 1} of ${m.lessons.length} · ${l.minutes} min read</p>
    <h1>${esc(l.title)}</h1>
    <div class="prose">${l.body}</div>
    <div class="lesson-foot">
      ${prev ? `<a class="btn btn-ghost" href="#/lesson/${m.id}/${prev.id}">← ${esc(prev.title)}</a>` : `<span></span>`}
      ${done
        ? `<a class="btn btn-primary" href="${nextHref}">${nextLabel} →</a>`
        : `<button class="btn btn-primary" data-action="complete-lesson" data-mod="${m.id}" data-lesson="${l.id}" data-next="${nextHref}">Mark complete and continue →</button>`}
    </div>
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
    if (!quiz || quiz.modId !== modId) startQuiz(modId);

    if (quiz.i >= quiz.total) return viewQuizResult(m);

    const q = m.quiz.questions[quiz.i];
    const answered = quiz.picked !== null;
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/learn">Dashboard</a> / <a href="#/module/${m.id}">Module ${m.number}</a> / <span>Quiz</span></nav>
  <div class="quiz-head">
    <p class="eyebrow">Module ${m.number} quiz</p>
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

  function viewQuizResult(m) {
    const pct = Math.round((quiz.correct / quiz.total) * 100);
    const passed = pct >= m.quiz.passPercent;
    const missed = quiz.answers.filter(a => !a.ok);
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/learn">Dashboard</a> / <a href="#/module/${m.id}">Module ${m.number}</a> / <span>Quiz results</span></nav>
  <div class="card result ${passed ? "pass" : "fail"}">
    <div class="score-ring" style="--pct:${pct}"><span>${pct}%</span></div>
    <div>
      <h1>${passed ? (pct === 100 ? "Perfect flight! 🏆" : "You passed! 🚀") : "Almost there"}</h1>
      <p>You got <strong>${quiz.correct} of ${quiz.total}</strong> right. ${passed ? "Module complete." : `You need ${m.quiz.passPercent}% to pass. Review the lessons and try again.`}</p>
      <div class="hero-actions">
        <button class="btn ${passed ? "btn-ghost" : "btn-primary"}" data-action="retake" data-mod="${m.id}">Retake quiz</button>
        <a class="btn ${passed ? "btn-primary" : "btn-ghost"}" href="#/learn">Back to dashboard</a>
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
    save();
    if (pct >= m.quiz.passPercent) award("quiz-pass");
    if (pct === 100) award("quiz-perfect");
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
    const cat = D.forum.categories.find(c => c.id === t.category);
    const baseCount = (D.forum.threads.find(x => x.id === id) || { replies: [] }).replies.length;
    return `
<div class="container page narrow">
  <nav class="crumbs"><a href="#/forum">Forum</a> / <a href="#/forum/c/${t.category}">${esc(cat ? cat.name : t.category)}</a></nav>
  <article class="card post op">
    ${voteBtn(t.id, t.votes || 0)}
    <div>
      <h1>${esc(t.title)}</h1>
      <p class="muted small">${avatar(t.author, "sm")} <a href="#/friends">${esc(userByHandle(t.author).name)}</a> · ${timeAgo(t.created)}</p>
      <div class="post-body">${esc(t.body)}</div>
    </div>
  </article>
  <h2 class="section-title left">${t.replies.length} ${t.replies.length === 1 ? "reply" : "replies"}</h2>
  ${t.replies.map((r, i) => `
    <div class="card post">
      ${voteBtn(t.id + "/" + i, i < baseCount ? (r.votes || 0) : 0)}
      <div>
        <p class="muted small">${avatar(r.author, "sm")} ${esc(userByHandle(r.author).name)} · ${timeAgo(r.created)}</p>
        <div class="post-body">${esc(r.body)}</div>
      </div>
    </div>`).join("")}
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

  function viewSimulator() {
    return `
<div class="container page narrow center">
  <div class="sim-art" aria-hidden="true">🛰️</div>
  <h1>Flight simulator</h1>
  <p class="lead">Design a rocket, choose a motor, and see its predicted altitude, speed, and stability margin before you build. The simulator is in development and will arrive with Module 2.</p>
  <a class="btn btn-primary" href="#/learn">Back to lessons</a>
</div>`;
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
    else if (a === "module") html = viewModule(b), nav = "learn";
    else if (a === "lesson") html = viewLesson(b, c), nav = "learn";
    else if (a === "quiz") html = viewQuiz(b), nav = "learn";
    else if (a === "forum" && b === "t") html = viewThread(c);
    else if (a === "forum" && b === "c") html = viewForum(c);
    else if (a === "forum") html = viewForum();
    else if (a === "friends") html = viewFriends();
    else if (a === "simulator") html = viewSimulator();
    else html = viewNotFound();

    app.innerHTML = html;
    document.querySelectorAll(".site-nav a").forEach(el => el.classList.toggle("active", el.dataset.nav === nav));
    document.body.classList.toggle("on-landing", !a);
    document.getElementById("nav-xp").textContent = state.xp + " XP";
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

  window.addEventListener("hashchange", () => {
    // Leaving the quiz resets it, so a return visit starts fresh.
    if (!location.hash.startsWith("#/quiz/")) quiz = null;
    route();
    window.scrollTo(0, 0);
  });

  // ---------- Events ----------

  document.addEventListener("click", e => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const act = el.dataset.action;

    if (act === "complete-lesson") {
      const m = moduleById(el.dataset.mod);
      const key = el.dataset.mod + "/" + el.dataset.lesson;
      if (!state.lessonsDone[key]) {
        state.lessonsDone[key] = true;
        state.xp += 20;
        save();
        award("first-lesson");
        if (m.lessons.every(l => state.lessonsDone[m.id + "/" + l.id])) award("module-reader");
      }
      location.hash = el.dataset.next;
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
      if (state.votes[k]) delete state.votes[k]; else state.votes[k] = 1;
      save();
      rerender(true);
    }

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

    else if (act === "menu") {
      document.querySelector(".site-nav").classList.toggle("open");
    }
  });

  document.addEventListener("input", e => {
    if (e.target.dataset.action !== "search-people") return;
    const q = e.target.value.trim().toLowerCase();
    const pool = D.users.filter(u => !state.friends.includes(u.handle) && !state.requests.includes(u.handle));
    const list = pool.filter(u => !q || (u.name + " " + u.handle + " " + u.club).toLowerCase().includes(q));
    document.getElementById("suggestions").innerHTML = suggestionList(list);
  });

  document.addEventListener("submit", e => {
    const f = e.target;
    if (!f.dataset.form) return;
    e.preventDefault();
    const data = Object.fromEntries(new FormData(f));
    const now = new Date().toISOString();

    if (f.dataset.form === "thread") {
      const id = "u" + Date.now();
      state.posts.unshift({ id, category: data.category, author: D.me.handle, title: data.title.trim(), body: data.body.trim(), created: now, votes: 0 });
      save();
      award("first-post");
      location.hash = "#/forum/t/" + id;
    } else if (f.dataset.form === "reply") {
      const id = f.dataset.thread;
      (state.replies[id] = state.replies[id] || []).push({ author: D.me.handle, body: data.body.trim(), created: now, votes: 0 });
      save();
      rerender(true);
    }
  });

  document.getElementById("reset-progress").addEventListener("click", e => {
    e.preventDefault();
    state = defaultState();
    quiz = null;
    save();
    toast(`<span class="toast-icon">🔄</span><span>Demo progress reset.</span>`);
    route();
  });

  route();
})();
