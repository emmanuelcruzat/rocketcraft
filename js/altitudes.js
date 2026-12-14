// The "How high do rockets go?" chart: peak altitudes side by side on one true-to-scale
// axis that zooms from a few kilometers up to orbit.
// Altitudes are in kilometers. "nation" picks the flag, and "org" is the short school, company, or builder name on the chart. Every entry links to where its number came from.

(function () {
  "use strict";

  const FT = 3280.84; // feet per kilometer
  const GROUPS = [
    { id: "cert", name: "Certification Flights", color: "#ffe066" },
    { id: "irec", name: "IREC", color: "#ff8a4c" },
    { id: "amateur", name: "Notable Amateur Rockets", color: "#6db3ff" },
    { id: "sounding", name: "Sounding Rockets", color: "#2fd6b5" },
    { id: "orbital", name: "Commercial Rockets", color: "#ffffff" }
  ];
  // Drawn here because Windows doesn't show flag emoji. [country, width, height, shapes]
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const star = (x, y, r, c) => `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - 0.5), d = i % 2 ? r * 0.382 : r; return (x + d * Math.cos(a)).toFixed(2) + " " + (y + d * Math.sin(a)).toFixed(2); }).join("L")}Z"/>`;
  const FLAGS = {
    us: ["United States", 190, 100, rect(0, 0, 190, 100, "#fff") + [0, 1, 2, 3, 4, 5, 6].map(i => rect(0, i * 200 / 13, 190, 100 / 13, "#b31942")).join("") + rect(0, 0, 76, 700 / 13, "#0a3161") + Array.from({ length: 50 }, (_, i) => { const r = Math.floor(i / 11), k = i % 11, odd = k > 5; return star(6.33 * (odd ? 2 * (k - 6) + 2 : 2 * k + 1), 5.385 * (2 * r + (odd ? 2 : 1)), 3.1, "#fff"); }).join("")],
    ca: ["Canada", 9600, 4800, rect(0, 0, 9600, 4800, "#d52b1e") + rect(2400, 0, 4800, 4800, "#fff") + '<path fill="#d52b1e" d="m4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98z"/>'],
    nl: ["Netherlands", 9, 6, rect(0, 0, 9, 2, "#ad1d25") + rect(0, 2, 9, 2, "#fff") + rect(0, 4, 9, 2, "#1e4785")],
    de: ["Germany", 5, 3, rect(0, 0, 5, 1, "#000") + rect(0, 1, 5, 1, "#d00") + rect(0, 2, 5, 1, "#ffce00")],
    nz: ["New Zealand", 120, 60, rect(0, 0, 120, 60, "#012169") + '<svg width="60" height="30" viewBox="0 0 60 30"><path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0L60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/><path d="M30 0V30M0 15H60" stroke="#fff" stroke-width="10"/><path d="M30 0V30M0 15H60" stroke="#c8102e" stroke-width="6"/></svg>' + [[90, 12, 5], [101, 23, 4.4], [90, 48, 6], [78, 26, 5]].map(([x, y, r]) => star(x, y, r + 1.8, "#fff") + star(x, y, r, "#c8102e")).join("")]
  };
  const flag = n => { if (!n) return ""; const [name, w, h, art] = FLAGS[n]; return `<svg class="nation" viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}" role="img" aria-label="${name}"><title>${name}</title>${art}</svg>`; };
  const IREC = "https://www.soundingrocket.org/uploads/9/0/6/4/9064598/irec_rules_and_requirements_document_v_1.6_.pdf";
  const WIKI = "https://en.wikipedia.org/wiki/Amateur_rocketry";
  const ROCKETS = [
    { name: "Typical L1", org: "NAR / Tripoli", group: "cert", approx: true, km: 2000 / FT, who: "High-power certification", when: "Typical flight", note: "Flown on an H or I motor. There's no official height for a Level 1 flight, so this is a rough example. It depends on the rocket, the motor, and the field's altitude limit.", src: "https://nar.org/HighPowerRocketry", srcName: "About certification" },
    { name: "Typical L2", org: "NAR / Tripoli", group: "cert", approx: true, km: 4000 / FT, who: "High-power certification", when: "Typical flight", note: "Flown on a J, K, or L motor. There's no official height for a Level 2 flight, so this is a rough example. It depends on the rocket, the motor, and the field's altitude limit.", src: "https://nar.org/HighPowerRocketry", srcName: "About certification" },
    { name: "Typical L3", org: "NAR / Tripoli", group: "cert", approx: true, km: 8000 / FT, who: "High-power certification", when: "Typical flight", note: "Flown on an M, N, or O motor. There's no official height for a Level 3 flight, so this is a rough example. It depends on the rocket, the motor, and the field's altitude limit.", src: "https://nar.org/HighPowerRocketry", srcName: "About certification" },
    { name: "IREC 10K", org: "ESRA", group: "irec", km: 10000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "10,000 ft above the ground, with a commercial (COTS) or student-built (SRAD) motor.", src: IREC },
    { name: "IREC 30K", org: "ESRA", group: "irec", km: 30000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "30,000 ft above the ground. There are COTS, SRAD, and two-stage categories.", src: IREC },
    { name: "IREC 45K", org: "ESRA", group: "irec", km: 45000 / FT, who: "International Rocket Engineering Competition", when: "Target altitude", note: "45,000 ft above the ground, with two stages.", src: IREC },
    { name: "Polaris", nation: "ca", org: "Waterloo", group: "amateur", km: 19.4, who: "Waterloo Rocketry", when: "August 2026", note: "Liquid ethanol and nitrous oxide. Listed as the highest flight by an amateur liquid rocket. Measured above the ground.", src: "https://uwaterloo.ca/news/engineering/waterloos-student-rocketry-team-breaks-world-record" },
    { name: "Stratos II+", nation: "nl", org: "TU Delft", group: "amateur", km: 21.457, who: "Delft Aerospace Rocket Engineering", when: "October 2015", note: "Student rocket launched from El Arenosillo, Spain.", src: WIKI },
    { name: "Qu8k", nation: "us", org: "Derek Deville", group: "amateur", km: 121000 / FT, who: "Derek Deville", when: "September 2011", note: "Reported 121,000 ft, worked out from accelerometer data because GPS lost its fix.", src: "https://www.theregister.com/2011/10/10/qu8k_launch/" },
    { name: "N2ORTH", nation: "de", org: "Stuttgart", group: "amateur", km: 64, who: "HyEnD, University of Stuttgart", when: "April 2023", note: "A student hybrid rocket that flew to more than 64 km.", src: "https://www.uni-stuttgart.de/en/university/news/all/Students-of-the-University-of-Stuttgart-break-altitude-record-for-student-hybrid-rockets/" },
    { name: "MESOS", nation: "us", org: "Kip Daugirdas", group: "amateur", km: 293488 / FT, who: "Kip Daugirdas", when: "2022", note: "A homebuilt two-stage rocket. The 293,488 ft figure was reported by its builder.", src: "https://hackaday.com/2022/12/02/the-amateur-rocketry-hack-chat-reaches-for-the-stars" },
    { name: "Traveler IV", nation: "us", org: "USC", group: "amateur", km: 339800 / FT, who: "USC Rocket Propulsion Lab", when: "April 2019", note: "339,800 ft, give or take 16,500 ft. GPS dropped out near the top, so the peak is an estimate.", src: WIKI },
    { name: "GoFast", nation: "us", org: "CSXT", group: "amateur", km: 385800 / FT, who: "Civilian Space eXploration Team", when: "July 2014", note: "The same team's 2004 GoFast was the first amateur rocket in space, at about 116 km.", src: "https://en.wikipedia.org/wiki/Civilian_Space_eXploration_Team" },
    { name: "Meraki II", nation: "nz", org: "Ethan Kosoof", group: "amateur", km: 121.6, who: "Ethan Kosoof, New Zealand", when: "April 2025", note: "Two-stage solid, and the first amateur spaceshot from outside the USA.", src: WIKI },
    { name: "Aftershock II", nation: "us", org: "USC", group: "amateur", km: 470000 / FT, who: "USC Rocket Propulsion Lab", when: "October 2024", note: "About 470,000 ft, roughly 80,000 ft above the previous amateur record.", src: "https://viterbischool.usc.edu/news/2024/11/usc-student-rocket-group-shatters-international-amateur-space-record/" },
    { name: "West Point", nation: "us", org: "US Military Academy", group: "amateur", km: 149.556, who: "West Point Hypersonic Rocket Team", when: "January 2025", note: "Two-stage student rocket. The U.S. Army reported 149.556 km, but Wikipedia's list of amateur spaceshots doesn't include it.", src: "https://www.army.mil/article/284884" },
    { name: "Terrier-Improved Malemute", nation: "us", org: "NASA", group: "sounding", km: 185, who: "NASA Sounding Rockets Program", when: "March 2016, Wallops Island", note: "NASA's MUSIC flight reached about 115 miles. RockSat-X, which carries student experiments on the same rocket, usually peaks a little lower, at about 150 to 160 km. Lighter payloads can go higher.", src: "https://www.nasa.gov/image-article/music-successfully-launched-from-nasa-wallops/" },
    { name: "Falcon 9 (First Stage)", nation: "us", org: "SpaceX", group: "orbital", km: 120, who: "SpaceX", when: "September 2024", note: "The first stage coasts up to about 120 km before it falls back to land. It peaks at a similar height to an amateur spaceshot, but it's moving far faster.", src: "https://wccftech.com/spacex-pushes-falcon-9-rocket-to-the-edge-in-rare-risky-landing/" },
    { name: "Falcon 9 (Second Stage)", nation: "us", org: "SpaceX", group: "orbital", km: 550, who: "SpaceX", when: "Typical Starlink orbit", note: "Starlink satellites orbit at about 550 km. This isn't Falcon 9's limit: it also launches to much higher orbits.", src: "https://en.wikipedia.org/wiki/Starlink" }
  ].sort((a, b) => a.km - b.km);
  const EVEREST = 8.849, AIRLINER = 10.5, BALLOON = 35, STATION = 420;
  const LINES = [[EVEREST, "Mount Everest"], [AIRLINER, "Airliner cruising altitude, about"], [BALLOON, "Weather balloons, about"], [100, "Edge of space (Kármán line)"], [STATION, "Space Station, about"]];
  const SKY = [[0, "#2b5c93"], [12, "#1d4376"], [35, "#142c55"], [100, "#0b152c"], [250, "#060b19"]]; // [km, color]
  const MIN = 1, MAX = 800, COL = 64, AXIS = 74, PAD = 30;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let span = 17, // kilometers from the ground to the top of the chart
     units = "km", hidden = new Set(); // kept while the user browses other pages

  const digits = v => v < 100 ? 1 : 0;
  const label = km => units === "km" ? `${km.toLocaleString("en-US", { maximumFractionDigits: digits(km) })} km` : `${(Math.round(km * FT / 100) * 100).toLocaleString("en-US")} ft`;

  const about = r => (r.approx ? "~" : "") + label(r.km);

  // ---------- Scenery: stars, Mount Everest, an airliner, a weather balloon, and the Space Station ----------
  // Everything sits at its real altitude. The airliner, the balloon, and the station keep a readable size instead of a true one.
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const STARS = Array.from({ length: 170 }, () => ({ x: rand(), y: rand(), r: 0.4 + rand() ** 3 * 1.2, o: 0.4 + rand() * 0.6 }));
  // Flat, rounded, two-tone drawings
  const MOUNTAIN = '<path fill="#5468a8" d="M5 100L37 55Q45 41 53 55L85 100zM120 100L152 65Q160 51 168 65L195 100z"/><path fill="#7d92d6" d="M33 100L91 7.2Q100-7.2 109 7.2L167 100z"/><path fill="#6479c0" d="M100 0Q104.5 0 109 7.2L167 100H118Q126 72 112 52 102 34 100 0z"/><path fill="#fff" d="M91 7.2Q100-7.2 109 7.2L128.2 38Q121 48 114 39 107 54 99 41 91 52 85 39 78 47 71.8 38z"/><path fill="#cfe4fa" d="M100 0Q104.5 0 109 7.2L128.2 38Q121 48 114 39 104 24 100 0z"/><path fill="none" stroke="#9aadea" stroke-width="5" stroke-linecap="round" d="M70 62L62 75M88 66L80 79"/>';
  const PLANE = '<path fill="#a560e8" d="M8 4H17Q20 4 22 7L33 22H14z"/><path fill="#fff" d="M9 19Q9 16 13 16H78Q97 17 97 27 97 36 80 36H31Q11 36 9 19z"/><path fill="#cfe4fa" d="M13 28H97Q96 36 80 36H31Q18 36 13 28z"/><path fill="#1899d6" d="M81 18Q91 19 94 24H83Q81 24 81 22z"/><g fill="#1899d6"><circle cx="35" cy="23" r="2.6"/><circle cx="45" cy="23" r="2.6"/><circle cx="55" cy="23" r="2.6"/><circle cx="65" cy="23" r="2.6"/></g><path fill="#a560e8" stroke="#a560e8" stroke-width="3" stroke-linejoin="round" d="M44 30H61L46 46H38z"/>';
  const STATION_ART = '<rect x="4" y="29.5" width="112" height="5" rx="2.5" fill="#b9c7de"/><g fill="#f0b541"><rect x="2" y="2" width="11" height="26" rx="2"/><rect x="2" y="36" width="11" height="26" rx="2"/><rect x="16" y="2" width="11" height="26" rx="2"/><rect x="16" y="36" width="11" height="26" rx="2"/><rect x="93" y="2" width="11" height="26" rx="2"/><rect x="93" y="36" width="11" height="26" rx="2"/><rect x="107" y="2" width="11" height="26" rx="2"/><rect x="107" y="36" width="11" height="26" rx="2"/></g><g stroke="#c98a1f" stroke-width="2" stroke-linecap="round"><path d="M4.5 15H10.5M4.5 49H10.5"/><path d="M18.5 15H24.5M18.5 49H24.5"/><path d="M95.5 15H101.5M95.5 49H101.5"/><path d="M109.5 15H115.5M109.5 49H115.5"/></g><rect x="36" y="37" width="9" height="16" rx="2" fill="#dfe8f5"/><rect x="75" y="37" width="9" height="16" rx="2" fill="#dfe8f5"/><rect x="53" y="10" width="14" height="46" rx="6" fill="#fff"/><path d="M61 10A6 6 0 0 1 67 16V50A6 6 0 0 1 61 56z" fill="#cfe4fa"/><rect x="41" y="24" width="38" height="14" rx="6" fill="#fff"/><path d="M41 32H79A6 6 0 0 1 73 38H47A6 6 0 0 1 41 32z" fill="#cfe4fa"/><circle cx="60" cy="30" r="3" fill="#1899d6"/>';
  const BALLOON_ART = '<path stroke="#fff" stroke-width="3" d="M20 46V72"/><path fill="#ff7ac6" d="M20 0C33 0 40 9 40 19 40 31 28 38 23 45H17C12 38 0 31 0 19 0 9 7 0 20 0z"/><path fill="#e0559f" d="M26 1C35 3 40 10 40 19 40 31 28 38 23 45H17C28 37 34 18 26 1z"/><ellipse cx="11" cy="14" rx="4" ry="6" fill="#ffd0ec"/><rect x="11" y="68" width="18" height="15" rx="4" fill="#fff"/>';
  function scenery(W, H, Y, low) {
    const at = (x, y, w, h, box, art, o, cls) => `<svg class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${box}" preserveAspectRatio="none" overflow="visible" opacity="${o.toFixed(2)}">${art}</svg>`;
    let out = "";
    // Stars stay put, like the real ones, and come out where the sky behind them is dark enough.
    for (const p of STARS) {
      const y = p.y * H, o = p.o * clamp(((H - y) / H * span - 45) / 75, 0, 1);
      const r = p.r * 3.2;
      if (o > 0.03 && p.r > 0.95) out += `<path class="star big" transform="translate(${(p.x * W).toFixed(1)} ${y.toFixed(1)}) scale(${r.toFixed(2)})" d="M0-1Q.15-.15 1 0 .15.15 0 1-.15.15-1 0-.15-.15 0-1z" opacity="${o.toFixed(2)}"/>`;
      else if (o > 0.03) out += `<circle class="star" cx="${(p.x * W).toFixed(1)}" cy="${y.toFixed(1)}" r="${p.r.toFixed(2)}" opacity="${o.toFixed(2)}"/>`;
    }
    // The mountain appears the same way the rockets do, once its peak is close to being in view.
    const seen = clamp((1.3 - EVEREST / span) / 0.3, 0, 1), h = H - Y(EVEREST), w = h * 2;
    if (seen) out += at(W - (W < 720 ? 72 : 126) - w / 2, H - h, w, h, "0 0 200 100", MOUNTAIN, seen, "mountain");
    const y = Y(AIRLINER), p = clamp(1100 / span, 22, 70);
    if (y > 10) {
      const x = planeLeft(H, Y) ? Math.min(AXIS + 420, W - 76) : W - 330, t = p * 0.07;
      out += [[0.62, 0.5], [1, 0.28], [1.24, 0.14]].map(([back, len]) => `<rect x="${(x - p * back).toFixed(1)}" y="${(y - t / 2).toFixed(1)}" width="${(p * len).toFixed(1)}" height="${t.toFixed(1)}" rx="${(t / 2).toFixed(1)}" fill="#fff" opacity=".7"/>`).join("") + at(x, y - p * 0.26, p, p * 0.5, "0 0 100 50", PLANE, 1, "plane");
    }
    if (Y(STATION) > 16) out += at(Math.min(AXIS + 265, W - 130), Y(STATION) - 18, 67, 36, "0 0 120 64", STATION_ART, 1, "station");
    // The balloon floats next to its name, which is on the left or right (see draw).
    const by = Y(BALLOON), b = clamp(3400 / span, 10, 24);
    if (by > 16) out += at(by < low ? AXIS + 205 : W < 720 ? W - 210 : W - 268, by - b * 0.5, b, b * 2.1, "0 0 40 84", BALLOON_ART, 1, "balloon");
    return out;
  }
  // The airliner flies on the left when there's clear sky there, otherwise on the right.
  const planeLeft = (H, Y) => H - Y(AIRLINER) > 260;

  // on.sawStation() is called when the user zooms out far enough to see the Space Station.
  function mount(root, on) {
    root.innerHTML = `
<div class="alt-page">
  <h1 class="alt-title">How high do rockets go?</h1>
  <div class="alt-chart" tabindex="0" role="group" aria-label="Altitude chart. Plus and minus zoom. Use Show table for the same data as a list.">
    <svg class="alt-scene" aria-hidden="true"></svg>
    <div class="alt-lines"></div>
    <div class="alt-cols"></div>
    <div class="alt-names"></div>
    <div class="alt-more" aria-live="polite"></div>
    <div class="alt-ground"></div>
    <div class="flow-zoom"><button class="tool" data-zoom="0.7" aria-label="Zoom in">+</button><button class="tool" data-zoom="1.43" aria-label="Zoom out">−</button></div>
    <div class="alt-info card" hidden></div>
  </div>
  <div class="alt-table" hidden></div>
  <div class="alt-bar">
    <div class="alt-legend">${GROUPS.map(g => `<button data-group="${g.id}"><span class="alt-mark ${g.id}" style="--c:${g.color}"></span>${g.name}</button>`).join("")}</div>
    <div class="alt-tools">
      <div class="seg" role="group" aria-label="Units"><button data-unit="km">km</button><button data-unit="ft">ft</button></div>
      <button class="btn btn-ghost btn-sm" data-table aria-pressed="false">Show table</button>
    </div>
  </div>
</div>`;
    const $ = s => root.querySelector(s), chart = $(".alt-chart"), cols = $(".alt-cols"), info = $(".alt-info");
    let scroll = 0, picked = null, shown = [];

    function build() {
      shown = ROCKETS.filter(r => !hidden.has(r.group));
      cols.innerHTML = shown.map((r, i) => `<button class="alt-col" data-i="${i}" style="--c:${GROUPS.find(g => g.id === r.group).color}" aria-label="${r.name}, ${r.org}${r.nation ? ", " + FLAGS[r.nation][0] : ""}, ${about(r)}"><span class="alt-stem"></span><span class="alt-mark ${r.group}"></span><span class="alt-label"><strong>${r.name}</strong><span class="alt-org">${r.org}</span><span>${flag(r.nation)}<span class="alt-value">${about(r)}</span></span></span></button>`).join("");
      $(".alt-table").innerHTML = `<div class="container"><table class="table"><thead><tr><th>Rocket</th><th>Who</th><th>When</th><th>Altitude (km)</th><th>Altitude (ft)</th><th>Source</th></tr></thead><tbody>${shown.map(r => `<tr><td>${r.name}</td><td>${flag(r.nation)}${r.who}</td><td>${r.when}</td><td>${r.approx ? "~" : ""}${r.km.toFixed(1)}</td><td>${r.approx ? "~" : ""}${(Math.round(r.km * FT / 100) * 100).toLocaleString("en-US")}</td><td><a href="${r.src}" target="_blank" rel="noopener">Source</a></td></tr>`).join("")}</tbody></table></div>`;
      root.querySelectorAll("[data-group]").forEach(b => { const on = !hidden.has(b.dataset.group); b.classList.toggle("off", !on); b.setAttribute("aria-pressed", on); });
      root.querySelectorAll("[data-unit]").forEach(b => { b.classList.toggle("active", b.dataset.unit === units); b.setAttribute("aria-pressed", b.dataset.unit === units); });
      pick(null);
      draw();
    }

    const size = () => ({ W: chart.clientWidth, H: chart.clientHeight - PAD });
    const Y = km => { const { H } = size(); return H - km / span * H; }; // the ground is always at the bottom

    function draw() {
      const { W, H } = size();
      if (!W || !shown) return;
      span = clamp(span, MIN, MAX);
      chart.style.background = `linear-gradient(to top, ${SKY.map(([km, c]) => `${c} ${(PAD + km / span * H).toFixed(1)}px`).join(", ")})`;
      // Lines are named on the left if that's clear of the low rockets there, otherwise on the right.
      const low = shown.length ? Y(shown[Math.min(3, shown.length - 1)].km) - 90 : H;
      $(".alt-scene").innerHTML = scenery(W, H, Y, low);
      // A rocket fades in as the top of the chart nears its altitude: not shown at all when
      // it's 30% higher than the top, fully shown once it's in view. The rest share the width.
      const part = shown.map(r => clamp((1.3 - r.km / span) / 0.3, 0, 1)), total = part.reduce((a, b) => a + b, 0);
      const room = W - AXIS - 64, cw = clamp(room / (total || 1), COL, 260);
      scroll = clamp(scroll, Math.min(0, room - cw * total), 0);
      cols.classList.toggle("tight", cw < 78);
      let x = AXIS + scroll + Math.max(0, room - cw * total) / 2;
      const higher = part.filter(p => p === 0).length;
      $(".alt-more").textContent = higher ? `↑ Zoom out for ${higher} higher ${higher === 1 ? "rocket" : "rockets"}` : "";
      if (picked !== null && !part[picked]) pick(null);

      // Axis
      const k = units === "km" ? 1 : FT, raw = span * k / Math.max(3, H / 80), p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(x => x * p).find(x => x >= raw);
      let out = "";
      for (let v = step; v <= span * k; v += step) {
        const y = Y(v / k);
        if (y > 12) out += `<div class="alt-tick" style="top:${y.toFixed(1)}px"><span>${v.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${units}</span></div>`;
      }
      let last = Infinity, names = "";
      LINES.forEach(([km, name]) => {
        const y = Y(km);
        if (y < 16 || y > H - 2 || last - y < 18) return;
        last = y;
        out += `<div class="alt-line" style="top:${y.toFixed(1)}px"></div>`;
        names += `<span class="${y < low && km !== EVEREST ? "left" : "right"}" style="top:${(y - 19).toFixed(1)}px">${name} ${label(km)}</span>`;
      });
      $(".alt-lines").innerHTML = out;
      $(".alt-names").innerHTML = names;

      // Rockets. One that's out of view keeps its label at the edge, with an arrow.
      [...cols.children].forEach((el, i) => {
        const y = Y(shown[i].km), w = cw * part[i], over = y < 78;
        el.style.cssText = `--c:${el.style.getPropertyValue("--c")};left:${x.toFixed(1)}px;width:${w.toFixed(1)}px;opacity:${part[i].toFixed(2)};--y:${y.toFixed(1)}px;--h:${H}px`;
        el.classList.toggle("over", over);
        el.style.visibility = !part[i] || x < AXIS - cw * 0.5 || x > W - 30 ? "hidden" : "";
        x += w;
        const v = about(shown[i]), t = y < 0 ? "↑ " + v : v, box = el.querySelector(".alt-value");
        if (box.textContent !== t) box.textContent = t;
      });
      place();
    }

    // Put the details above the selected rocket's name, or beside it if there's no room above.
    function place() {
      if (picked === null) return;
      const { W, H } = size(), el = cols.children[picked], w = info.offsetWidth, h = info.offsetHeight, tag = el.querySelector(".alt-label");
      const x = parseFloat(el.style.left) + parseFloat(el.style.width) / 2, y = Math.max(0, Y(shown[picked].km)), side = tag.offsetWidth / 2 + 8;
      const above = y - tag.offsetHeight - 19 - h, right = W - 60 - w;
      let left = x - w / 2, top = above;
      if (above < 8 || el.classList.contains("over")) {
        top = y - 20;
        if (x + side <= right) left = x + side;
        else if (x - side - w >= 8) left = x - side - w;
        else top = y + (el.classList.contains("over") ? tag.offsetHeight + 24 : 14); // narrow screens: below
      }
      info.style.left = clamp(left, 8, Math.max(8, right)).toFixed(1) + "px";
      info.style.top = clamp(top, 8, Math.max(8, H - h - 8)).toFixed(1) + "px";
      info.style.visibility = el.style.visibility;
    }

    function zoom(f) { span *= f; draw(); if (Y(STATION) > 16) on.sawStation(); }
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
      info.innerHTML = `<button class="tool" data-close aria-label="Close">✕</button><p class="eyebrow">${GROUPS.find(g => g.id === r.group).name}</p><h2>${r.name}</h2><p class="alt-big">${r.approx ? "~" : ""}${r.km.toFixed(digits(r.km))} km <span class="muted">(${(Math.round(r.km * FT / 100) * 100).toLocaleString("en-US")} ft)</span></p><p class="small muted">${flag(r.nation)}${r.who} · ${r.when}</p><p>${r.note}</p><a href="${r.src}" target="_blank" rel="noopener">${r.srcName || "Source"} ↗</a>`;
      place();
    }

    // ---------- Events ----------
    const points = new Map();
    let moved = 0;
    const local = e => { const b = chart.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    const gap = () => { const [a, b] = [...points.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, }; };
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
      if (before) { const after = gap(); zoom(before.d / after.d); }
      else if (points.size === 1) {
        // Up and down stretches the sky so the altitude under the pointer follows it.
        const { H } = size(), up = y => Math.max(20, H - y);
        scroll += now.x - was.x; zoom(up(was.y) / up(now.y));
      }
      if (moved > 5 && !chart.hasPointerCapture(e.pointerId)) chart.setPointerCapture(e.pointerId);
    });
    chart.addEventListener("pointerup", up);
    chart.addEventListener("pointercancel", up);
    chart.addEventListener("wheel", e => {
      if (e.target.closest(".alt-info")) return;
      e.preventDefault();
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { scroll -= e.deltaX; return draw(); }
      zoom(Math.exp((e.deltaMode ? e.deltaY * 30 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0015)));
    }, { passive: false });
    chart.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const go = { "+": () => zoom(0.7), "=": () => zoom(0.7), "-": () => zoom(1.43), Escape: () => { const el = cols.children[picked]; pick(null); if (el) el.focus(); } }[e.key];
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
