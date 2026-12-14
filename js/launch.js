// RocketCraft launch view: plays back a simulated flight as an animated scene.
// sim.js has already worked out the whole flight. This file only draws it, so everything on
// screen depends on the current time alone, and rewinding is as easy as playing forward.
//
// start(el, { design, result, notes, muted, onMute, onLanded, onExit }) fills "el" and returns { stop, resize, key }.

(function () {
  "use strict";

  const COUNTDOWN = 3, AFTER = 2.5;           // seconds shown before liftoff and after landing
  const FAST = 2, FASTER = 3;                 // the two fast forward speeds
  const DEG = Math.PI / 180;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, u) => a + (b - a) * u;
  const ease = u => u * u * (3 - 2 * u);
  const fmt = (v, dp) => (Math.abs(v) < 0.5 * 10 ** -(dp || 0) ? 0 : v).toLocaleString("en-US", { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 });
  // The same "random" number for the same input, so scenery and smoke stay put when time runs backward.
  const rand = (a, b) => { const v = Math.sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Moves a "#rrggbb" color toward white (by > 0) or navy (by < 0).
  function shade(color, by) {
    const to = by > 0 ? [255, 255, 255] : [40, 58, 100];
    return `rgb(${[1, 3, 5].map((n, i) => Math.round(mix(parseInt(color.slice(n, n + 2), 16), to[i], Math.abs(by)))).join()})`;
  }

  // Position in a list of points at time t, blending between the two nearest.
  function between(pts, t) {
    let lo = 0, hi = pts.length - 1;
    if (t <= pts[0].t) return { i: 0, j: 0, u: 0 };
    if (t >= pts[hi].t) return { i: hi, j: hi, u: 0 };
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].t <= t) lo = mid; else hi = mid; }
    return { i: lo, j: hi, u: (t - pts[lo].t) / (pts[hi].t - pts[lo].t) };
  }

  // Which way the nose points at each moment, in radians clockwise from straight up.
  // It follows the oncoming air, turning at a limited rate so it swings over at the top.
  function headings(pts, tilt, wind, rodTime) {
    const out = [-tilt];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[Math.min(pts.length - 1, i + 1)], dt = p.t - a.t;
      const vx = (b.x - a.x) / Math.max(1e-3, b.t - a.t);
      const want = p.t <= rodTime ? -tilt : p.chute ? 0 : Math.atan2(vx - wind, p.vz);
      const turn = Math.atan2(Math.sin(want - out[i - 1]), Math.cos(want - out[i - 1])), most = 150 * DEG * dt;
      out.push(out[i - 1] + clamp(turn, -most, most));
    }
    return out;
  }

  function start(el, { design, result, notes, muted, onMute, onLanded, onExit }) {
    const SIM = window.RC_SIM, fl = result.flight, pts = fl.points, stack = result.a, top = result.upper || stack;
    const failed = !!fl.failed, wind = design.launch.wind, tilt = design.launch.angle * DEG;
    const end = pts[pts.length - 1].t, last = Math.ceil((end + AFTER) * 100) / 100; // a whole step of the timeline
    const eventAt = name => (fl.events.find(e => e.name === name) || { t: Infinity }).t;
    const rodTime = failed ? Infinity : eventAt("Leaves the rod");
    const heading = headings(pts, tilt, wind, rodTime);
    const drop = fl.booster ? fl.booster.points : null, splitAt = drop ? drop[0].t : Infinity;
    const boosterPart = SIM.boosterAt(design);
    const maxThrust = Math.max(...pts.map(p => p.thrust), 1e-3);
    const speeds = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return Math.hypot((b.x - a.x) / Math.max(1e-3, b.t - a.t), p.vz); });

    // Parachutes and streamers, with when each one opens.
    const openTimes = fl.events.filter(e => / opens$/.test(e.name)).map(e => e.t), spare = top.recovery.slice();
    const opened = (fl.openings || []).map((o, n) => {
      const c = spare.splice(spare.findIndex(r => r.label === o.label && r.deploy === o.deploy), 1)[0];
      return { t: openTimes[n], streamer: c.label === "Streamer", color: SIM.colorOf(c), size: Math.sqrt(c.cda / 0.8 * 4 / Math.PI) };
    });
    const drops = drop ? stack.recovery.slice(top.recovery.length).map(c => ({ size: Math.sqrt(c.cda / 0.8 * 4 / Math.PI), streamer: c.label === "Streamer", color: SIM.colorOf(c) })) : [];
    const dropPeak = drop ? drop.reduce((a, p) => p.z > a.z ? p : a).t : 0;

    // Smoke puffs left behind while a motor burns, evenly spread along the path.
    const puffs = [], apart = Math.max(0.5, fl.apogee / 800);
    pts.forEach((p, i) => {
      const o = pts[i - 1];
      if (!o || !(o.thrust > 0)) return;
      const n = Math.ceil(Math.hypot(p.x - o.x, p.z - o.z) / apart);
      for (let j = 0; j < n; j++) { const u = j / n; puffs.push({ t: mix(o.t, p.t, u), x: mix(o.x, p.x, u), z: mix(o.z, p.z, u), n: puffs.length }); }
    });

    const steps = [{ name: "Liftoff", t: 0 }].concat(fl.events.filter(e => e.name !== "Leaves the rod").map(e => ({ name: e.name, t: e.t })));
    if (failed) steps.push({ name: "Motor burns out on the pad", t: end });

    // Sounds that play once, when the flight passes them going forward.
    const sound = window.RC_SOUND.open(muted), cues = [3, 2, 1].map(n => ({ t: 0.001 - n, play: ["beep"] })).concat({ t: 0.001, play: ["ignite"] });
    fl.events.forEach(e => {
      const play = / opens$/.test(e.name) ? ["pop", "cloth"] : e.name === "Booster burns out and drops off" ? ["pop"] : e.name === "Upper stage lights" ? ["ignite"] : e.name === "Landing" && !failed ? [fl.ballistic ? "crash" : "thud"] : null;
      if (play) cues.push({ t: e.t, play });
    });

    let time = -COUNTDOWN, rate = 1, zoom = 1, cam = "rocket", raf = 0, before = 0, W = 0, H = 0, foot = 0, told = false, shownStep = -2, cardOpen = false;

    // Events on the arc, with short names. Events at the same moment share a dot.
    const SHORT = { "Booster burns out and drops off": "Booster drops", "Upper stage lights": "Upper stage lights", "Upper stage burnout": "Upper burnout", "Motor burnout": "Burnout", "Motor burns out on the pad": "Burnout" };
    const marks = [];
    steps.forEach(s => {
      const name = SHORT[s.name] || s.name.replace(/ opens$/, ""), m = marks[marks.length - 1];
      if (m && s.t - m.t < 0.05) m.name = m.name === "Booster drops" ? "Staging" : m.name + " and " + name.toLowerCase(); else marks.push({ name, t: s.t });
    });

    // Gauges run three quarters of the way around, and are full at this flight's highest value.
    const full = { v: fl.maxSpeed, z: fl.apogee, g: fl.maxAccel / 9.80665 };
    const arc = 'd="M21.7 78.3A40 40 0 1 1 78.3 78.3" pathLength="100"';
    const dial = (id, label, unit) => `<div class="lv-dial"><svg viewBox="0 0 100 100" aria-hidden="true"><path class="track" ${arc}/><path class="fill" data-arc="${id}" ${arc}/></svg><small>${label}</small><strong data-r="${id}"></strong><span>${unit}</span></div>`;
    const camButton = (id, label, d) => `<button data-cam="${id}" title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
    // T+01:48.4
    const clock = t => { const n = Math.round(Math.abs(t) * 10), s = n % 600; return (t < 0 ? "T−" : "T+") + String(Math.floor(n / 600)).padStart(2, "0") + ":" + String(Math.floor(s / 10)).padStart(2, "0") + "." + s % 10; };

    el.innerHTML = `
      <canvas role="img" aria-label="Animated launch"></canvas>
      <div class="lv-top">
        <button class="btn btn-sm lv-btn" data-lv="exit">← Back to design</button>
        <div class="lv-tools"><div class="lv-cams" role="group" aria-label="Camera">
          ${camButton("rocket", "Follow the rocket", "M12 2c3 3 4 6 4 9v6H8v-6c0-3 1-6 4-9ZM8 12l-4 5v3l4-3M16 12l4 5v3l-4-3M12 20v2")}${drop ? camButton("booster", "Follow the booster", "M8 3h8v13H8ZM8 9l-4 6v4l4-3M16 9l4 6v4l-4-3M10 19v2M14 19v2") : ""}${camButton("all", "Show the whole flight", "M2 21h20M4 21C5 1 17 1 19 17M15.500 14.500l3.500 3 2.500-4")}
        </div><div class="lv-cams"><button data-lv="sound"></button></div></div>
      </div>
      <p class="lv-call" aria-live="polite"></p>
      <div class="lv-card" hidden></div>
      <div class="lv-foot">
      <div class="lv-dials">${dial("v", "Speed", "m/s")}${dial("z", "Altitude", "m")}${dial("g", "Acceleration", "g")}</div>
      <div class="lv-arc">
        <svg aria-hidden="true"><circle r="300"/><path class="track"/><path class="fill"/><path class="pin"/></svg>
        <ol class="lv-steps" aria-label="Flight events">${marks.map((m, i) => `<li><button data-step="${i}" title="Go to ${fmt(m.t, 1)} s"><span>${m.name}</span></button></li>`).join("")}</ol>
        <p class="lv-clock"><strong data-r="t"></strong><span data-r="x"></span></p>
      </div>
      <div class="lv-bar">
        <p class="lv-state"><span class="lv-rate" role="status"></span><span class="lv-note">Wind ${fmt(wind, 1)} m/s${wind ? " →" : ""} · Scroll to zoom</span></p>
        <div class="lv-line"><div class="lv-ticks" aria-hidden="true">${steps.map(s => `<i style="--at:${(s.t + COUNTDOWN) / (last + COUNTDOWN)}"></i>`).join("")}</div>
          <input type="range" min="${-COUNTDOWN}" max="${last}" step="0.01" aria-label="Flight time"></div>
        <div class="lv-keys">
          <button data-lv="restart" title="Back to the countdown" aria-label="Back to the countdown">↻</button>
          <button data-lv="back" title="Play backward ( , )" aria-label="Play backward">◀︎</button>
          <button data-lv="play" class="lv-play"></button>
          <button data-lv="fwd" title="Fast forward, ${FAST}× ( . )" aria-label="Fast forward">▶︎▶︎</button>
          <button data-lv="faster" title="Faster, ${FASTER}× ( . again)" aria-label="Faster forward">▶︎▶︎▶︎</button>
          <button data-lv="slow" class="lv-slow" title="Quarter speed">Slow</button>
        </div>
      </div>
      </div>`;
    const $ = s => el.querySelector(s), canvas = $("canvas"), g = canvas.getContext("2d"), slider = $("input"), read = {};
    el.querySelectorAll("[data-r]").forEach(n => { read[n.dataset.r] = n; });
    const arcs = {};
    el.querySelectorAll("[data-arc]").forEach(n => { arcs[n.dataset.arc] = n; });
    const arcBox = $(".lv-arc"), stepButtons = [...el.querySelectorAll("[data-step]")];

    // ---------- Where things are ----------

    function rocketAt(t) {
      const { i, j, u } = between(pts, t), p = pts[i], q = pts[j], get = k => mix(p[k], q[k], u);
      const body = t < splitAt ? stack : top, out = opened.filter(o => o.t <= t);
      const s = { x: get("x"), z: t <= 0 ? 0 : get("z"), vz: t <= 0 ? 0 : get("vz"), g: t <= 0 ? 0 : get("accel"), speed: t <= 0 ? 0 : mix(speeds[i], speeds[j], u), thrust: t < 0 || t >= end ? 0 : get("thrust"), angle: mix(heading[i], heading[j], u), body, out };
      const fallen = failed ? 0 : ease(clamp((t - end) / 0.8, 0, 1));
      s.fallen = out.length ? fallen : 0;
      if (out.length) s.angle = mix(s.angle + Math.sin((t - out[0].t) * 2.1) * 0.13 * clamp((t - out[0].t) / 1.5, 0, 1), 90 * DEG, s.fallen);
      // The path is the tail's. Once the booster is gone, the upper stage rides where it was in the stack.
      s.lift = t < splitAt ? 0 : (stack.length - top.length) * clamp(s.z / 10, 0, 1);
      s.fore = body.cg; s.aft = body.length - body.cg; s.radius = body.dia / 2;
      return s;
    }

    function boosterPos(t) {
      const { i, j, u } = between(drop, t), p = drop[i], q = drop[j], long = stack.length - top.length, done = t >= drop[drop.length - 1].t;
      const chuted = drops.length && t > dropPeak, h = heading[between(pts, splitAt).i];
      const s = { x: mix(p.x, q.x, u), z: mix(p.z, q.z, u), lift: 0, fore: long / 2, aft: long / 2, radius: stack.dia / 2, done, out: chuted ? drops.map(d => Object.assign({ t: dropPeak }, d)) : [] };
      s.fallen = done ? ease(clamp((t - drop[drop.length - 1].t) / 0.8, 0, 1)) : 0;
      s.angle = done ? 90 * DEG : chuted ? Math.sin((t - dropPeak) * 2.3) * 0.15 : h + (t - splitAt) ** 2 / (0.6 + t - splitAt) * 200 * DEG;
      return s;
    }
    // Height of the center above the lowest point of the body, so it always rests on the ground.
    const low = s => Math.max(-s.fore * Math.cos(s.angle), s.aft * Math.cos(s.angle)) + s.radius * Math.abs(Math.sin(s.angle)) + s.lift;

    // Screen placement. "k" is pixels per meter for the world, "size" for the rocket. They match up close.
    function frameAt(t) {
      const r = rocketAt(t), b = drop && t >= splitAt ? boosterPos(t) : null, f = { r, b };
      if (cam === "all") {
        const xs = pts.concat(drop || []).map(p => p.x), x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), room = W > 900 ? 260 : 30;
        f.k = Math.min((H - foot - 150) / Math.max(fl.apogee, 1), (W - 2 * room) / Math.max(x1 - x0, 1)) * zoom;
        f.size = Math.max(f.k, 46 / stack.length);
        f.ground = H - foot + 10; f.x0 = W / 2 - (x0 + x1) / 2 * f.k;
        return f;
      }
      const open = H - foot * 0.6, s = cam === "booster" && b ? b : r, chute = s.out.length ? ease(clamp((t - s.out[0].t) / 1.2, 0, 1)) : 0;
      const close = Math.min(open * mix(0.36, 0.19, chute * (1 - s.fallen)), W * 0.4) / stack.length, far = 9;
      f.k = (far + Math.max(0, close - far) / (1 + (s.z / 6) ** 1.5)) * zoom;
      f.size = Math.max(f.k, clamp(open * 0.23 * Math.sqrt(zoom), 34, 400) / stack.length);
      f.ground = open * mix(0.58, 0.67, chute) + s.z * f.k + low(s) * f.size;
      f.x0 = W / 2 - s.x * f.k;
      return f;
    }

    // ---------- Drawing ----------

    function sky(f) {
      const up = clamp((f.ground - H / 2) / f.k / 9000, 0, 1), c = (a, b) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], up))).join()})`;
      const grad = g.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, c([62, 132, 206], [8, 18, 52])); grad.addColorStop(1, c([190, 222, 245], [58, 110, 180]));
      g.fillStyle = grad; g.fillRect(0, 0, W, H);

      // Clouds, in a grid that gets coarser as you zoom out so there are never too many.
      let cell = 45;
      while (cell * f.k < 260) cell *= 2;
      const gap = cell * f.k, i0 = Math.floor(-f.x0 / gap) - 1, i1 = Math.ceil((W - f.x0) / gap) + 1;
      const j0 = Math.max(1, Math.floor((f.ground - H) / gap) - 1), j1 = Math.ceil(f.ground / gap) + 1;
      if (i1 - i0 < 40 && j1 - j0 < 40) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        if (rand(i + cell, j) > 0.42) continue;
        const x = f.x0 + (i + rand(j, i)) * gap, y = f.ground - (j + rand(i, j + 9)) * gap, w = gap * mix(0.12, 0.3, rand(i + 3, j));
        g.fillStyle = `rgba(255,255,255,${mix(0.35, 0.75, rand(i, j + 4))})`;
        g.beginPath();
        for (const [dx, dy, q] of [[-0.6, 0.06, 0.3], [-0.2, -0.1, 0.42], [0.25, -0.04, 0.36], [0.65, 0.08, 0.26]]) { g.moveTo(x + dx * w + q * w, y + dy * w); g.ellipse(x + dx * w, y + dy * w, q * w, q * w * 0.62, 0, 0, 7); }
        g.fill();
      }

      // Altitude lines
      const raw = 110 / f.k, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(n => n * p).find(v => v >= raw);
      g.font = "12px system-ui, sans-serif"; g.textAlign = "right";
      for (let h = Math.max(step, Math.ceil((f.ground - H) / f.k / step) * step); f.ground - h * f.k > 0; h += step) {
        const y = f.ground - h * f.k;
        g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(0, y, W, 1);
        g.fillStyle = "rgba(15,27,51,.75)"; g.fillText(fmt(h, step < 1 ? 1 : 0) + " m", W - 12, y - 5);
      }
    }

    function land(f) {
      const y = f.ground;
      if (y > H + 900) return;
      // Scenery far away keeps its size when the camera is right next to the rocket.
      const kb = Math.min(f.k, 13), shift = W / 2 - (W / 2 - f.x0) / f.k * kb;
      const ridge = (amp, span, color, slide) => {
        g.fillStyle = color; g.beginPath(); g.moveTo(0, y + 1);
        for (let x = 0; x <= W + 12; x += 12) { const v = (x - shift * slide) / span; g.lineTo(x, y - amp * (0.55 + 0.3 * Math.sin(v) + 0.15 * Math.sin(v * 2.7 + 1))); }
        g.lineTo(W + 12, y + 1); g.fill();
      };
      const tall = clamp(kb / 13, 0.15, 1);
      ridge(95 * tall, 210, "#8fb0c4", 0.15); ridge(55 * tall, 130, "#7fa68c", 0.4);
      const gap = Math.max(26, 7 * kb);
      for (let i = Math.floor(-shift / gap) - 1; i < (W - shift) / gap + 1; i++) {
        if (rand(i, 2) < 0.35) continue;
        const x = shift + (i + rand(i, 5) * 0.8) * gap, h = mix(20, 46, rand(i, 7)) * tall;
        g.fillStyle = rand(i, 8) > 0.5 ? "#3f7350" : "#4d8259";
        g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + h * 0.28, y); g.lineTo(x - h * 0.28, y); g.fill();
      }
      const grass = g.createLinearGradient(0, y, 0, y + 260);
      grass.addColorStop(0, "#7cab62"); grass.addColorStop(1, "#4d7d45");
      g.fillStyle = grass; g.fillRect(0, y, W, Math.max(0, H - y) + 1);

      // Launch pad, drawn to the rocket's scale
      const S = f.size, x = f.x0, L = stack.length * S, rod = Math.max(design.launch.rod * S, L * 1.05), side = stack.dia / 2 * S + Math.max(2, L * 0.012);
      const dx = -Math.sin(tilt), dy = -Math.cos(tilt), ox = side * Math.cos(tilt), oy = -side * Math.sin(tilt);
      if (x < -L * 3 || x > W + L * 3) return;
      g.lineCap = "round"; g.strokeStyle = "#3a4762"; g.lineWidth = Math.max(1.5, L * 0.014);
      g.beginPath(); g.moveTo(x, y + L * 0.03); g.lineTo(x - L * 0.24, y + L * 0.14); g.moveTo(x, y + L * 0.03); g.lineTo(x + L * 0.24, y + L * 0.14); g.moveTo(x, y); g.lineTo(x, y + L * 0.17); g.stroke();
      g.strokeStyle = "#d5dceb"; g.lineWidth = Math.max(1.2, L * 0.01);
      g.beginPath(); g.moveTo(x + ox, y + oy + L * 0.03); g.lineTo(x + ox + dx * rod, y + oy + dy * rod); g.stroke();
      g.fillStyle = "#56637f"; g.fillRect(x - L * 0.13, y, L * 0.26, Math.max(2, L * 0.03));
    }

    function smoke(f, t) {
      const px = (x, age) => f.x0 + (x + wind * age * 0.6) * f.k, base = Math.max(stack.dia * f.size * 0.6, cam === "all" ? 1.5 : 5);
      for (const p of puffs) {
        const age = t - p.t;
        if (age < 0.03 || age > 7) continue;
        const x = px(p.x, age) + (rand(p.n) - 0.5) * base * Math.min(2, age * 2), y = f.ground - p.z * f.k, r = base * (0.6 + 1.6 * Math.sqrt(age));
        if (y < -60 || y > H + 60 || x < -60 || x > W + 60) continue;
        g.fillStyle = `rgba(240,243,248,${0.5 * (1 - age / 7) ** 1.5})`;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
      // The cloud that rolls out from the pad, and dust where something lands
      const burst = (x, at, color, size, n) => {
        const age = t - at;
        if (age <= 0 || age > 5) return;
        const a = 0.55 * (1 - age / 5) ** 1.5, go = 1 - Math.exp(-age * 2.5);
        g.fillStyle = `rgba(${color},${a})`;
        for (let i = 0; i < n; i++) {
          const way = (i / (n - 1) * 2 - 1), r = size * (0.12 + 0.2 * go * (0.6 + rand(i, n)));
          g.beginPath(); g.arc(px(x, age) + way * size * go, f.ground - r * 0.5 - size * 0.12 * go * rand(i, 3), r, 0, 7); g.fill();
        }
      };
      const L = stack.length * f.size;
      burst(0, 0, "236,240,246", L * 0.55, 11);
      if (!failed) burst(pts[pts.length - 1].x, end, "150,125,90", L * (fl.ballistic ? 0.6 : 0.18), 9);
      if (drop) burst(drop[drop.length - 1].x, drop[drop.length - 1].t, "150,125,90", L * 0.18, 7);
    }

    // Part of the rocket in side view, nose up, with (0, 0) at distance "mid" meters from its tip.
    function body(parts, at, from, mid, S, skipNose) {
      const Y = mm => (mm / 1000 - mid) * S, X = mm => mm / 1000 * S, line = Math.max(0.6, S * 0.0015);
      g.lineWidth = line; g.strokeStyle = "#0f1b33"; g.lineJoin = "round";
      const paint = color => { g.fillStyle = color; g.fill(); g.stroke(); }, behind = [], front = [];
      const tubeColor = (w, c) => { const v = g.createLinearGradient(-X(w), 0, X(w), 0); v.addColorStop(0, shade(c, -0.26)); v.addColorStop(0.4, shade(c, 0.12)); v.addColorStop(1, shade(c, -0.38)); return v; };
      parts.forEach((p, i) => (p.items || []).forEach(it => {
        if (it.type !== "fins") return;
        const x0 = at[i].x - from + p.length - it.position - it.root, R = p.diameter / 2;
        for (let n = 0; n < it.count; n++) {
          const q = Math.PI / 2 + n * 2 * Math.PI / it.count, s = Math.sin(q);
          (Math.cos(q) > 0.01 ? front : behind).push(() => {
            g.beginPath(); g.moveTo(X(R * s), Y(x0)); g.lineTo(X((R + it.height) * s), Y(x0 + it.sweep)); g.lineTo(X((R + it.height) * s), Y(x0 + it.sweep + it.tip)); g.lineTo(X(R * s), Y(x0 + it.root)); g.closePath();
            paint(SIM.colorOf(it));
          });
        }
      }));
      behind.forEach(fn => fn());
      parts.forEach((p, i) => {
        const a = at[i], y = a.x - from;
        if (p.type === "nose") { if (!skipNose) { nosePath(p, a, X, v => Y(y + v)); paint(SIM.colorOf(p)); } return; }
        g.beginPath(); g.moveTo(X(-a.fore), Y(y)); g.lineTo(X(a.fore), Y(y)); g.lineTo(X(a.aft), Y(y + a.length)); g.lineTo(X(-a.aft), Y(y + a.length)); g.closePath();
        paint(p.type === "tube" ? tubeColor(a.fore, SIM.colorOf(p)) : SIM.colorOf(p));
      });
      front.forEach(fn => fn());
    }
    function nosePath(p, a, X, Y) {
      g.beginPath();
      for (const s of [1, -1]) for (let n = 0; n <= 14; n++) { const v = a.length * (s > 0 ? n : 14 - n) / 14; g.lineTo(X(s * SIM.noseRadius(p.shape, v, a.length, a.aft)), Y(v)); }
      g.closePath();
    }

    function flame(width, power, S) {
      const now = performance.now(), L = stack.length * S, long = L * (0.18 + 0.5 * power) * (rate ? 0.88 + 0.12 * Math.sin(now / 23) + 0.06 * Math.sin(now / 11) : 1), w = Math.max(width * 1.1, 3);
      for (const [k, color] of [[1, "rgba(255,120,40,.75)"], [0.65, "rgba(255,200,80,.9)"], [0.32, "#fffbe8"]]) {
        g.fillStyle = color; g.beginPath(); g.moveTo(-w / 2 * Math.sqrt(k), 0);
        g.quadraticCurveTo(-w * k, long * k * 0.35, 0, long * k); g.quadraticCurveTo(w * k, long * k * 0.35, w / 2 * Math.sqrt(k), 0); g.fill();
      }
    }

    // Parachutes pull from (x, y), the front of the body. They settle to the ground after landing.
    function canopies(list, x, y, S, t, fallen, ground) {
      list.forEach((o, n) => {
        const u = ease(clamp((t - o.t) / 0.7, 0, 1)), sway = Math.sin((t - o.t) * 2.1 + 0.6) * 0.1 + (n - (list.length - 1) / 2) * 0.7, r = o.size / 2 * S * u, L = stack.length * S;
        g.strokeStyle = "rgba(20,33,61,.7)"; g.lineWidth = 1;
        if (o.streamer) {
          const long = L * 0.9 * u * (1 - fallen);
          g.strokeStyle = o.color; g.lineWidth = Math.max(2, L * 0.04); g.beginPath(); g.moveTo(x, y);
          for (let i = 1; i <= 16; i++) g.lineTo(x + Math.sin(i * 0.8 - t * 14) * L * 0.035 * Math.min(1, i / 4) + sway * long * i / 32, y - long * i / 16);
          g.stroke();
          return;
        }
        const reach = (r * 2.3 + L * 0.12) * (1 - fallen), cx = mix(x + Math.sin(sway) * reach, x + r * 1.6, fallen), cy = mix(y - Math.cos(sway) * reach, ground, fallen), high = r * mix(0.85, 0.16, fallen);
        g.beginPath(); for (const e of [-1, -0.4, 0.4, 1]) { g.moveTo(x, y); g.lineTo(cx + e * r, cy); } g.stroke();
        for (let i = 0; i < 6; i++) {
          g.fillStyle = i % 2 ? (o.color === "#ffffff" ? "#cfd8ea" : "#fff") : o.color; g.beginPath();
          const a = -Math.cos(Math.PI * i / 6) * r, b = -Math.cos(Math.PI * (i + 1) / 6) * r;
          g.moveTo(cx, cy - high); g.quadraticCurveTo(cx + a * 0.95, cy - high * 0.95, cx + a, cy); g.lineTo(cx + b, cy); g.quadraticCurveTo(cx + b * 0.95, cy - high * 0.95, cx, cy - high); g.fill();
        }
        g.strokeStyle = "rgba(20,33,61,.55)"; g.beginPath(); g.moveTo(cx - r, cy); g.bezierCurveTo(cx - r, cy - high * 1.33, cx + r, cy - high * 1.33, cx + r, cy); g.closePath(); g.stroke();
      });
    }

    function path(f, t) {
      const draw = (list, dash, until) => {
        g.setLineDash(dash); g.beginPath();
        for (let i = 0; i < list.length && list[i].t <= until; i += 2) g.lineTo(f.x0 + list[i].x * f.k, f.ground - list[i].z * f.k);
        g.stroke(); g.setLineDash([]);
      };
      g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.5)"; draw(pts, [5, 6], Infinity);
      if (drop) draw(drop, [2, 5], Infinity);
      g.strokeStyle = "#14213d"; draw(pts, [], t);
    }

    function draw() {
      const t = time, f = frameAt(t), { r, b } = f, S = f.size;
      g.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      sky(f); land(f);
      if (cam === "all") path(f, t);
      smoke(f, t);

      if (b) {
        const x = f.x0 + b.x * f.k, y = f.ground - b.z * f.k - low(b) * S;
        if (b.out.length) canopies(b.out, x + Math.sin(b.angle) * b.fore * S, y - Math.cos(b.angle) * b.fore * S, S, t, b.fallen, f.ground);
        g.save(); g.translate(x, y); g.rotate(b.angle);
        body(design.parts.slice(boosterPart), stack.at.slice(boosterPart), top.length * 1000, b.fore, S);
        g.restore();
      }

      const whole = t < splitAt, parts = whole || boosterPart < 0 ? design.parts : design.parts.slice(0, boosterPart), off = r.out.length > 0;
      const lean = (stack.length - stack.cg) * Math.sin(-tilt) * clamp(1 - r.z / 5, 0, 1) * (t < end ? 1 : 0);
      const x = f.x0 + r.x * f.k + lean * S, y = f.ground - r.z * f.k - low(r) * S, nose = r.body.at[0].length / 1000;
      const grip = r.fore - (off ? nose : 0), hx = x + Math.sin(r.angle) * grip * S, hy = y - Math.cos(r.angle) * grip * S;
      if (off) {
        canopies(r.out, hx, hy, S, t, r.fallen, f.ground);
        // The nose cone comes off to let the parachute out, and hangs beside the body.
        const u = ease(clamp((t - r.out[0].t) / 0.6, 0, 1)), L = r.body.length * S, nx = hx + L * 0.2 * u, ny = Math.min(hy + L * 0.12 * u, f.ground - stack.dia / 2 * S);
        g.strokeStyle = "rgba(20,33,61,.7)"; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(mix(hx, nx, 0.5), hy - L * 0.06, nx, ny); g.stroke();
        g.save(); g.translate(nx, ny); g.rotate(mix(r.angle, mix(165, 90, r.fallen) * DEG, u));
        nosePath(design.parts[0], r.body.at[0], mm => mm / 1000 * S, v => (v / 1000 - nose) * S); g.fillStyle = SIM.colorOf(design.parts[0]); g.strokeStyle = "#0f1b33"; g.fill(); g.stroke(); g.restore();
      }
      g.save();
      g.translate(x, y); g.rotate(r.angle);
      if (r.thrust > 0) { g.save(); g.translate(0, r.aft * S); flame(r.body.motor.diameter / 1000 * S, r.thrust / maxThrust, S); g.restore(); }
      body(parts, r.body.at, 0, r.body.cg, S, off);
      g.restore();
    }

    // ---------- Readouts and time ----------

    function outcome() {
      if (failed) return ["bad", "It never left the pad", "The motor isn't strong enough to lift this rocket."];
      if (fl.ballistic) return ["bad", "Crash landing", `It hit the ground at ${fmt(fl.landingSpeed)} m/s because nothing slowed it down.`];
      if (fl.descentRate > 6.5) return ["warn", "Hard landing", `It came down at ${fmt(fl.descentRate, 1)} m/s. Under about 6 m/s is safer.`];
      return ["ok", "Safe landing", `It came down at ${fmt(fl.descentRate, 1)} m/s.`];
    }

    function card() {
      const [level, title, text] = outcome(), stat = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
      $(".lv-card").innerHTML = `<h2><span class="check-icon" aria-hidden="true">${{ ok: "✓", warn: "!", bad: "✕" }[level]}</span>${title}</h2><p>${text}</p>
        ${failed ? "" : `<dl>${stat("Highest point", fmt(fl.apogee) + " m")}${stat("Top speed", fmt(fl.maxSpeed) + " m/s")}${stat("Flight time", fmt(fl.time) + " s")}${stat("Landed", fmt(Math.abs(fl.drift)) + " m away")}</dl>`}
        ${notes.length ? `<p class="small">To look at: ${notes.join(", ")}.</p>` : ""}
        <div class="lv-actions"><button class="btn btn-primary btn-sm" data-lv="again">Launch again</button><button class="btn btn-ghost btn-sm" data-lv="exit">Back to design</button><button class="btn btn-ghost btn-sm" data-lv="report">Flight report</button></div>`;
      $(".lv-card").className = "lv-card " + level;
    }

    function show() {
      const r = rocketAt(time), done = time >= last - 0.005;
      const rest = time >= end || time <= 0, now = { v: rest ? 0 : r.speed, z: r.z, g: rest ? 0 : r.g };
      read.t.textContent = clock(Math.min(time, end));
      read.x.textContent = fmt(Math.abs(r.x)) + " m from the pad";
      for (const k in now) {
        read[k].textContent = fmt(now[k], k === "g" || (k === "z" && now.z < 10 && !rest) ? 1 : 0);
        const part = full[k] > 0 ? clamp(now[k] / full[k], 0, 1) * 100 : 0;
        arcs[k].style.strokeDasharray = part + " 200";
        arcs[k].style.visibility = part < 0.5 ? "hidden" : "";
      }
      if (document.activeElement !== slider || rate) slider.value = time;
      slider.setAttribute("aria-valuetext", read.t.textContent + ", " + read.z.textContent + " meters up");

      turnArc();
      const at = time < 0 ? -1 : steps.reduce((n, s, i) => s.t <= time ? i : n, -1), call = $(".lv-call");
      if (at !== shownStep) { shownStep = at; stepButtons.forEach((b, i) => { b.classList.toggle("past", marks[i].t <= time); }); }
      const fresh = at >= 0 && time - steps[at].t < 1.6 * Math.max(1, Math.abs(rate));
      const text = time < 0 ? String(Math.ceil(-time)) : fresh && !done ? steps[at].name : "";
      if (call.textContent !== text) { call.textContent = text; call.classList.toggle("count", time < 0); }

      if (done !== cardOpen) { cardOpen = done; if (done) card(); $(".lv-card").hidden = !done; }
      if (done && !told) { told = true; if (!failed) onLanded(); }
      draw();
    }

    // The event arc is the top of a big circle. Events are evenly spaced around it, and it turns
    // so that the current moment is always at the top.
    function turnArc() {
      const R = 300, GAP = 20 * DEG, TOP = 52, w = arcBox.clientWidth, cx = w / 2, most = Math.min(0.95, Math.asin(Math.min(1, (cx - 8) / R)));
      const n = marks.findIndex(m => m.t > time), at = time < 0 ? time / COUNTDOWN : n < 0 ? marks.length - 1 : n - 1 + (time - marks[n - 1].t) / (marks[n].t - marks[n - 1].t);
      const spot = a => (cx + R * Math.sin(a)).toFixed(1) + " " + (TOP + R * (1 - Math.cos(a))).toFixed(1);
      const part = (a, b) => b - a < 1e-4 ? "" : `M${spot(a)}A${R} ${R} 0 0 1 ${spot(b)}`;
      const disc = arcBox.querySelector("circle");
      disc.setAttribute("cx", cx); disc.setAttribute("cy", TOP + R);
      const [track, fill, pin] = arcBox.querySelectorAll("path");
      track.setAttribute("d", part(0, most));
      fill.setAttribute("d", part(-most, 0));
      pin.setAttribute("d", `M${cx} ${TOP + 7}l-6 10h12z`);
      stepButtons.forEach((b, i) => {
        const a = (i - at) * GAP, x = R * Math.sin(a), off = Math.abs(a) > 1.2 || Math.abs(x) > cx - 30;
        b.style.visibility = off ? "hidden" : "";
        if (off) return;
        b.style.transform = `translate(${(cx + x).toFixed(1)}px, ${(TOP + R * (1 - Math.cos(a))).toFixed(1)}px) translate(-50%, -100%)`;
        b.firstElementChild.style.transform = `translateX(${(Math.sin(a) * 52).toFixed(1)}px)`; // keeps the name clear of the line
        b.style.opacity = clamp((cx - 30 - Math.abs(x)) / 30, 0, 1);
      });
    }

    // The motor and the wind, as loud as they should be right now. The wide view hears them from the pad.
    function hear() {
      const r = rate ? rocketAt(time) : null, flying = r && time > 0 && time < end;
      sound.set(r ? r.thrust : 0, flying ? r.speed : 0, cam === "all" && r ? 1 / (1 + r.z / 250) : 1);
    }
    function setMuted(on) {
      muted = !!on; sound.mute(muted);
      const b = $('[data-lv="sound"]');
      b.title = `Turn sound ${muted ? "on" : "off"} (M)`; b.setAttribute("aria-label", `Turn sound ${muted ? "on" : "off"}`);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9Z${muted ? "M17 9.500l5 5M22 9.500l-5 5" : "M16.500 9a4.500 4.500 0 0 1 0 6M19.300 6.300a8.500 8.500 0 0 1 0 11.400"}"/></svg>`;
    }

    function setRate(v) {
      if (v > 0 && time >= last) time = -COUNTDOWN;
      if (v < 0 && time <= -COUNTDOWN) v = 0;
      rate = v;
      const play = $(".lv-play");
      play.textContent = rate ? "⏸\uFE0E" : "▶\uFE0E"; play.title = rate ? "Pause (Space)" : "Play (Space)"; play.setAttribute("aria-label", rate ? "Pause" : "Play");
      $('[data-lv="back"]').classList.toggle("on", rate < 0); $('[data-lv="fwd"]').classList.toggle("on", rate === FAST); $('[data-lv="faster"]').classList.toggle("on", rate === FASTER); $('[data-lv="slow"]').classList.toggle("on", rate === 0.25);
      $(".lv-rate").textContent = !rate ? "Paused" : rate < 0 ? "Backward" : rate === 0.25 ? "¼×" : rate + "×";
      before = 0; cancelAnimationFrame(raf);
      if (rate) raf = requestAnimationFrame(tick);
      hear();
    }
    function tick(now) {
      if (!canvas.isConnected) return sound.stop();
      const was = time;
      if (before) time = clamp(time + Math.min(0.1, (now - before) / 1000) * rate, -COUNTDOWN, last);
      before = now;
      if (rate > 0) cues.forEach(c => { if (c.t > was && c.t <= time) c.play.forEach(sound.play); });
      hear();
      if ((rate > 0 && time >= last) || (rate < 0 && time <= -COUNTDOWN)) setRate(0);
      show();
      if (rate) raf = requestAnimationFrame(tick);
    }
    const jump = (t, r) => { time = clamp(t, -COUNTDOWN, last); if (r !== undefined) setRate(r); show(); };
    // Pressing a speed that's already on goes back to normal.
    const toggle = (v, off) => { setRate(rate === v ? off : v); show(); };
    function setCam(c) {
      cam = c; zoom = 1;
      el.querySelectorAll("[data-cam]").forEach(b => { b.classList.toggle("on", b.dataset.cam === c); b.setAttribute("aria-pressed", b.dataset.cam === c); });
      show();
    }

    const DO = {
      sound() { setMuted(!muted); onMute(muted); },
      exit: () => onExit("design"), report: () => onExit("flight"),
      restart: () => jump(-COUNTDOWN, 0), again: () => jump(-COUNTDOWN, 1),
      back: () => toggle(-1, 0), fwd: () => toggle(FAST, 1), faster: () => toggle(FASTER, 1), slow: () => toggle(0.25, 1), play: () => setRate(rate ? 0 : 1)
    };
    el.onclick = e => {
      const b = e.target.closest("button");
      if (!b) return;
      e.stopPropagation(); // the editor listens for clicks too
      if (b.dataset.lv) DO[b.dataset.lv]();
      else if (b.dataset.cam) setCam(b.dataset.cam);
      else if (b.dataset.step) jump(marks[b.dataset.step].t);
    };
    slider.addEventListener("input", e => { e.stopPropagation(); jump(Number(slider.value), 0); });
    canvas.addEventListener("wheel", e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.15, 8); show(); }, { passive: false });

    function resize() {
      W = canvas.clientWidth; H = canvas.clientHeight; foot = $(".lv-foot").offsetHeight;
      if (!W || !H) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      show();
    }
    resize(); setCam("rocket"); setMuted(muted); setRate(1);
    $(".lv-play").focus({ preventScroll: true });

    return {
      resize,
      stop() { sound.stop(); cancelAnimationFrame(raf); rate = 0; el.onclick = null; el.innerHTML = ""; },
      // Returns true if the key was used.
      key(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return false;
        if (e.key === "Escape") DO.exit();
        else if (e.key === " " && !(e.target.closest("button") && !e.target.closest(".lv-play"))) DO.play();
        else if (e.key === "m" || e.key === "M") DO.sound();
        else if (e.key === ",") DO.back();
        else if (e.key === ".") (rate === FAST ? DO.faster : DO.fwd)();
        else return false;
        return true;
      }
    };
  }

  window.RC_LAUNCH = { start };
})();
