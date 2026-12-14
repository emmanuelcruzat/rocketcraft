// The homepage. The flight chart at the top is the real simulator flying the First Flight
// starter rocket, and the question further down comes from the Fundamentals quiz.
//
// view({ started }) returns the HTML, and mount(el) draws the chart and connects the buttons.

(function () {
  "use strict";
  const MOTORS = [{ id: "estes-a8", delay: 3 }, { id: "estes-b6", delay: 4 }, { id: "estes-c6", delay: 5 }];
  const PATH = ["fundamentals", "design-sim", "level1", "level2", "level3", "spaceshot"];
  const GROUND = 36; // height of the grass, also in style.css
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const D = () => window.RC_DATA, course = id => D().modules.find(m => m.id === id);
  const question = () => course("fundamentals").quiz.questions.find(q => q.q.includes("C6-5"));

  let flights = null, picked = 1;
  function fly() {
    const SIM = window.RC_SIM, rocket = window.RC_SIM_UI.STARTERS[0];
    flights = flights || MOTORS.map(motor => ({ name: SIM.motorById(motor.id).name, ...SIM.simulate({ ...JSON.parse(JSON.stringify(rocket)), motor }).flight }));
    return flights;
  }

  function view({ started }) {
    const m = course("fundamentals"), q = question(), open = D().modules.filter(x => x.available).length;
    return `
<section class="home-sky">
  <div class="container home-top">
    <div class="home-copy">
      <h1>Fly your rocket before you build it.</h1>
      <p class="lead">Learn the physics in short lessons, design a rocket of your own, and launch it in the simulator. It's free to start, and you don't need an account.</p>
      <div class="home-actions">
        <a class="btn btn-primary btn-lg" href="#/learn">${started ? "Keep learning" : "Start learning"}</a>
        <a class="btn btn-ghost btn-lg" href="#/simulator">Open the simulator</a>
      </div>
    </div>
    <div class="home-flight">
      <div class="home-motors" role="group" aria-label="Motor"><span>Pick a motor</span>${fly().map((f, i) => `<button data-fly="${i}">${f.name}</button>`).join("")}</div>
      <p class="home-read" id="home-read" aria-live="polite"></p>
      <div id="home-chart"></div>
    </div>
  </div>
</section>

<section class="container home-section home-two">
  <div class="home-quiz">
    <h2>Try a question</h2>
    <p class="home-q">${esc(q.q)}</p>
    <div class="home-options">${q.options.map((o, i) => `<button data-answer="${i}">${esc(o)}</button>`).join("")}</div>
    <div id="home-answer" aria-live="polite"></div>
  </div>
  <div>
    <h2>${esc(m.title)}</h2>
    <p>The first course covers what you need to understand a model rocket, with worked examples throughout.</p>
    <ol class="home-lessons">${m.lessons.map(l => `<li><span>${esc(l.title)}</span><span class="muted">${l.minutes} min</span></li>`).join("")}<li><span>Course quiz</span><span class="muted">${m.quiz.questions.length} questions</span></li></ol>
    <a class="btn btn-primary" href="#/module/${m.id}">See the course</a>
  </div>
</section>

<section class="home-climb">
  <div class="container home-section">
    <h2>From your first kit to space</h2>
    <p>We've planned ${D().modules.length} courses, and ${open === 2 ? "two" : open} are open now. These are the main steps on the way up.</p>
    <ol class="climb">${PATH.map(course).map((c, i) => `<li style="--step:${i}"><a href="#/module/${c.id}"><strong>${esc(c.title)}</strong><span class="${c.available ? "open" : ""}">${c.available ? "Open now" : "Planned"}</span></a></li>`).join("")}</ol>
    <a href="#/course">See all ${D().modules.length} courses</a>
  </div>
</section>

<section class="container home-section home-two">
  <div>
    <h2>Then fly one for real</h2>
    <p>A simulator can't teach you everything. Clubs have launch sites, safety officers, and people who are happy to look over your first build.</p>
    <p>Training a university team? New members can start with the same lessons, so everyone knows the basics before the build begins.</p>
  </div>
  <ul class="home-links">
    <li><a href="#/clubs"><strong>Find a club</strong><span>${window.RC_CLUBS.clubs.length} rocketry clubs on a map, nearest first</span></a></li>
    <li><a href="#/certifications"><strong>Get certified</strong><span>What Levels 1, 2, and 3 let you fly, and how to earn them</span></a></li>
    <li><a href="#/forum"><strong>Ask the forum</strong><span>Questions about builds, motors, and launches</span></a></li>
  </ul>
</section>`;
  }

  function draw(animate) {
    const box = document.getElementById("home-chart");
    if (!box) return;
    const all = fly(), f = all[picked], W = box.clientWidth, H = W < 520 ? 290 : 400, left = 44, right = 14, top = 34, base = H - GROUND;
    const maxT = Math.max(...all.map(a => a.time)) * 1.02, maxZ = 400;
    const X = t => left + t / maxT * (W - left - right), Y = z => base - z / maxZ * (base - top);
    const line = a => "M" + a.points.filter((p, i) => i % 4 === 0 || i === a.points.length - 1 || a.apogee - p.z < 1).map(p => `${X(p.t).toFixed(1)} ${Y(Math.max(0, p.z)).toFixed(1)}`).join("L");
    const at = t => f.points.find(p => p.t >= t) || f.points[f.points.length - 1];
    const event = name => f.events.find(e => e.name === name).t;
    const burnout = at(event("Motor burnout")), peak = f.points.reduce((a, b) => b.z > a.z ? b : a), down = at(peak.t + (f.time - peak.t) * 0.45);
    const dot = p => `<circle cx="${X(p.t)}" cy="${Y(p.z)}" r="5"/>`;
    const cx = X(down.t), cy = Y(down.z);
    const lift = cy - 42 < Y(peak.z) - 8 && cx - X(peak.t) < 40 ? 32 : 10; // on phones, keeps the label above the parachute
    box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Altitude during the flight with the ${f.name} motor. It reaches ${Math.round(f.apogee)} meters and lands after ${Math.round(f.time)} seconds.">
      ${[100, 200, 300, 400].map(z => `<path class="grid" d="M${left} ${Y(z)}H${W - right}"/><text class="tick" x="${left - 8}" y="${Y(z) + 4}" text-anchor="end">${z} m</text>`).join("")}
      ${[0, 30, 60, 90].map(t => `<text class="tick" x="${X(t)}" y="${base + 23}" text-anchor="middle">${t} s</text>`).join("")}
      ${all.map((a, i) => i === picked ? "" : `<path class="other" d="${line(a)}"/>`).join("")}
      <path class="flight ${animate ? "draw" : ""}" pathLength="1" d="${line(f)}"/>
      <g class="marks">${dot(burnout)}${dot(peak)}
        <text x="${X(peak.t) + 12}" y="${Y(peak.z) - lift}"><tspan class="big">${Math.round(f.apogee)} m</tspan> apogee</text>
        <text x="${X(burnout.t) + 12}" y="${Y(burnout.z) + 5}">${W < 520 ? "Burnout" : "Motor burns out"}</text>
        <path class="chute" d="M${cx - 15} ${cy - 24}a15 13 0 0 1 30 0ZM${cx - 15} ${cy - 24}L${cx} ${cy}L${cx + 15} ${cy - 24}"/>
        <text x="${cx + 22}" y="${cy - 20}">Parachute, ${f.descentRate.toFixed(1)} m/s</text></g>
    </svg>`;
    document.getElementById("home-read").textContent = `On ${f.name[0] === "A" ? "an" : "a"} ${f.name} motor, our First Flight rocket reaches ${Math.round(f.apogee)} m and ${Math.round(f.maxSpeed)} m/s, and lands after ${Math.round(f.time)} seconds.`;
    document.querySelectorAll("[data-fly]").forEach(b => b.setAttribute("aria-pressed", Number(b.dataset.fly) === picked));
  }

  function mount(el) {
    draw(true);
    el.querySelectorAll("[data-fly]").forEach(b => b.addEventListener("click", () => { picked = Number(b.dataset.fly); draw(true); }));
    const q = question(), options = el.querySelectorAll("[data-answer]");
    options.forEach(b => b.addEventListener("click", () => {
      const right = Number(b.dataset.answer) === q.answer;
      options.forEach((o, i) => o.className = i === q.answer ? "right" : o === b ? "wrong" : "");
      document.getElementById("home-answer").innerHTML = `<p><strong>${right ? "Correct." : "Not quite."}</strong> ${esc(q.explain)}</p>`;
    }));
  }

  window.addEventListener("resize", () => draw(false));
  window.RC_HOME = { view, mount };
})();
