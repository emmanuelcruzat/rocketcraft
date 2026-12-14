// RocketCraft simulator workspace: a full-window canvas for building the
// rocket, a popup editor for each part, a motor panel, and a Report view.
// The physics is in sim.js, and the animated launch is in launch.js. app.js calls mount() when #/simulator opens.

(function () {
  "use strict";

  const SIM = window.RC_SIM;
  const { noseRadius, motorById, MATERIALS } = SIM;
  const MOTORS = window.RC_MOTORS;

  // ---------- Starter designs ----------

  const fins = (count, root, tip, height, sweep, thickness, material) => ({ type: "fins", count, root, tip, height, sweep, thickness, material, edge: "rounded", position: 0 });
  const chute = (diameter, position, deploy, altitude) => ({ type: "chute", diameter, deploy: deploy || "eject", altitude: altitude || 150, position });
  const mass = (name, m, position) => ({ type: "mass", name, mass: m, position });
  const nose = length => ({ type: "nose", shape: "ogive", length, material: "plastic", weight: 0 });
  const tube = (length, diameter, wall, material, items) => ({ type: "tube", length, diameter, wall, material, items });
  const site = rod => ({ rod, angle: 0, wind: 2, elevation: 0, temperature: 15 });

  const STARTERS = [
    {
      v: 2, name: "First Flight",
      parts: [nose(70), tube(300, 24.8, 0.35, "cardboard", [chute(300, 45), mass("Motor mount and glue", 10, 265), fins(3, 50, 35, 40, 25, 2.4, "balsa")])],
      motor: { id: "estes-b6", delay: 4 }, launch: site(0.9)
    },
    {
      v: 2, name: "Weekend Sport",
      parts: [nose(130), tube(450, 41.6, 0.55, "cardboard", [chute(500, 70), mass("Motor mount and glue", 30, 415), fins(4, 75, 45, 55, 40, 3.2, "basswood")])],
      motor: { id: "aerotech-e30t", delay: 7 }, launch: site(1.2)
    },
    {
      v: 2, name: "Level 1 Trainer",
      parts: [nose(280), tube(1100, 79, 1.9, "cardboard", [chute(1100, 165), mass("Motor mount and glue", 350, 1000), fins(3, 170, 80, 120, 90, 5, "plywood")])],
      motor: { id: "aerotech-h128w", delay: 8 }, launch: site(1.8)
    },
    {
      v: 2, name: "Dual Deploy",
      parts: [
        nose(300),
        tube(450, 66, 1.6, "phenolic", [chute(1100, 150, "altitude", 150), mass("Altimeter bay", 250, 420)]),
        tube(650, 66, 1.6, "phenolic", [chute(350, 150, "apogee"), mass("Motor mount and glue", 250, 550), fins(3, 160, 70, 90, 80, 4, "plywood")]),
        { type: "transition", length: 60, aft: 52, material: "plastic" }
      ],
      motor: { id: "aerotech-i161w", delay: 10 }, launch: site(2.4)
    },
    {
      v: 2, name: "Two-Stage",
      parts: [
        nose(70),
        tube(300, 24.8, 0.35, "cardboard", [chute(250, 45), mass("Motor mount and glue", 10, 265), fins(3, 50, 35, 40, 25, 2.4, "balsa")]),
        Object.assign(tube(90, 24.8, 0.35, "cardboard", [mass("Motor mount and glue", 5, 55), fins(3, 60, 40, 55, 35, 2.4, "balsa")]), { booster: true })
      ],
      motor: { id: "estes-b6", delay: 6 }, booster: { id: "estes-c6", wait: 0 }, launch: site(0.9)
    }
  ];

  // ---------- What each kind of part can be edited with ----------

  const opts = o => Object.entries(o).map(([k, v]) => [k, v.name || v]);
  const num = (key, label, unit, min, max, step, hint) => ({ key, label, unit, min, max, step, hint });
  const pick = (key, label, options) => ({ key, label, options });
  const COLOR = { key: "color", label: "Color", color: true };
  const SWATCHES = { "#ff6b35": "Orange", "#d92d3a": "Red", "#f5c518": "Yellow", "#2f9e5b": "Green", "#2a78d6": "Blue", "#7b4fc9": "Purple", "#ffffff": "White", "#4a5366": "Dark gray" };
  const DEPLOY = pick("deploy", "Opens", opts({ eject: "With the motor's ejection charge", apogee: "At apogee (altimeter)", altitude: "At a set altitude (altimeter)" }));
  const DEPLOY_ALT = Object.assign(num("altitude", "Opening altitude", "m", 30, 500, 5, "Opens here on the way down."), { when: o => o.deploy === "altitude" });
  const INSIDE = num("position", "Distance from front of tube", "mm", 0, 2000, 1);

  const KINDS = {
    nose: { label: "Nose cone", fields: [
      pick("shape", "Shape", opts({ ogive: "Ogive", conical: "Conical", parabolic: "Parabolic" })),
      pick("material", "Material", opts(MATERIALS.nose)),
      num("length", "Length", "mm", 20, 800, 1),
      num("weight", "Added nose weight", "g", 0, 500, 1, "More weight is more stable."), COLOR
    ] },
    tube: { label: "Body tube", fields: [
      num("length", "Length", "mm", 30, 2000, 1),
      num("diameter", "Outside diameter", "mm", 18, 160, 0.1),
      num("wall", "Wall thickness", "mm", 0.2, 5, 0.05),
      pick("material", "Material", opts(MATERIALS.body)), COLOR
    ] },
    transition: { label: "Transition", fields: [
      num("length", "Length", "mm", 5, 400, 1),
      Object.assign(num("aft", "Rear diameter", "mm", 15, 160, 0.1), { when: o => design.parts[design.parts.length - 1] === o }),
      pick("material", "Material", opts(MATERIALS.nose)), COLOR
    ] },
    fins: { label: "Fins", fields: [
      pick("count", "Number of fins", [[3, "3"], [4, "4"], [5, "5"], [6, "6"]]),
      num("height", "Height", "mm", 5, 300, 1, "Taller is more stable."),
      num("root", "Root length (at body)", "mm", 10, 400, 1),
      num("tip", "Tip length", "mm", 0, 400, 1),
      num("sweep", "Sweep", "mm", 0, 400, 1),
      num("position", "Distance from back of tube", "mm", 0, 2000, 1),
      num("thickness", "Thickness", "mm", 0.8, 12, 0.1),
      pick("material", "Material", opts(MATERIALS.fins)),
      pick("edge", "Edges", opts({ square: "Square", rounded: "Rounded", airfoil: "Airfoil" })), COLOR
    ] },
    chute: { label: "Parachute", fields: [num("diameter", "Diameter", "mm", 100, 2500, 10), INSIDE, DEPLOY, DEPLOY_ALT, COLOR] },
    streamer: { label: "Streamer", fields: [num("length", "Length", "mm", 100, 4000, 10), num("width", "Width", "mm", 10, 300, 1), INSIDE, DEPLOY, DEPLOY_ALT, COLOR] },
    mass: { label: "Mass", fields: [{ key: "name", label: "Name", text: true }, num("mass", "Mass", "g", 0, 3000, 1), INSIDE] },
    motor: { label: "Motor", fields: [] },
    booster: { label: "Booster motor", fields: [
      num("wait", "Upper stage lights after", "s", 0, 5, 0.1, "Counted from booster burnout. At 0, the booster lights the upper stage directly, which only works with black-powder motors.")
    ] },
    launch: { label: "Launch conditions", fields: [
      num("wind", "Wind speed", "m/s", 0, 15, 0.5),
      num("angle", "Rod angle into the wind", "°", 0, 30, 1),
      num("rod", "Rod or rail length", "m", 0.5, 5, 0.1),
      num("elevation", "Site elevation", "m", 0, 3000, 10),
      num("temperature", "Temperature", "°C", -20, 45, 1)
    ] }
  };
  const partName = o => o.type === "mass" ? o.name || "Mass" : KINDS[o.type].label;
  const titleOf = r => r.part ? partName(r.obj) : r.type === "motor" && design.booster ? "Upper stage motor" : KINDS[r.type].label;

  // ---------- Helpers ----------

  const clone = o => JSON.parse(JSON.stringify(o));
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = (v, dp) => v.toLocaleString("en-US", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  const grams = kg => kg >= 1 ? fmt(kg, 2) + " kg" : fmt(kg * 1000) + " g";
  const $ = s => root.querySelector(s);

  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

  let root, store, persist, notify, flew;
  let design, result;
  let sel = null;                       // "p1" (a part), "p1.i0" (something in a tube), "motor", "booster", or "launch"
  let view = "design", cam = null;      // cam: { x, y, k }, in pixels and pixels per mm
  let past = [], future = [], snapshot = "";
  let chartKeys = ["z", "vz"], speed = 5, replay = null, launch = null;

  function mount(el, options) {
    ({ store, persist, notify, flew } = options);
    root = el.querySelector("#sim");
    store.saved = store.saved.map(SIM.upgrade);
    design = store.current = SIM.upgrade(store.current || clone(STARTERS[0]));
    sel = null; view = "design"; cam = null; past = []; future = []; snapshot = JSON.stringify(design);
    stopReplay(); endLaunch();

    root.innerHTML = `
      <div class="sim-bar">
        <div class="sim-left">
          <div class="sim-views" role="group" aria-label="View">
          <button data-view="design">Design</button><button data-view="flight">Report</button>
          </div>
          <button class="btn btn-ghost btn-sm" data-do="motors" aria-expanded="false" aria-controls="sim-motors">Motors</button>
        </div>
        <div class="sim-file">
          <select id="sim-open" aria-label="Open a design"></select>
          <input id="sim-name" maxlength="40" aria-label="Design name" title="Rename this rocket">
          <button class="btn btn-ghost btn-sm" data-do="save">Save</button>
          <button class="tool" data-do="delete" title="Delete from your designs" aria-label="Delete from your designs">${icon("M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5")}</button>
        </div>
        <div class="sim-tools">
          <button class="tool" data-do="undo" title="Undo (Ctrl+Z)" aria-label="Undo">${icon("M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3")}</button>
          <button class="tool" data-do="redo" title="Redo (Ctrl+Y)" aria-label="Redo">${icon("M15 5l5 5-5 5M20 10H10a5 5 0 0 0 0 10h3")}</button>
          <button class="tool" data-do="full"></button>
          <button class="btn btn-primary sim-launch" data-do="launch">🚀 Launch</button>
        </div>
      </div>
      <div class="sim-work" id="sim-work">
        <div id="sim-canvas" class="sim-canvas"></div>
        <aside class="sim-tree" id="sim-tree" aria-label="Rocket parts"></aside>
        <div class="sim-zoom">
          <button class="tool" data-do="zoom-in" aria-label="Zoom in">+</button>
          <button class="tool" data-do="zoom-out" aria-label="Zoom out">−</button>
          <button class="tool" data-do="fit">Fit</button>
        </div>
        <aside class="sim-motors" id="sim-motors" aria-label="Motors" hidden></aside>
        <div class="sim-pop" id="sim-pop" role="dialog" aria-label="Edit part" hidden></div>
        <div class="sim-status" id="sim-status"></div>
      </div>
      <div class="sim-page" id="sim-page" hidden></div>
      <div class="lv" id="sim-launch" hidden></div>`;

    root.addEventListener("click", onClick);
    root.addEventListener("input", onInput);
    root.addEventListener("change", onChange);
    const canvas = $("#sim-canvas");
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      const b = canvas.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.0015), e.clientX - b.left, e.clientY - b.top);
    }, { passive: false });
    $("#sim-pop").addEventListener("pointerdown", dragPopup);

    renderFull(); refresh();
    setView("design");
  }

  // ---------- Design state ----------

  // Finds the object behind a selection key.
  function resolve(key) {
    if (key === "motor" || key === "booster" || key === "launch") return design[key] ? { type: key, obj: design[key] } : null;
    const m = /^p(\d+)(?:\.i(\d+))?$/.exec(key || "");
    const part = m && design.parts[m[1]];
    const obj = part && (m[2] === undefined ? part : part.items && part.items[m[2]]);
    return obj ? { type: obj.type, obj, part, p: Number(m[1]), i: m[2] === undefined ? null : Number(m[2]) } : null;
  }

  // Keeps everything inside the tube that holds it.
  function tidy() {
    design.parts.forEach(p => {
      if (p.type !== "tube") return;
      p.wall = Math.min(p.wall, p.diameter / 2 - 1);
      p.items.forEach(it => { it.position = clamp(it.position, 0, it.type === "fins" ? Math.max(0, p.length - it.root) : p.length); });
    });
  }

  // Recalculate and redraw after any change.
  function update() {
    tidy();
    persist();
    result = SIM.simulate(design);
    if (view === "design") { renderCanvas(); syncPopup(); }
    else renderPage();
    renderStatus();
    if (!$("#sim-motors").hidden) refreshMotors();
  }

  // Adds the current state to the undo history.
  function commit() {
    const now = JSON.stringify(design);
    if (now === snapshot) return;
    past.push(snapshot);
    if (past.length > 100) past.shift();
    future = []; snapshot = now;
    renderBar();
  }

  function step(from, to) {
    if (!from.length) return;
    to.push(snapshot);
    snapshot = from.pop();
    design = store.current = JSON.parse(snapshot);
    if (!resolve(sel)) closePopup();
    refresh();
  }

  // Redraw everything, for when the structure of the rocket changed.
  function refresh() {
    renderBar(); renderTree(); update();
    if (!$("#sim-pop").hidden) renderPopup();
  }

  function load(d) {
    design = store.current = clone(d);
    closePopup(); cam = null;
    commit(); refresh();
  }

  // ---------- Adding and removing parts ----------

  function targetTube() {
    const r = resolve(sel);
    if (r && r.part && r.part.type === "tube") return r.p;
    for (let i = design.parts.length - 1; i > 0; i--) if (design.parts[i].type === "tube") return i;
  }

  function add(type) {
    const t = targetTube(), host = design.parts[t];
    let key;
    if (type === "booster") {
      // A short copy of the tail with bigger fins, which keep the longer, heavier rocket stable.
      const motor = motorById(design.motor.id), last = design.parts.filter(p => p.type === "tube").pop(), d = last.diameter;
      const L = Math.round(Math.max(motor.length + 20, d * 3)), old = last.items.find(it => it.type === "fins");
      const set = old ? Object.assign(clone(old), { height: Math.round(old.height * 1.35), sweep: Math.round(old.sweep * 1.2), position: 0 }) : fins(3, Math.round(d * 2.2), Math.round(d * 1.4), Math.round(d * 2), Math.round(d * 1.2), 2.4, "balsa");
      set.root = Math.min(L, Math.max(set.root, Math.round(d * 2)));
      design.parts.push(Object.assign(tube(L, d, last.wall, last.material, [set]), { booster: true }, last.color && { color: last.color }));
      design.booster = { id: motor.id, wait: SIM.DIRECT.includes(motor.id) ? 0 : 1 };
      key = "booster";
    } else if (type === "tube") {
      // New tubes go in front of the selected one, so the motor stays at the tail.
      const at = resolve(sel) && resolve(sel).part ? t : 1;
      const like = design.parts[at];
      const made = tube(150, like.diameter, like.wall, like.material, []);
      if (like.color) made.color = like.color;
      if (like.booster) { delete like.booster; made.booster = true; } // stay in the same stage
      design.parts.splice(at, 0, made);
      key = "p" + at;
    } else if (type === "transition") {
      const next = design.parts[t + 1];
      if (next && next.type === "transition") { notify("ℹ️", "There's already a transition behind this tube."); return select("p" + (t + 1)); }
      design.parts.splice(t + 1, 0, { type, length: Math.round(host.diameter), aft: Math.max(15, Math.round(host.diameter * 0.8)), material: "plastic" });
      key = "p" + (t + 1);
    } else {
      const L = host.length, d = host.diameter;
      const made = {
        fins: () => fins(3, Math.round(clamp(d * 1.8, 10, L)), Math.round(d), Math.round(d * 1.2), Math.round(d * 0.8), 2.4, "balsa"),
        chute: () => chute(Math.round(d * 12 / 10) * 10, Math.round(L * 0.3)),
        streamer: () => ({ type: "streamer", length: 1000, width: 50, deploy: "eject", altitude: 150, position: Math.round(L * 0.3) }),
        mass: () => mass("Payload", 20, Math.round(L * 0.5))
      }[type]();
      host.items.push(made);
      key = `p${t}.i${host.items.length - 1}`;
    }
    cam = null;
    commit(); refresh(); select(key);
  }

  // The booster can lose all its tubes, but the upper stage has to keep one.
  function removable(r) {
    if (!r) return false;
    if (r.type === "booster") return true;
    if (!r.part) return false;
    if (r.type !== "tube") return r.i !== null || r.type === "transition";
    const k = SIM.boosterAt(design), top = k < 0 ? design.parts : design.parts.slice(0, k);
    return (k >= 0 && r.p >= k) || top.filter(p => p.type === "tube").length > 1;
  }

  function remove() {
    const r = resolve(sel);
    if (!removable(r)) return;
    if (r.type === "booster") { design.parts.splice(SIM.boosterAt(design)); delete design.booster; }
    else if (r.i !== null) r.part.items.splice(r.i, 1);
    else {
      design.parts.splice(r.p, 1);
      if (r.part.booster) {
        // The next tube back takes over as the top of the booster. With none left, there's no booster.
        const next = design.parts.slice(r.p).find(p => p.type === "tube");
        if (next) next.booster = true; else { design.parts.splice(r.p); delete design.booster; }
      }
      // A transition needs a tube in front of it.
      design.parts = design.parts.filter((p, i, all) => p.type !== "transition" || all[i - 1].type === "tube");
    }
    closePopup(); commit(); refresh();
  }

  // ---------- Toolbar, part list, and status ----------

  const savedIndex = () => store.saved.findIndex(s => s.name === design.name);

  function renderBar() {
    $("#sim-open").innerHTML = `<option value="">Open…</option>
      <optgroup label="Starter designs">${STARTERS.map((s, i) => `<option value="starter:${i}">${s.name}</option>`).join("")}</optgroup>
      ${store.saved.length ? `<optgroup label="Your designs">${store.saved.map((s, i) => `<option value="saved:${i}">${esc(s.name)}</option>`).join("")}</optgroup>` : ""}`;
    if (document.activeElement !== $("#sim-name")) $("#sim-name").value = design.name;
    $('[data-do="delete"]').hidden = savedIndex() < 0;
    $('[data-do="undo"]').disabled = !past.length;
    $('[data-do="redo"]').disabled = !future.length;
  }

  function renderFull() {
    const on = !!document.fullscreenElement, b = $('[data-do="full"]'), label = on ? "Exit full screen" : "Full screen";
    b.innerHTML = icon(on ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");
    b.title = label; b.setAttribute("aria-label", label);
  }

  function renderTree() {
    const row = (key, label, deep) => `<button data-sel="${key}" class="${deep ? "deep" : ""} ${key === sel ? "active" : ""}">${esc(label)}</button>`;
    const k = SIM.boosterAt(design), n = design.parts.length;
    const rows = (from, to) => design.parts.slice(from, to).map((p, j) => row("p" + (from + j), partName(p)) + (p.items || []).map((it, q) => row(`p${from + j}.i${q}`, partName(it), true)).join("")).join("");
    $("#sim-tree").innerHTML = `
      <details ${window.innerWidth > 900 ? "open" : ""}><summary>Parts</summary>
        <div class="tree-list">
          ${k < 0 ? rows(0, n) + row("motor", "Motor") : `<p class="tree-stage">Upper stage</p>${rows(0, k)}${row("motor", "Motor")}<p class="tree-stage">Booster</p>${rows(k, n)}${row("booster", "Booster motor")}<p class="tree-stage">Launch</p>`}
          ${row("launch", "Launch conditions")}
        </div>
        <p class="tree-add-label">Add a part</p>
        <div class="tree-add">${["tube", "transition", "fins", "chute", "streamer", "mass"].map(t => `<button data-add="${t}">+ ${KINDS[t].label}</button>`).join("")}${k < 0 ? `<button data-add="booster">+ Booster stage</button>` : ""}</div>
      </details>`;
  }

  const ICON = { ok: "✓", warn: "!", bad: "✕" };
  const WORD = { ok: "Good", warn: "Caution", bad: "Problem" };

  function renderStatus() {
    const { a, flight: fl, problem } = result, list = checks();
    const bad = list.filter(c => c.level === "bad"), warn = list.filter(c => c.level === "warn");
    const level = bad.length ? "bad" : warn.length ? "warn" : "ok";
    const text = bad.length ? bad[0].title : warn.length ? (warn.length > 1 ? warn.length + " cautions" : warn[0].title) : "Ready to fly";
    const item = (label, value) => `<span><small>${label}</small><strong>${value}</strong></span>`;
    $("#sim-status").innerHTML = `
      <button class="sim-verdict ${level}" data-view="flight"><span class="check-icon">${ICON[level]}</span>${text}</button>
      ${item("Stability", fmt(a.margin, 2) + " cal")}
      ${item("Launch mass", grams(a.launchMass))}
      ${item("Length", fmt(a.length * 1000) + " mm")}
      ${problem ? "" : item("Apogee", fmt(fl.apogee) + " m") + item("Top speed", fmt(fl.maxSpeed) + " m/s") + item("Landing", fmt(fl.landingSpeed, 1) + " m/s")}`;
  }

  // ---------- Canvas ----------

  // How far the rocket reaches above and below its centerline, in mm.
  const finAngles = n => Array.from({ length: n }, (_, k) => Math.PI / 2 + k * 2 * Math.PI / n);
  function extent() {
    let up = 10, down = 10, end = 0;
    design.parts.forEach((p, i) => {
      if (p.type !== "tube") return;
      const R = p.diameter / 2;
      up = Math.max(up, R); down = Math.max(down, R);
      p.items.forEach(it => {
        if (it.type !== "fins") return;
        up = Math.max(up, R + it.height);
        end = Math.max(end, result.a.at[i].x + p.length - it.position - it.root + it.sweep + it.tip);
        finAngles(it.count).forEach(q => { down = Math.max(down, -Math.sin(q) * (R + it.height)); });
      });
    });
    return { up, down, end: Math.max(end, result.a.length * 1000) };
  }

  function fit() {
    const el = $("#sim-canvas"), W = el.clientWidth, H = el.clientHeight, wide = W > 860;
    const left = wide ? 270 : 24, right = (wide ? 80 : 24) + motorRoom();
    const { up, down, end: L } = extent();
    // Sit in the upper part of the canvas, leaving room for the popup below.
    const k = Math.min((W - left - right) / L, (H * 0.5 - 70) / (up + down));
    cam = { k, x: left + (W - left - right - L * k) / 2, y: 64 + up * k + Math.max(0, (H * 0.5 - 70 - (up + down) * k) / 2) };
  }

  function zoom(f, px, py) {
    const k = clamp(cam.k * f, 0.05, 30), r = k / cam.k;
    cam = { k, x: px - (px - cam.x) * r, y: py - (py - cam.y) * r };
    renderCanvas();
  }

  function renderCanvas() {
    const el = $("#sim-canvas"), W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    if (!cam) fit();
    const { x: cx, y: cy, k } = cam, a = result.a;
    const X = v => (cx + v * k).toFixed(1), Y = v => (cy + v * k).toFixed(1);

    // Blueprint grid, with a spacing that suits the zoom level.
    const p10 = 10 ** Math.floor(Math.log10(70 / k)), major = [1, 2, 5, 10].map(n => n * p10).find(s => s * k >= 70), minor = major / 5;
    let grid = "";
    for (let i = Math.ceil(-cx / k / minor); i * minor * k + cx < W; i++) grid += `<line class="${i % 5 ? "" : "major"}" x1="${X(i * minor)}" x2="${X(i * minor)}" y1="0" y2="${H}"/>${i % 5 || i < 0 ? "" : `<text x="${Number(X(i * minor)) + 4}" y="14">${fmt(i * minor, major < 1 ? 1 : 0)}${i ? "" : " mm"}</text>`}`;
    for (let i = Math.ceil(-cy / k / minor); i * minor * k + cy < H; i++) grid += `<line class="${i % 5 ? "" : "major"}" y1="${Y(i * minor)}" y2="${Y(i * minor)}" x1="0" x2="${W}"/>`;

    const at = a.at, cls = (key, c) => { const r = resolve(key); return `data-sel="${key}" class="part ${c} ${sel === key ? "selected" : ""}"${r.obj.color ? ` style="fill:${SIM.colorOf(r.obj)}"` : ""}`; };
    let behind = "", shells = "", inside = "", front = "", handles = "";
    const handle = (name, x, y, label, cursor) => { handles += `<circle class="handle" data-handle="${name}" style="cursor:${cursor}" cx="${X(x)}" cy="${Y(y)}" r="7"><title>${label}</title></circle>`; };

    design.parts.forEach((p, i) => {
      const g = at[i], key = "p" + i, x1 = g.x + g.length;
      if (p.type === "nose") {
        let top = "", low = "";
        for (let s = 0; s <= 40; s++) {
          const v = g.length * s / 40, r = noseRadius(p.shape, v, g.length, g.aft);
          top += `${s ? "L" : "M"}${X(v)} ${Y(-r)}`; low = `L${X(v)} ${Y(r)}` + low;
        }
        shells += `<path ${cls(key, "nose")} d="${top}${low}Z"><title>Nose cone</title></path>`;
      } else shells += `<path ${cls(key, p.type)} d="M${X(g.x)} ${Y(-g.fore)}L${X(x1)} ${Y(-g.aft)}V${Y(g.aft)}L${X(g.x)} ${Y(g.fore)}Z"><title>${KINDS[p.type].label}</title></path>`;
      if (sel === key) {
        handle("length", x1, 0, "Drag to change the length", "ew-resize");
        if (p.type === "tube") handle("diameter", g.x + g.length / 2, -g.aft, "Drag to change the diameter", "ns-resize");
        if (p.type === "transition" && i === design.parts.length - 1) handle("aft", x1, -g.aft, "Drag to change the rear diameter", "ns-resize");
      }

      (p.items || []).forEach((it, n) => {
        const ik = `${key}.i${n}`, R = g.aft;
        if (it.type === "fins") {
          const x0 = x1 - it.position - it.root;
          finAngles(it.count).forEach(q => {
            const s = Math.sin(q), toward = Math.cos(q) > 0.01, r0 = -R * s, r1 = -(R + it.height) * s;
            const d = `<path ${cls(ik, "fin")} d="M${X(x0)} ${Y(r0)}L${X(x0 + it.sweep)} ${Y(r1)}L${X(x0 + it.sweep + it.tip)} ${Y(r1)}L${X(x0 + it.root)} ${Y(r0)}Z"><title>Fins</title></path>`;
            if (toward) front += d; else behind += d;
          });
          if (sel === ik) {
            handle("fin-tip", x0 + it.sweep, -R - it.height, "Drag to change the height and sweep", "move");
            handle("fin-chord", x0 + it.sweep + it.tip, -R - it.height, "Drag to change the tip length", "ew-resize");
            handle("fin-root", x0, -R, "Drag to change the root length", "ew-resize");
          }
        } else {
          const cxm = g.x + it.position, h = R * 1.2, w = it.type === "mass" ? h : h * 1.5;
          inside += `<rect ${cls(ik, it.type)} x="${X(cxm - w / 2)}" y="${Y(-h / 2)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}" rx="${it.type === "mass" ? 3 : (h * k / 3).toFixed(1)}"><title>${esc(partName(it))}</title></rect>`;
        }
      });
    });

    const { up, down } = extent(), upper = result.upper;
    const motorRect = (key, body) => {
      const m = body.motor;
      return `<rect ${cls(key, "motor")} x="${X(body.length * 1000 - m.length)}" y="${Y(-m.diameter / 2)}" width="${(m.length * k).toFixed(1)}" height="${(m.diameter * k).toFixed(1)}" rx="2" ${body.motorFits ? "" : 'data-bad="1"'}><title>${KINDS[key].label}: ${m.maker} ${m.name}</title></rect>`;
    };
    inside = (upper ? motorRect("motor", upper) + motorRect("booster", a) : motorRect("motor", a)) + inside;
    // Where the stages come apart
    const joint = upper ? `<line class="sim-joint" x1="${X(upper.length * 1000)}" x2="${X(upper.length * 1000)}" y1="${Y(-up)}" y2="${Y(down)}"/>` : "";

    // CG is labeled above the rocket and CP below, so the labels never collide.
    const marker = (metres, kind, above) => {
      const v = metres * 1000, x = Number(X(v)), y0 = Number(Y(0)), y = above ? Math.max(40, Number(Y(-up)) - 16) : Number(Y(down)) + 28;
      return `<line class="sim-leader" x1="${x}" x2="${x}" y1="${y0}" y2="${above ? y + 5 : y - 14}"/><circle class="${kind}" cx="${x}" cy="${y0}" r="8"/>` +
        (kind === "cp" ? `<circle class="cp-dot" cx="${x}" cy="${y0}" r="3"/>` : `<path class="cg-q" d="M${x} ${y0}V${y0 - 8}A8 8 0 0 1 ${x + 8} ${y0}ZM${x} ${y0}V${y0 + 8}A8 8 0 0 1 ${x - 8} ${y0}Z"/>`) +
        `<text class="mark" x="${x}" y="${y}" text-anchor="middle">${kind.toUpperCase()} ${fmt(v)} mm</text>`;
    };

    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Side view of the rocket. Center of gravity ${fmt(a.cg * 1000)} mm and center of pressure ${fmt(a.cp * 1000)} mm from the nose tip. Use the parts list to select parts.">
      <g class="sim-grid">${grid}</g>${behind}${shells}${inside}${front}${joint}<g class="sim-marks">${marker(a.cg, "cg", true)}${marker(a.cp, "cp", false)}</g>${handles}</svg>`;
  }

  // ---------- Dragging on the canvas ----------

  // Each handle turns a drag distance in mm into new values.
  const HANDLES = {
    length: (o, s, dx) => ({ length: s.length + dx }),
    diameter: (o, s, dx, dy) => ({ diameter: s.diameter - 2 * dy }),
    aft: (o, s, dx, dy) => ({ aft: s.aft - 2 * dy }),
    "fin-tip": (o, s, dx, dy) => ({ height: s.height - dy, sweep: s.sweep + dx }),
    "fin-chord": (o, s, dx) => ({ tip: s.tip + dx }),
    "fin-root": (o, s, dx) => ({ root: s.root - dx }),
    move: (o, s, dx) => ({ position: s.position + (o.type === "fins" ? -dx : dx) })
  };
  let drag = null;

  function onDown(e) {
    if (e.button) return;
    const h = e.target.dataset.handle, key = e.target.dataset.sel, r = resolve(h ? sel : key);
    const mode = h || (r && r.i !== null && r.i !== undefined ? "move" : "pan");
    drag = { mode, key, x: e.clientX, y: e.clientY, cam: Object.assign({}, cam), obj: r && r.obj, start: r && clone(r.obj), moved: false };
    $("#sim-canvas").setPointerCapture(e.pointerId);
  }

  function onMove(e) {
    if (!drag) return;
    const px = e.clientX - drag.x, py = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(px, py) < 4) return;
    if (!drag.moved && drag.mode === "move" && sel !== drag.key) { closePopup(); sel = drag.key; renderTree(); }
    drag.moved = true;
    if (drag.mode === "pan") {
      cam = { k: cam.k, x: drag.cam.x + px, y: drag.cam.y + py };
      return renderCanvas();
    }
    const o = drag.obj, next = HANDLES[drag.mode](o, drag.start, px / cam.k, py / cam.k);
    for (const [key, v] of Object.entries(next)) {
      const f = KINDS[o.type].fields.find(x => x.key === key);
      o[key] = clamp(Math.round(v), f.min, f.max);
    }
    update();
  }

  function onUp() {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.moved) { if (d.mode !== "pan") commit(); return; }
    if (d.mode !== "pan" && d.mode !== "move") return; // tapped a handle
    if (d.key) select(d.key); else { closePopup(); renderCanvas(); }
  }

  // ---------- Popup editor ----------

  function select(key) {
    if (!resolve(key)) return;
    sel = key;
    if (window.innerWidth <= 900 && !$("#sim-motors").hidden) showMotors(false);
    if (view !== "design") setView("design");
    renderTree(); renderCanvas();
    const pop = $("#sim-pop");
    pop.hidden = false;
    renderPopup(); placePopup();
    pop.querySelector(".pop-close").focus({ preventScroll: true });
  }

  function closePopup() {
    sel = null;
    $("#sim-pop").hidden = true;
    renderTree();
  }

  // Below the rocket if there's room. If not, off to the side away from the part,
  // so the part being edited stays visible.
  function placePopup() {
    const pop = $("#sim-pop"), el = $("#sim-canvas"), W = el.clientWidth, H = el.clientHeight;
    pop.style.left = pop.style.top = "";
    if (W <= 700) return; // the stylesheet makes it a bottom sheet
    const r = resolve(sel), at = result.a.at;
    let mid = result.a.length * 500;
    if (r.part) mid = at[r.p].x + (r.i === null ? at[r.p].length / 2 : r.type === "fins" ? at[r.p].length - r.obj.position - r.obj.root / 2 : r.obj.position);
    else if (r.type === "motor" || r.type === "booster") { const b = r.type === "motor" && result.upper || result.a; mid = b.length * 1000 - b.motor.length / 2; }
    const bottom = cam.y + extent().down * cam.k + 40, lowest = H - pop.offsetHeight - 76;
    const x = cam.x + mid * cam.k, room = Math.max(16, W - motorRoom() - pop.offsetWidth - 16);
    pop.style.left = (bottom <= lowest ? clamp(x - pop.offsetWidth / 2, 16, room) : x > W / 2 ? 16 : room) + "px";
    pop.style.top = Math.max(16, Math.min(bottom, lowest)) + "px";
  }

  function dragPopup(e) {
    if (!e.target.closest(".pop-head") || e.target.closest("button") || window.innerWidth <= 700) return;
    const pop = $("#sim-pop"), dx = pop.offsetLeft - e.clientX, dy = pop.offsetTop - e.clientY, area = $("#sim-work");
    e.preventDefault();
    const move = v => {
      pop.style.left = clamp(v.clientX + dx, 60 - pop.offsetWidth, area.clientWidth - 60) + "px";
      pop.style.top = clamp(v.clientY + dy, 0, area.clientHeight - 40) + "px";
    };
    const end = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end);
  }

  function renderPopup() {
    const r = resolve(sel);
    $("#sim-pop").innerHTML = `
      <div class="pop-head"><h2>${esc(titleOf(r))}</h2><span class="pop-tools">${removable(r) ? `<button class="btn btn-ghost btn-sm" data-do="remove">${r.type === "booster" ? "Remove booster" : "Remove part"}</button>` : ""}<button class="tool pop-close" data-do="close" aria-label="Close">✕</button></span></div>
      <div class="pop-fields">${r.type === "motor" || r.type === "booster" ? motorFields(r) : KINDS[r.type].fields.filter(f => !f.when || f.when(r.obj)).map(f => fieldHtml(f, f.color ? SIM.colorOf(r.obj) : r.obj[f.key])).join("")}</div>
      ${r.type === "transition" && r.p < design.parts.length - 1 ? `<p class="small muted">Joins the tubes on either side. Give them different diameters to see it taper.</p>` : ""}`;
  }

  function fieldHtml(f, v) {
    const id = "f-" + f.key;
    if (f.options) return `<div class="field"><label for="${id}">${f.label}</label><select id="${id}" data-key="${f.key}">${f.options.map(([k, n]) => `<option value="${k}" ${String(k) === String(v) ? "selected" : ""}>${n}</option>`).join("")}</select></div>`;
    if (f.color) return `<div class="field"><label for="${id}">${f.label}</label><div class="swatches">
      ${Object.entries(SWATCHES).map(([c, name]) => `<button data-color="${c}" style="background:${c}" title="${name}" aria-label="${name}" aria-pressed="${c === v}"></button>`).join("")}
      <input type="color" id="${id}" data-key="color" value="${v}" title="Pick any color"></div></div>`;
    if (f.text) return `<div class="field"><label for="${id}">${f.label}</label><input id="${id}" data-key="${f.key}" maxlength="40" value="${esc(v)}"></div>`;
    return `<div class="field"><label for="${id}">${f.label}</label>
      <div class="field-row">
        <input type="range" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}" aria-label="${f.label} slider">
        <span class="field-num"><input type="number" id="${id}" data-key="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}"><span>${f.unit}</span></span>
      </div>${f.hint ? `<p class="small muted">${f.hint}</p>` : ""}</div>`;
  }

  function motorFields(r) {
    const m = motorById(r.obj.id), model = SIM.motorModel(m), booster = r.type === "booster", room = (!booster && result.upper || result.a).motorRoom;
    const sizes = [...new Set(MOTORS.map(x => x.diameter))].sort((a, b) => a - b);
    return `<div class="field"><label for="f-id">Motor</label>
        <select id="f-id" data-key="id">${sizes.map(s => `<optgroup label="${s} mm${s > room.width ? " (too wide for this body)" : ""}">
          ${MOTORS.filter(x => x.diameter === s).map(x => `<option value="${x.id}" ${x === m ? "selected" : ""}>${x.maker} ${x.name}</option>`).join("")}</optgroup>`).join("")}</select></div>
      ${booster ? fieldHtml(KINDS.booster.fields[0], r.obj.wait) : fieldHtml(pick("delay", "Ejection delay", m.delays.map(d => [d, d + " seconds"])), r.obj.delay)}
      <dl class="motor-specs">
        ${[["Class", m.cls], ["Total impulse", fmt(model.total, 1) + " N·s"], ["Average thrust", fmt(model.average, 1) + " N"], ["Burn time", fmt(model.burn, 2) + " s"], ["Size", `${m.diameter} × ${fmt(m.length)} mm`], ["Loaded mass", fmt(m.mass, 1) + " g"]]
          .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}
      </dl>
      <div class="field">${booster ? "" : `<button class="btn btn-ghost btn-sm" data-do="motors-open">Compare all motors</button>`}<p class="small muted">Thrust data from ThrustCurve.org.</p></div>`;
  }

  // Shows new values after a canvas drag, without disturbing the box being typed in.
  function syncPopup() {
    const r = resolve(sel);
    if (!r || $("#sim-pop").hidden) return;
    root.querySelectorAll("#sim-pop [data-color]").forEach(b => b.setAttribute("aria-pressed", b.dataset.color === SIM.colorOf(r.obj)));
    root.querySelectorAll("#sim-pop [data-key]").forEach(el => { if (el !== document.activeElement && r.obj[el.dataset.key] !== undefined) el.value = r.obj[el.dataset.key]; });
  }

  // ---------- Form and button events ----------

  function onInput(e) {
    const el = e.target, key = el.dataset.key;
    if (el.id === "sim-name") { design.name = el.value; $('[data-do="delete"]').hidden = savedIndex() < 0; persist(); return; }
    if (el.id === "replay-at") { stopReplay(); replay.show(Number(el.value)); return; }
    const r = resolve(sel);
    if (!key || !r || el.tagName === "SELECT") return;
    if (el.type === "range" || el.type === "number") {
      const v = parseFloat(el.value);
      if (!(v >= Number(el.min) && v <= Number(el.max))) return; // half-typed number; tidied up on change
      r.obj[key] = v;
    } else { r.obj[key] = el.value; renderTree(); }
    update();
  }

  function onChange(e) {
    const el = e.target, key = el.dataset.key;
    if (el.id === "sim-open") {
      const [kind, i] = el.value.split(":");
      if (kind) load(kind === "starter" ? STARTERS[i] : store.saved[i]);
      return;
    }
    if (el.id === "replay-speed") { speed = Number(el.value); return; }
    if (el.dataset.chartPick) { chartKeys[el.dataset.chartPick] = el.value; renderPage(); return; }
    const r = resolve(sel);
    if (key && r) {
      if (el.tagName === "SELECT") {
        r.obj[key] = key === "count" || key === "delay" ? Number(el.value) : el.value;
        if (key === "id" && r.type === "motor") r.obj.delay = SIM.nearestDelay(motorById(el.value), r.obj.delay);
        update();
        if (key === "id" || key === "deploy") { renderPopup(); $("#f-" + key).focus(); }
      } else if (el.type === "number") {
        const v = parseFloat(el.value);
        r.obj[key] = isNaN(v) ? r.obj[key] : clamp(v, Number(el.min), Number(el.max));
        update();
        el.value = r.obj[key]; // tidy() may have limited it further
      }
    }
    commit();
  }

  const ACTIONS = {
    save() {
      design.name = design.name.trim() || "My rocket";
      const i = savedIndex();
      if (i >= 0) store.saved[i] = clone(design); else store.saved.push(clone(design));
      commit(); persist(); renderBar();
      notify("💾", `Saved “${design.name}”.`);
    },
    delete() {
      const i = savedIndex();
      if (i < 0) return;
      store.saved.splice(i, 1);
      persist(); renderBar();
      notify("🗑️", `Deleted “${design.name}” from your designs. It's still open here if you want to save it again.`);
    },
    undo() { step(past, future); },
    redo() { step(future, past); },
    "zoom-in"() { const c = $("#sim-canvas"); zoom(1.25, c.clientWidth / 2, cam.y); },
    "zoom-out"() { const c = $("#sim-canvas"); zoom(0.8, c.clientWidth / 2, cam.y); },
    fit() { cam = null; renderCanvas(); },
    close() { closePopup(); renderCanvas(); },
    remove,
    full() {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => notify("ℹ️", "This browser didn't allow full screen."));
    },
    launch: startLaunch,
    motors() { showMotors(view !== "design" || $("#sim-motors").hidden); },
    "motors-open"() { showMotors(true); },
    csv: downloadCsv,
    play() { if (replay.timer) stopReplay(); else startReplay(); }
  };

  function onClick(e) {
    const b = e.target.closest("button");
    if (!b) return;
    const ds = b.dataset;
    if (ds.do) ACTIONS[ds.do]();
    else if (ds.view) setView(ds.view);
    else if (ds.sel) select(ds.sel);
    else if (ds.add) add(ds.add);
    else if (ds.color) { resolve(sel).obj.color = ds.color; update(); commit(); }
    else if (ds.delay) { design.motor.delay = Number(ds.delay); update(); commit(); }
    else if (ds.motor) {
      design.motor = { id: ds.motor, delay: Number(ds.motorDelay) };
      update(); commit(); renderMotors();
      if (sel) renderPopup();
      notify("🚀", `Now flying the ${motorById(ds.motor).name}-${ds.motorDelay}.`);
    }
  }

  function setView(v) {
    view = v;
    stopReplay(); endLaunch();
    $(".sim-bar").hidden = v === "launch";
    $("#sim-launch").hidden = v !== "launch";
    root.querySelectorAll(".sim-views button").forEach(b => { b.classList.toggle("active", b.dataset.view === v); b.setAttribute("aria-pressed", b.dataset.view === v); });
    $("#sim-work").hidden = v !== "design";
    $("#sim-page").hidden = v === "design" || v === "launch";
    $("#sim-page").scrollTop = 0;
    if (v === "launch") return;
    if (v === "design") { renderCanvas(); syncPopup(); } else renderPage();
  }

  // ---------- Launch ----------

  function startLaunch() {
    const list = checks(), bad = list.find(c => c.level === "bad");
    // With no predicted flight there's nothing to show, except a motor too weak to lift off.
    if (result.problem && result.problem !== "thrust") return notify("🛑", `Can't launch yet. ${bad.title}. ${bad.text}`);
    closePopup();
    setView("launch");
    // A repainted starter is still a starter.
    const build = d => JSON.stringify([d.parts, d.motor, d.booster], (k, v) => k === "color" ? undefined : v);
    launch = window.RC_LAUNCH.start($("#sim-launch"), {
      design, result,
      muted: store.muted, onMute: on => { store.muted = on; persist(); },
      notes: list.filter(c => c.level !== "ok").map(c => c.title.toLowerCase()),
      onLanded: () => flew({ flight: result.flight, upper: result.upper, wind: design.launch.wind, green: list.every(c => c.level === "ok"), own: !STARTERS.some(s => build(s) === build(design)) }),
      onExit: v => { setView(v); $(v === "design" ? ".sim-launch" : `.sim-views [data-view="${v}"]`).focus({ preventScroll: true }); }
    });
  }
  function endLaunch() {
    if (launch) launch.stop();
    launch = null;
  }

  const active = () => root && root.isConnected;
  document.addEventListener("keydown", e => {
    if (!active()) return;
    if (launch) { if (launch.key(e)) e.preventDefault(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "range";
    if (e.key === "Escape" && sel) { ACTIONS.close(); return; }
    if (e.key === "Escape" && view === "design" && !$("#sim-motors").hidden) { showMotors(false); return; }
    if (typing) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === "z" || k === "y")) {
      e.preventDefault();
      if (k === "y" || e.shiftKey) ACTIONS.redo(); else ACTIONS.undo();
    } else if (e.key === "Delete" && view === "design") remove();
  });
  document.addEventListener("fullscreenchange", () => {
    document.body.classList.toggle("sim-full", !!document.fullscreenElement);
    if (active()) renderFull();
  });
  let lastSize = "";
  window.addEventListener("resize", () => {
    if (!active()) return;
    if (launch) return launch.resize();
    const size = view === "design" ? $("#sim-canvas").clientWidth + "x" + $("#sim-canvas").clientHeight : String(window.innerWidth);
    if (size === lastSize) return;
    lastSize = size; cam = null;
    if (view === "design") { renderCanvas(); if (!$("#sim-pop").hidden) placePopup(); return; }
    // Same flight, new width: keep the replay where it was.
    const was = view === "flight" && !result.problem && replay, playing = was && was.timer;
    renderPage();
    if (was) { replay.show(was.at); if (playing) startReplay(); }
  });

  // ---------- Preflight checks ----------

  function checks() {
    const { a, upper, flight: fl, problem } = result, list = [], top = upper || a;
    const add = (level, title, text, fix) => list.push({ level, title, text, fix });

    if (problem === "fit") {
      const b = a.motorFits ? upper : a, which = !upper ? "Motor" : b === a ? "Booster motor" : "Upper stage motor";
      add("bad", which + " doesn't fit", `The ${b.motor.name} is ${b.motor.diameter} mm wide and ${fmt(b.motor.length)} mm long. ${!upper ? "The tail" : b === a ? "The booster" : "The upper stage"} has room for ${fmt(b.motorRoom.width, 1)} mm by ${fmt(b.motorRoom.length)} mm.`);
      return list;
    }
    if (a.margin < 0) add("bad", "Unstable", "The CG is behind the CP, so this rocket would tumble. Add nose weight or make the fins larger. No flight is predicted until it's stable.");
    else if (a.margin < 1) add("warn", "Barely stable", "Aim for a margin of 1 to 2 calibers. Add nose weight or make the fins larger.");
    else if (a.margin > 3) add("warn", "Overstable", "This rocket will turn hard into the wind. Use smaller fins or less nose weight.");
    else add("ok", "Stable", `The margin is ${fmt(a.margin, 2)} calibers at launch and ${fmt(a.marginBurnout, 2)} at ${upper ? "booster " : ""}burnout.`);
    if (upper) {
      if (upper.margin < 0) add("bad", "Upper stage is unstable", "Once the booster drops off, the CG is behind the CP. Add nose weight or make the upper stage's fins larger. No flight is predicted until it's stable.");
      else if (upper.margin < 1) add("warn", "Upper stage is barely stable", `Its margin is ${fmt(upper.margin, 2)} calibers after the booster drops off. Aim for at least 1.`);
      else if (upper.margin > 3) add("warn", "Upper stage is overstable", `Its margin is ${fmt(upper.margin, 2)} calibers after the booster drops off. Use smaller fins on the upper stage.`);
      else add("ok", "Upper stage is stable", `Its margin is ${fmt(upper.margin, 2)} calibers after the booster drops off.`);
    }

    if (problem === "thrust") add("bad", "Won't leave the rod", `The motor averages ${fmt(fl.averageThrust, 1)} N and the rocket weighs ${fmt(a.launchMass * 9.80665, 1)} N. Use a stronger motor or a lighter rocket.`);
    if (problem) return list;

    if (fl.thrustToWeight < 5) add("warn", "Low thrust-to-weight", `The ratio is ${fmt(fl.thrustToWeight, 1)}:1. Aim for at least 5:1.`);
    else add("ok", "Thrust-to-weight", `${fmt(fl.thrustToWeight, 1)}:1, above the 5:1 rule of thumb.`);
    if (fl.rodSpeed < 13.4) add("warn", "Slow off the rod", `It leaves at ${fmt(fl.rodSpeed, 1)} m/s. Below about 13 m/s (30 mph) the fins may not steer well. Use a longer rod or a stronger motor.`);
    else add("ok", "Rod speed", `It leaves at ${fmt(fl.rodSpeed, 1)} m/s, fast enough for the fins to work.`);

    if (upper) stagingChecks(add);

    if (!top.recovery.length) add("bad", "No recovery system", `Nothing slows ${upper ? "the upper stage" : "this rocket"} down. Add a parachute or streamer${upper ? " to it" : ""}.`);
    else if (fl.dud) { /* already explained by the staging check */ }
    else {
      const onEject = top.recovery.some(c => c.deploy === "eject");
      const best = SIM.nearestDelay(top.motor, fl.bestDelay), fix = onEject && best !== design.motor.delay ? best : null;
      const first = fl.openings[0];
      if (fl.neverOpened.length) add("bad", fl.neverOpened[0] + " never opens", "The rocket lands before it deploys. Check the ejection delay or the opening altitude.", fix);
      if (first && first.deploy !== "altitude") {
        if (first.speed > 15) add("warn", `${first.label} opens ${first.climbing ? "early" : "late"}`, `It opens at ${fmt(first.speed)} m/s, which can tear the parachute or body tube.${onEject ? ` The ideal delay is ${fmt(fl.bestDelay, 1)} s.${fix ? "" : " This motor has no closer delay."}` : ""}`, first.deploy === "eject" ? fix : null);
        else add("ok", "Deployment", `The ${first.label.toLowerCase()} opens near the top, at ${fmt(first.speed)} m/s.${onEject ? ` The ideal delay is ${fmt(fl.bestDelay, 1)} s.` : ""}`);
      }
      const fast = fl.openings.find(o => o.deploy === "altitude" && o.speed > 35);
      if (fast) add("warn", `${fast.label} opens too fast`, `It opens at ${fmt(fast.speed)} m/s on the way down. Slow the rocket with a small parachute at apogee first.`);
      if (!fl.ballistic) {
        if (fl.descentRate > 6.5) add("warn", "Hard landing", `It comes down at ${fmt(fl.descentRate, 1)} m/s. Use a bigger parachute to get below about 6 m/s.`);
        else add("ok", "Soft landing", `It comes down at ${fmt(fl.descentRate, 1)} m/s.`);
      }
    }
    if (design.launch.wind > 8.9) add("warn", "Too windy to fly", "The NAR safety code doesn't allow launches in winds above 20 mph (8.9 m/s).");
    if (fl.maxMach > 0.8) add("warn", "Near the speed of sound", `It reaches Mach ${fmt(fl.maxMach, 2)}. This simulator doesn't model the extra drag there, so the real altitude will be lower.`);
    const high = [a.motor, top.motor].find(m => /[HI]/.test(m.cls)), impulse = upper ? SIM.motorModel(a.motor).total + SIM.motorModel(top.motor).total : 0;
    if (impulse > 640) add("warn", "High-power rocket", `The two motors add up to ${fmt(impulse)} N·s. Over 640 N·s takes Level 2 certification.`);
    else if (high) add("warn", "High-power motor", `You need Level 1 certification to buy and fly an ${high.cls} motor.`);
    return list;
  }

  function stagingChecks(add) {
    const { a, flight: fl } = result, wait = design.booster.wait, direct = SIM.DIRECT.includes(a.motor.id), b = fl.booster, st = fl.staging;
    if (fl.dud) add("bad", "Upper stage never lights", "The rocket is already falling when it's time to light. Light the upper stage sooner.");
    else if (wait === 0 && !direct) add("warn", "Booster can't light the upper stage", `The ${a.motor.name} isn't sold with zero delay, so it can't light the next motor directly. Pick a black-powder booster such as the C6, or use a flight computer and set a wait.`);
    else if (wait === 0) add("ok", "Direct staging", `Use the zero-delay booster version, the ${a.motor.name}-0. It lights the upper stage as it burns out.`);
    else add("warn", "Needs a flight computer", `Waiting ${fmt(wait, 1)} s after burnout takes electronics and an igniter that works in the air. Use a tilt lockout too.`);
    if (st) {
      if (st.tilt > 20) add("warn", "Tilted at staging", `It's ${fmt(st.tilt)}° from vertical when the upper stage lights, so it would fly far off to the side. Wait for less wind or use a stronger booster.`);
      else if (st.speed < 13.4) add("warn", "Slow at staging", `It's only moving at ${fmt(st.speed, 1)} m/s when the upper stage lights. Below about 13 m/s the fins may not steer well.`);
      else add("ok", "Staging", `The upper stage lights at ${fmt(st.z)} m, moving at ${fmt(st.speed)} m/s and ${fmt(st.tilt)}° from vertical.`);
    }
    if (!b) return;
    // A light booster can safely tumble down. A heavy one needs its own parachute.
    const hard = b.chute ? b.landingSpeed > 6.5 : b.landingSpeed > 12 || b.mass > 0.1;
    const how = `The empty booster weighs ${grams(b.mass)} and ${b.chute ? "comes down under its parachute" : "tumbles down"} at ${fmt(b.landingSpeed, 1)} m/s.`;
    if (hard) add("warn", "Booster lands hard", `${how} ${b.chute ? "Give it a bigger parachute." : "Add a parachute to it."}`);
    else add("ok", "Booster recovery", `${how} It lands ${fmt(Math.abs(b.drift))} m from the pad.`);
  }

  // ---------- Flight and Motors views ----------

  function renderPage() {
    stopReplay();
    const el = $("#sim-page"), y = el.scrollTop;
    el.innerHTML = `<div class="sim-inner">${flightHtml()}</div>`;
    if (view === "flight" && !result.problem) {
      setupFlight();
    }
    el.scrollTop = y;
  }

  // ---------- Motor panel ----------

  function showMotors(on) {
    if (on && view !== "design") setView("design");
    if (on && window.innerWidth <= 900 && sel) closePopup(); // no room for both
    const panel = $("#sim-motors");
    panel.hidden = !on;
    $('[data-do="motors"]').setAttribute("aria-expanded", on);
    $("#sim-work").classList.toggle("with-motors", on);
    if (on) { renderMotors(); panel.scrollTop = 0; panel.querySelector("button").focus({ preventScroll: true }); }
    else $('[data-do="motors"]').focus({ preventScroll: true });
    cam = null; renderCanvas();
    if (sel) placePopup();
  }
  const motorRoom = () => $("#sim-motors").hidden || window.innerWidth <= 900 ? 0 : $("#sim-motors").offsetWidth + 16;

  // Flying every motor takes a moment, so while a part is being dragged this waits for a pause.
  let motorTimer = 0;
  function refreshMotors() {
    clearTimeout(motorTimer);
    motorTimer = setTimeout(() => { if (active() && !$("#sim-motors").hidden) renderMotors(); }, 250);
  }

  function renderMotors() {
    clearTimeout(motorTimer);
    const rows = SIM.compareMotors(design), panel = $("#sim-motors");
    const good = rows.filter(r => !r.problem).sort((p, q) => p.flight.apogee - q.flight.apogee), bad = rows.filter(r => r.problem);
    const why = { fit: "doesn't fit", unstable: "unstable", thrust: "too weak" };
    const focused = panel.contains(document.activeElement) && document.activeElement.dataset.motor;
    panel.innerHTML = `
      <div class="motors-head"><h2>Motors</h2><button class="tool" data-do="motors" aria-label="Close motors">✕</button></div>
      <p class="small muted">Every motor that works${design.booster ? ` in the upper stage, with the ${esc(result.a.motor.name)} booster` : " in this rocket"}, each with its best delay.</p>
      ${good.length ? `<ul class="motor-list">${good.map(r => {
        const f = r.flight, b = r.upper || r.a, open = f.openings[0], now = r.motor.id === design.motor.id, name = `${r.motor.name}-${now ? design.motor.delay : r.delay}`;
        const flags = [f.rodSpeed < 13.4 && "Slow off the rod", f.thrustToWeight < 5 && "Low thrust", b.margin < 1 && "Barely stable", b.margin > 3 && "Overstable", !open && "Parachute never opens", open && open.speed > (open.deploy === "altitude" ? 35 : 15) && "Parachute opens fast", f.maxMach > 0.8 && "Near the speed of sound"].filter(Boolean);
        const fl = now && !result.problem ? result.flight : f;
        return `<li class="${now ? "current" : ""}"><div><strong>${r.motor.maker} ${name}</strong>
          <span class="small">${fmt(fl.apogee)} m high · ${fmt(fl.maxSpeed)} m/s · ${fmt(b.margin, 2)} cal</span>
          ${flags.length ? `<span class="motor-flags">${flags.map(t => `<span class="flag">${t}</span>`).join("")}</span>` : ""}</div>
          ${now && r.delay === design.motor.delay ? `<span class="pill">In use</span>` : `<button class="btn btn-ghost btn-sm" data-motor="${r.motor.id}" data-motor-delay="${r.delay}">${now ? `Use ${r.delay} s delay` : "Use"}</button>`}</li>`;
      }).join("")}</ul>` : `<p>No motor works with this design yet. Check the stability and the size of the tail tube.</p>`}
      ${bad.length ? `<p class="small muted">Left out: ${bad.map(r => `${r.motor.name} (${why[r.problem]})`).join(", ")}.</p>` : ""}`;
    if (focused) panel.querySelector("button").focus({ preventScroll: true });
  }

  const METRICS = {
    z: { label: "Altitude", unit: "m", dp: 0 },
    vz: { label: "Vertical speed", unit: "m/s", dp: 1 },
    accel: { label: "Acceleration", unit: "g", dp: 1 },
    thrust: { label: "Thrust", unit: "N", dp: 1 },
    drag: { label: "Drag", unit: "N", dp: 2 },
    mach: { label: "Mach number", unit: "", dp: 2 }
  };

  function flightHtml() {
    const { flight: fl, problem } = result, order = { bad: 0, warn: 1, ok: 2 };
    const list = checks().sort((p, q) => order[p.level] - order[q.level]);
    const tile = (label, value, sub) => `<div class="stat"><span class="stat-label">${label}</span><span class="stat-num">${value}</span><span class="small muted">${sub}</span></div>`;
    const slanted = design.launch.wind || design.launch.angle;
    return `<h1>Predicted flight</h1>
      ${problem ? "" : `<div class="sim-stats${fl.booster ? " six" : ""}">
        ${tile("Apogee", fmt(fl.apogee) + " m", fmt(fl.apogee * 3.28084) + " ft")}
        ${tile("Top speed", fmt(fl.maxSpeed) + " m/s", fmt(fl.maxSpeed * 2.23694) + " mph · Mach " + fmt(fl.maxMach, 2))}
        ${tile("Peak acceleration", fmt(fl.maxAccel / 9.80665, 1) + " g", "during the burn")}
        ${tile("Landing distance", fmt(Math.abs(fl.drift)) + " m", slanted ? (fl.drift >= 0 ? "downwind" : "upwind") + " of the pad" : "from the pad")}
        ${tile("Flight time", fmt(fl.time) + " s", fl.landingSpeed < 100 ? "touches down at " + fmt(fl.landingSpeed, 1) + " m/s" : "")}
        ${fl.booster ? tile("Booster lands", fmt(Math.abs(fl.booster.drift)) + " m", "from the pad, at " + fmt(fl.booster.landingSpeed, 1) + " m/s") : ""}
      </div>`}
      <ul class="card sim-checks">${list.map(c => `<li class="${c.level}"><span class="check-icon" role="img" aria-label="${WORD[c.level]}">${ICON[c.level]}</span><div><strong>${c.title}</strong><p>${c.text}</p>
        ${c.fix ? `<button class="btn btn-ghost btn-sm" data-delay="${c.fix}">Use the ${c.fix}-second delay</button>` : ""}</div></li>`).join("")}</ul>
      ${problem ? "" : `
      <div class="sim-flight">
        <div class="card">
          <h2>Replay</h2>
          <div id="replay-view"></div>
          <div class="replay-bar">
            <button class="btn btn-primary btn-sm" data-do="play" id="replay-play">▶ Play</button>
            <input type="range" id="replay-at" min="0" max="${fl.points.length - 1}" value="0" aria-label="Flight time">
            <select id="replay-speed" aria-label="Replay speed">${[1, 5, 10, 20].map(s => `<option value="${s}" ${s === speed ? "selected" : ""}>${s}×</option>`).join("")}</select>
          </div>
          <p class="replay-read" id="replay-read"></p>
        </div>
        <div class="sim-charts">${chartKeys.map((key, i) => `<div class="card">
          <select class="chart-pick" data-chart-pick="${i}" aria-label="Choose what to plot">${Object.entries(METRICS).map(([k, m]) => `<option value="${k}" ${k === key ? "selected" : ""}>${m.label}${m.unit ? " (" + m.unit + ")" : ""}</option>`).join("")}</select>
          <div class="chart" data-chart="${key}"></div></div>`).join("")}</div>
      </div>
      <details class="card"><summary>Flight events and data</summary>
        <div class="table-wrap"><table class="table"><thead><tr><th>Event</th><th>Time</th><th>Altitude</th><th>Speed</th></tr></thead><tbody>
          ${fl.events.map(v => `<tr><td>${v.name}</td><td>${fmt(v.t, 2)} s</td><td>${fmt(v.z)} m</td><td>${fmt(v.v, 1)} m/s</td></tr>`).join("")}
        </tbody></table></div>
        <button class="btn btn-ghost btn-sm" data-do="csv">Download flight data (CSV)</button>
      </details>`}
      <p class="small muted">These are estimates. Real flights vary with build quality, weather, and the individual motor. Always follow the NAR or Tripoli safety code.</p>`;
  }

  function ticks(lo, hi, n) {
    const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw));
    const s = [1, 2, 5, 10].map(k => k * p).find(v => v >= raw * 0.999), out = [];
    for (let v = Math.ceil(lo / s) * s; v <= hi + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v);
    return { values: out, dp: Math.max(0, -Math.floor(Math.log10(s) + 1e-9)) };
  }

  // Draws the replay and both charts, tied together by one point in time.
  function setupFlight() {
    const fl = result.flight, pts = fl.points;
    const charts = [...root.querySelectorAll("[data-chart]")].map(box => {
      const key = box.dataset.chart, M = METRICS[key], W = box.clientWidth, H = 190, l = 48, r = 14, t = 22, b = 26;
      const vals = pts.map(p => p[key]), lo = Math.min(0, ...vals), hi = Math.max(...vals, 1e-3), pad = (hi - lo) * 0.05;
      const y0 = lo < 0 ? lo - pad : 0, y1 = hi + pad;
      const X = v => l + v / fl.time * (W - l - r), Y = v => H - b - (v - y0) / (y1 - y0) * (H - t - b);
      const line = pts.map((p, i) => `${i ? "L" : "M"}${X(p.t).toFixed(1)} ${Y(p[key]).toFixed(1)}`).join("");
      const peak = pts.reduce((a, p) => p[key] > a[key] ? p : a), px = X(peak.t), right = px < W * 0.6;
      const ty = ticks(y0, y1, 4), tx = ticks(0, fl.time, W < 420 ? 4 : 6);
      box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${M.label} over time, peaking at ${fmt(peak[key], M.dp)} ${M.unit} after ${fmt(peak.t, 1)} seconds. Use the arrow keys to read values.">
        ${ty.values.map(v => `<line class="${v === 0 ? "axis" : "gridline"}" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, ty.dp)}</text>`).join("")}
        ${tx.values.map(v => `<text x="${X(v)}" y="${H - 8}" text-anchor="middle">${fmt(v, tx.dp)} s</text>`).join("")}
        ${key === "z" ? `<path class="area" d="${line}L${X(fl.time)} ${Y(0)}L${X(0)} ${Y(0)}Z"/>` : ""}
        <path class="series" d="${line}"/><circle class="dot" cx="${px}" cy="${Y(peak[key])}" r="4"/>
        <text class="peak" x="${px + (right ? 9 : -9)}" y="${Y(peak[key]) - 5}" text-anchor="${right ? "start" : "end"}">${fmt(peak[key], M.dp)} ${M.unit}</text>
        <g class="cursor" visibility="hidden"><line class="crosshair" y1="${t}" y2="${H - b}"/><circle class="dot" r="4"/></g></svg><div class="chart-tip" hidden></div>`;
      return { box, key, M, W, l, r, X, Y };
    });

    // Side view of the flight path, with the same scale both ways.
    const box = $("#replay-view"), W = box.clientWidth, H = 380;
    const drop = fl.booster ? fl.booster.points : [], xs = pts.concat(drop).map(p => p.x), x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), top = Math.max(fl.apogee, 1);
    const k = Math.min((H - 64) / top, (W - 60) / Math.max(x1 - x0, 1));
    const ox = W / 2 - (x0 + x1) / 2 * k, oy = H - 28;
    const trace = list => list.map((p, i) => `${i ? "L" : "M"}${(ox + p.x * k).toFixed(1)} ${(oy - p.z * k).toFixed(1)}`).join("");
    const bar = ticks(0, Math.max(top, 2), 3).values[1], windy = design.launch.wind > 0;
    box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Flight path seen from the side, ${fmt(fl.apogee)} meters high and ${fmt(Math.abs(fl.drift))} meters across.">
      <rect class="ground" x="0" y="${oy}" width="${W}" height="${H - oy}"/>
      ${drop.length ? `<path class="path drop" d="${trace(drop)}"/>` : ""}<path class="path" d="${trace(pts)}"/><circle class="pad" cx="${ox}" cy="${oy}" r="4"/><text x="${ox}" y="${oy + 19}" text-anchor="middle">Pad</text>
      <path class="scale" d="M16 ${oy - 10}v${-bar * k}m-4 0h8m-8 ${bar * k}h8"/><text x="26" y="${oy - 10 - bar * k / 2 + 4}">${fmt(bar)} m</text>
      ${windy ? `<text x="${W - 12}" y="20" text-anchor="end">Wind ${fmt(design.launch.wind, 1)} m/s →</text>` : ""}
      ${drop.length ? `<g id="replay-booster"><path class="canopy" d="M-9 -15A9 7 0 0 1 9 -15ZM-9 -15L0 -3L9 -15"/><path class="rk" d="M-4 -5H4V5H-4ZM-4 0L-8 7H-4ZM4 0L8 7H4Z"/></g>` : ""}
      <g id="replay-rocket"><path class="canopy" d="M-11 -20A11 9 0 0 1 11 -20ZM-11 -20L0 -4L11 -20"/><path class="rk" d="M0 -11C4 -6 4 -2 4 8H-4C-4 -2 -4 -6 0 -11ZM-4 3L-8 10H-4ZM4 3L8 10H4Z"/></g></svg>`;

    function show(i, over) {
      i = clamp(i, 0, pts.length - 1);
      replay.at = i;
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], event = fl.events.filter(e => e.t <= p.t + 0.03).pop();
      const turn = p.chute || (p.z === 0 && i === 0) ? 0 : Math.atan2(q.x - o.x, q.z - o.z) * 180 / Math.PI;
      const rocket = $("#replay-rocket");
      rocket.setAttribute("transform", `translate(${ox + p.x * k} ${oy - p.z * k - 8}) rotate(${turn})`);
      rocket.querySelector(".canopy").setAttribute("visibility", p.chute && i < pts.length - 1 ? "visible" : "hidden");
      if (drop.length) {
        // Until it drops off, the booster is hidden behind the rocket.
        const j = drop.findIndex(q => q.t >= p.t), n = p.t < drop[0].t ? -1 : j < 0 ? drop.length - 1 : j, piece = $("#replay-booster");
        piece.setAttribute("visibility", n < 0 ? "hidden" : "visible");
        if (n >= 0) {
          const q = drop[n], down = n === drop.length - 1, chuted = fl.booster.chute && !down && n > 0 && q.z < drop[n - 1].z;
          piece.setAttribute("transform", `translate(${ox + q.x * k} ${oy - q.z * k - 6}) rotate(${fl.booster.chute || down ? 0 : (q.t - drop[0].t) * 200 % 360})`);
          piece.querySelector(".canopy").setAttribute("visibility", chuted ? "visible" : "hidden");
        }
      }
      $("#replay-at").value = i;
      $("#replay-read").innerHTML = `<span><strong>${fmt(p.t, 1)} s</strong></span><span><strong>${fmt(p.z)} m</strong> up</span><span><strong>${fmt(p.vz, 1)} m/s</strong></span><span class="muted">${event ? event.name : "On the pad"}</span>`;
      charts.forEach(c => {
        const cur = c.box.querySelector(".cursor"), tip = c.box.querySelector(".chart-tip"), x = c.X(p.t), ln = cur.querySelector("line"), dot = cur.querySelector("circle");
        cur.setAttribute("visibility", "visible");
        ln.setAttribute("x1", x); ln.setAttribute("x2", x); dot.setAttribute("cx", x); dot.setAttribute("cy", c.Y(p[c.key]));
        tip.hidden = c !== over;
        if (c !== over) return;
        tip.innerHTML = `<strong>${fmt(p[c.key], c.M.dp)} ${c.M.unit}</strong><span>${fmt(p.t, 1)} s${event ? " · after: " + event.name.toLowerCase() : ""}</span>`;
        tip.style.left = clamp(x < c.W / 2 ? x + 12 : x - tip.offsetWidth - 12, 0, c.W - tip.offsetWidth) + "px";
      });
    }
    const nearest = time => pts.reduce((best, p, i) => Math.abs(p.t - time) < Math.abs(pts[best].t - time) ? i : best, 0);
    replay = { at: 0, pts, show, nearest, timer: 0 };
    charts.forEach(c => {
      const svg = c.box.querySelector("svg"), hide = () => { c.box.querySelector(".chart-tip").hidden = true; };
      svg.addEventListener("pointermove", e => {
        stopReplay();
        show(nearest((e.clientX - svg.getBoundingClientRect().left - c.l) / (c.W - c.l - c.r) * fl.time), c);
      });
      svg.addEventListener("pointerleave", hide);
      svg.addEventListener("blur", hide);
      svg.addEventListener("keydown", e => {
        const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!dir) return;
        e.preventDefault(); stopReplay();
        show(replay.at + dir * Math.max(1, Math.round(pts.length / 100)), c);
      });
    });
    show(0);
  }

  function startReplay() {
    const r = replay;
    if (r.at >= r.pts.length - 1) r.show(0);
    let time = r.pts[r.at].t, last = 0;
    $("#replay-play").textContent = "⏸ Pause";
    const frame = now => {
      if (!active() || replay !== r || !r.timer) return;
      if (last) time += (now - last) / 1000 * speed;
      last = now;
      r.show(r.nearest(time));
      if (time >= r.pts[r.pts.length - 1].t) return stopReplay();
      r.timer = requestAnimationFrame(frame);
    };
    r.timer = requestAnimationFrame(frame);
  }

  function stopReplay() {
    if (!replay || !replay.timer) return;
    cancelAnimationFrame(replay.timer);
    replay.timer = 0;
    const b = active() && $("#replay-play");
    if (b) b.textContent = "▶ Play";
  }

  function downloadCsv() {
    const cols = { time_s: "t", altitude_m: "z", vertical_speed_m_s: "vz", downrange_m: "x", acceleration_g: "accel", mach: "mach", thrust_n: "thrust", drag_n: "drag" };
    const rows = [Object.keys(cols).join(",")].concat(result.flight.points.map(p => Object.values(cols).map(c => p[c].toFixed(3)).join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    a.download = (design.name.replace(/[^\w-]+/g, "-") || "rocket") + "-flight.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  window.RC_SIM_UI = { mount, STARTERS };
})();
