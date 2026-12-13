// The "How high do rockets go?" chart: peak altitudes side by side on one true-to-scale
// axis that zooms from a few kilometers up to orbit.
// Altitudes are in kilometers. Every entry links to where its number came from.

(function () {
  "use strict";

  const FT = 3280.84; // feet per kilometer
  const GROUPS = [
    { id: "irec", name: "IREC target altitudes", color: "#e76624" },
    { id: "amateur", name: "Amateur and student", color: "#338ced" },
    { id: "sounding", name: "NASA sounding rocket", color: "#00a888" },
    { id: "orbital", name: "Falcon 9", color: "#e8edf7" }
  ];
  const IREC = "https://www.soundingrocket.org/uploads/9/0/6/4/9064598/irec_rules_and_requirements_document_v_1.6_.pdf";
  const WIKI = "https://en.wikipedia.org/wiki/Amateur_rocketry";
  const ROCKETS = [
    { name: "IREC 10K", group: "irec", km: 10000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "10,000 ft above the ground, with a commercial (COTS) or student-built (SRAD) motor.", src: IREC },
    { name: "IREC 30K", group: "irec", km: 30000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "30,000 ft above the ground. There are COTS, SRAD, and two-stage categories.", src: IREC },
    { name: "IREC 45K", group: "irec", km: 45000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "45,000 ft above the ground, with two stages.", src: IREC },
    { name: "Polaris", group: "amateur", km: 19.4, who: "Waterloo Rocketry", when: "August 2026", note: "Liquid ethanol and nitrous oxide. Listed as the highest flight by an amateur liquid rocket. Measured above the ground.", src: "https://uwaterloo.ca/news/engineering/waterloos-student-rocketry-team-breaks-world-record" },
    { name: "Stratos II+", group: "amateur", km: 21.457, who: "Delft Aerospace Rocket Engineering", when: "October 2015", note: "Student rocket launched from El Arenosillo, Spain.", src: WIKI },
    { name: "Qu8k", group: "amateur", km: 121000 / FT, who: "Derek Deville", when: "September 2011", note: "Reported 121,000 ft, worked out from accelerometer data because GPS lost its fix.", src: "https://www.theregister.com/2011/10/10/qu8k_launch/" },
    { name: "N2ORTH", group: "amateur", km: 64, who: "HyEnD, University of Stuttgart", when: "April 2023", note: "A student hybrid rocket that flew to more than 64 km.", src: "https://www.uni-stuttgart.de/en/university/news/all/Students-of-the-University-of-Stuttgart-break-altitude-record-for-student-hybrid-rockets/" },
    { name: "MESOS", group: "amateur", km: 293488 / FT, who: "Kip Daugirdas", when: "2022", note: "A homebuilt two-stage rocket. The 293,488 ft figure was reported by its builder.", src: "https://hackaday.com/2022/12/02/the-amateur-rocketry-hack-chat-reaches-for-the-stars" },
    { name: "Traveler IV", group: "amateur", km: 339800 / FT, who: "USC Rocket Propulsion Lab", when: "April 2019", note: "339,800 ft, give or take 16,500 ft. GPS dropped out near the top, so the peak is an estimate.", src: WIKI },
    { name: "GoFast", group: "amateur", km: 385800 / FT, who: "Civilian Space eXploration Team", when: "July 2014", note: "The same team's 2004 GoFast was the first amateur rocket in space, at about 116 km.", src: "https://en.wikipedia.org/wiki/Civilian_Space_eXploration_Team" },
    { name: "Meraki II", group: "amateur", km: 121.6, who: "Ethan Kosoof, New Zealand", when: "April 2025", note: "Two-stage solid, and the first amateur spaceshot from outside the USA.", src: WIKI },
    { name: "Aftershock II", group: "amateur", km: 470000 / FT, who: "USC Rocket Propulsion Lab", when: "October 2024", note: "About 470,000 ft, roughly 80,000 ft above the previous amateur record.", src: "https://viterbischool.usc.edu/news/2024/11/usc-student-rocket-group-shatters-international-amateur-space-record/" },
    { name: "West Point", group: "amateur", km: 149.556, who: "West Point Hypersonic Rocket Team", when: "January 2025", note: "Two-stage student rocket. The U.S. Army reported 149.556 km, but Wikipedia's list of amateur spaceshots doesn't include it.", src: "https://www.army.mil/article/284884" },
    { name: "Terrier-Improved Malemute", group: "sounding", km: 350, who: "NASA Sounding Rockets Program", when: "May 2013, Kwajalein", note: "One of its highest listed flights. How high it goes depends on the payload: student flights from Wallops usually reach 150 to 190 km.", src: "http://astronautix.com/t/terrierimprovedmalemute.html" },
    { name: "Falcon 9 booster", group: "orbital", km: 120, who: "SpaceX", when: "September 2024", note: "The first stage coasts up to about 120 km before it falls back to land. It peaks at a similar height to an amateur spaceshot, but it's moving far faster.", src: "https://wccftech.com/spacex-pushes-falcon-9-rocket-to-the-edge-in-rare-risky-landing/" },
    { name: "Falcon 9 to orbit", group: "orbital", km: 550, who: "SpaceX", when: "Typical Starlink orbit", note: "Starlink satellites orbit at about 550 km. This isn't Falcon 9's limit: it also launches to much higher orbits.", src: "https://en.wikipedia.org/wiki/Starlink" }
  ].sort((a, b) => a.km - b.km);
  const LINES = [[8.849, "Mount Everest"], [35, "Weather balloons, about"], [100, "Edge of space (Kármán line)"], [420, "Space Station, about"]];
  const PRESETS = [["Everything", 620], ["Spaceshots", 170], ["IREC", 17]];
  const MIN = 4, MAX = 700, COL = 78, AXIS = 74, PAD = 30;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let view = { lo: 0, span: 620 }, units = "km", hidden = new Set(); // kept while the user browses other pages

  const digits = v => v < 100 ? 1 : 0;
  const label = km => units === "km" ? `${km.toLocaleString("en-US", { maximumFractionDigits: digits(km) })} km` : `${(Math.round(km * FT / 100) * 100).toLocaleString("en-US")} ft`;

  function mount(root) {
    root.innerHTML = `
<div class="alt-page">
  <div class="container alt-head">
    <div><h1>How high do rockets go?</h1><p class="muted">Peak altitudes on one true scale. Zoom, drag, or select a rocket.</p></div>
    <div class="alt-tools">
      <div class="seg" role="group" aria-label="Jump to">${PRESETS.map(([n, s]) => `<button data-span="${s}">${n}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Units"><button data-unit="km">km</button><button data-unit="ft">ft</button></div>
      <button class="btn btn-ghost btn-sm" data-table aria-pressed="false">Show table</button>
    </div>
  </div>
  <div class="alt-chart" tabindex="0" role="group" aria-label="Altitude chart. Up and down arrows move, plus and minus zoom. Use Show table for the same data as a list.">
    <div class="alt-lines"></div>
    <div class="alt-cols"></div>
    <div class="alt-names"></div>
    <div class="alt-ground"></div>
    <div class="flow-zoom"><button class="tool" data-zoom="0.7" aria-label="Zoom in">+</button><button class="tool" data-zoom="1.43" aria-label="Zoom out">−</button></div>
    <div class="alt-info card" hidden></div>
  </div>
  <div class="alt-table" hidden></div>
  <div class="alt-legend">${GROUPS.map(g => `<button data-group="${g.id}"><span class="alt-mark ${g.id}" style="--c:${g.color}"></span>${g.name}</button>`).join("")}</div>
</div>`;
    const $ = s => root.querySelector(s), chart = $(".alt-chart"), cols = $(".alt-cols"), info = $(".alt-info");
    let scroll = 0, picked = null, shown = [];

    function build() {
      shown = ROCKETS.filter(r => !hidden.has(r.group));
      cols.innerHTML = shown.map((r, i) => `<button class="alt-col" data-i="${i}" style="--c:${GROUPS.find(g => g.id === r.group).color}" aria-label="${r.name}, ${label(r.km)}"><span class="alt-stem"></span><span class="alt-mark ${r.group}"></span><span class="alt-label"><strong>${r.name}</strong><span class="alt-value">${label(r.km)}</span></span></button>`).join("");
      $(".alt-table").innerHTML = `<div class="container"><table class="table"><thead><tr><th>Rocket</th><th>Who</th><th>When</th><th>Altitude (km)</th><th>Altitude (ft)</th><th>Source</th></tr></thead><tbody>${shown.map(r => `<tr><td>${r.name}</td><td>${r.who}</td><td>${r.when}</td><td>${r.km.toFixed(1)}</td><td>${(Math.round(r.km * FT / 100) * 100).toLocaleString("en-US")}</td><td><a href="${r.src}" target="_blank" rel="noopener">Source</a></td></tr>`).join("")}</tbody></table></div>`;
      root.querySelectorAll("[data-group]").forEach(b => { const on = !hidden.has(b.dataset.group); b.classList.toggle("off", !on); b.setAttribute("aria-pressed", on); });
      root.querySelectorAll("[data-unit]").forEach(b => { b.classList.toggle("active", b.dataset.unit === units); b.setAttribute("aria-pressed", b.dataset.unit === units); });
      pick(null);
      draw();
    }

    const size = () => ({ W: chart.clientWidth, H: chart.clientHeight - PAD });
    const Y = km => { const { H } = size(); return H - (km - view.lo) / view.span * H; };

    function draw() {
      const { W, H } = size();
      if (!W || !shown) return;
      view.span = clamp(view.span, MIN, MAX);
      view.lo = clamp(view.lo, 0, MAX - view.span);
      const room = W - AXIS - 64, cw = shown.length ? Math.max(COL, Math.min(150, room / shown.length)) : COL;
      scroll = clamp(scroll, Math.min(0, room - cw * shown.length), 0);

      // Axis
      const k = units === "km" ? 1 : FT, raw = view.span * k / Math.max(3, H / 80), p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(x => x * p).find(x => x >= raw);
      let out = "";
      for (let v = Math.ceil(view.lo * k / step) * step; v <= (view.lo + view.span) * k; v += step) {
        const y = Y(v / k);
        if (y > 12 && y < H - 8) out += `<div class="alt-tick" style="top:${y.toFixed(1)}px"><span>${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${units}</span></div>`;
      }
      let last = Infinity, names = "";
      // Name each line on the left if it's clear of the low rockets there, otherwise on the right.
      const low = shown.length ? Y(shown[Math.min(2, shown.length - 1)].km) - 75 : H;
      LINES.forEach(([km, name]) => {
        const y = Y(km);
        if (y < 16 || y > H - 2 || last - y < 18) return;
        last = y;
        out += `<div class="alt-line" style="top:${y.toFixed(1)}px"></div>`;
        names += `<span class="${y < low ? "left" : "right"}" style="top:${(y - 19).toFixed(1)}px">${name} ${label(km)}</span>`;
      });
      $(".alt-lines").innerHTML = out;
      $(".alt-names").innerHTML = names;
      $(".alt-ground").style.transform = `translateY(${view.lo > 0 ? PAD : 0}px)`;

      // Rockets. One that's out of view keeps its label at the edge, with an arrow.
      [...cols.children].forEach((el, i) => {
        const y = Y(shown[i].km), x = AXIS + scroll + i * cw, over = y < 62, under = y > H;
        el.style.cssText = `--c:${el.style.getPropertyValue("--c")};left:${x.toFixed(1)}px;width:${cw.toFixed(1)}px;--y:${clamp(y, -20, H + 20).toFixed(1)}px;--h:${H}px`;
        el.classList.toggle("over", over); el.classList.toggle("under", under);
        el.style.visibility = x < AXIS - cw * 0.5 || x > W - 30 ? "hidden" : "";
        const v = label(shown[i].km), t = y < 0 ? "↑ " + v : under ? "↓ " + v : v, box = el.querySelector(".alt-value");
        if (box.textContent !== t) box.textContent = t;
      });
      root.querySelectorAll("[data-span]").forEach(b => b.classList.toggle("active", view.lo === 0 && Math.abs(view.span - b.dataset.span) < 0.5));
    }

    function zoom(f, y) {
      const { H } = size(), part = 1 - (y === undefined ? H : clamp(y, 0, H)) / H, at = view.lo + part * view.span;
      view.span = clamp(view.span * f, MIN, MAX);
      view.lo = at - part * view.span;
      draw();
    }
    // Buttons glide to the new view. Dragging and scrolling follow the hand exactly.
    let gliding = 0;
    function glide(change) {
      chart.classList.add("glide");
      clearTimeout(gliding);
      gliding = setTimeout(() => chart.classList.remove("glide"), 450);
      change();
    }

    function pick(i) {
      picked = i;
      [...cols.children].forEach((el, j) => { el.classList.toggle("picked", j === i); el.setAttribute("aria-expanded", j === i); });
      info.hidden = i === null;
      if (i === null) return;
      const r = shown[i];
      info.innerHTML = `<button class="tool" data-close aria-label="Close">✕</button><p class="eyebrow">${GROUPS.find(g => g.id === r.group).name}</p><h2>${r.name}</h2><p class="alt-big">${r.km.toFixed(digits(r.km))} km <span class="muted">(${(Math.round(r.km * FT / 100) * 100).toLocaleString("en-US")} ft)</span></p><p class="small muted">${r.who} · ${r.when}</p><p>${r.note}</p><a href="${r.src}" target="_blank" rel="noopener">Source ↗</a>`;
    }

    // ---------- Events ----------
    const points = new Map();
    let moved = 0;
    const local = e => { const b = chart.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const gap = () => { const [a, b] = [...points.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, y: (a.y + b.y) / 2 }; };
    const up = e => points.delete(e.pointerId);
    chart.addEventListener("pointerdown", e => {
      if (e.button || e.target.closest(".tool, .alt-info")) return;
      if (!points.size) moved = 0;
      points.set(e.pointerId, local(e));
    });
    chart.addEventListener("pointermove", e => {
      const was = points.get(e.pointerId);
      if (!was) return;
      if (e.pointerType === "mouse" && !e.buttons) return up(e);
      const before = points.size === 2 && gap(), now = local(e);
      points.set(e.pointerId, now);
      moved += Math.hypot(now.x - was.x, now.y - was.y);
      if (before) { const after = gap(); zoom(before.d / after.d, after.y); }
      else if (points.size === 1) { view.lo += (now.y - was.y) / size().H * view.span; scroll += now.x - was.x; draw(); }
      if (moved > 5 && !chart.hasPointerCapture(e.pointerId)) chart.setPointerCapture(e.pointerId);
    });
    chart.addEventListener("pointerup", up);
    chart.addEventListener("pointercancel", up);
    chart.addEventListener("wheel", e => {
      if (e.target.closest(".alt-info")) return;
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { scroll -= e.deltaX; return draw(); }
      zoom(Math.exp((e.deltaMode ? e.deltaY * 30 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0015)), local(e).y);
    }, { passive: false });
    chart.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const go = { ArrowUp: () => { view.lo += view.span * 0.1; draw(); }, ArrowDown: () => { view.lo -= view.span * 0.1; draw(); }, "+": () => zoom(0.7), "=": () => zoom(0.7), "-": () => zoom(1.43), Escape: () => { const el = cols.children[picked]; pick(null); if (el) el.focus(); } }[e.key];
      if (go) { e.preventDefault(); glide(go); }
    });
    // Tabbing to a rocket off to the side scrolls it into view.
    cols.addEventListener("focusin", e => {
      const el = e.target.closest(".alt-col");
      if (!el || !el.matches(":focus-visible")) return;
      const x = parseFloat(el.style.left), w = parseFloat(el.style.width), right = chart.clientWidth - 64;
      if (x < AXIS) scroll += AXIS - x; else if (x + w > right) scroll -= x + w - right;
      draw();
    });
    root.querySelector(".alt-page").addEventListener("click", e => {
      const b = e.target.closest("button");
      if (moved > 5 && e.detail && chart.contains(e.target)) { moved = 0; return; }
      if (!b) { if (chart.contains(e.target) && !info.contains(e.target)) pick(null); return; }
      const d = b.dataset;
      if (d.i) pick(picked === +d.i ? null : +d.i);
      else if ("close" in d) pick(null);
      else if (d.zoom) glide(() => zoom(+d.zoom));
      else if (d.span) glide(() => { view.lo = 0; view.span = +d.span; draw(); });
      else if (d.unit) { units = d.unit; build(); }
      else if (d.group) { if (!hidden.delete(d.group)) hidden.add(d.group); build(); }
      else if ("table" in d) {
        const on = $(".alt-table").hidden;
        $(".alt-table").hidden = !on; chart.hidden = on;
        b.textContent = on ? "Show chart" : "Show table"; b.setAttribute("aria-pressed", on);
        if (!on) draw();
      }
    });
    new ResizeObserver(draw).observe(chart);
    build();
  }

  window.RC_ALTITUDES = { mount, ROCKETS };
})();
