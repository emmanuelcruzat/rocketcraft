// RocketCraft flight simulator: the physics, with no UI code.
//
// A simplified version of what OpenRocket does:
//   - mass and center of gravity are added up from the parts
//   - center of pressure uses the Barrowman equations
//   - drag is built up from skin friction, nose, shoulder, fin, and base drag
//   - the flight is stepped through time in two dimensions (height and downrange)
// The main shortcut: rotation isn't simulated. A stable rocket is assumed to
// point straight into the oncoming air as soon as it leaves the rod.
//
// A design is a stack of parts from nose to tail:
//   { v: 2, name, parts: [nose, tube, ...], motor: { id, delay }, launch: {...} }
// Tubes hold items: fins, chutes, streamers, and masses. A transition takes its
// diameters from its neighbors, or uses its own "aft" when it's the last part.
// A two-stage design also has booster: { id, wait }. The tube marked "booster: true" and
// everything behind it is the booster, flown on that motor. It drops off at burnout, and
// the upper stage's motor (design.motor) lights "wait" seconds later.
// Designs use mm and grams, as the editor does. Everything in here is SI.

(function () {
  "use strict";

  const G = 9.80665;
  const CHUTE_CD = 0.8;
  const FABRIC = 0.067;          // kg/m2, ripstop nylon
  const ROUGHNESS = 60e-6;       // m, ordinary spray paint
  const LUG_CD = 0.02;
  // Black-powder motors also sold with no delay, which can light the next stage directly.
  const DIRECT = ["estes-b6", "estes-c6", "estes-c11", "estes-d12", "estes-e16", "estes-f15"];

  const MATERIALS = {
    nose: {
      plastic: { name: "Plastic (hollow)", density: 1050, wall: 0.002 },
      balsa: { name: "Balsa (solid)", density: 170 },
      fiberglass: { name: "Fiberglass (hollow)", density: 1850, wall: 0.002 }
    },
    body: {
      cardboard: { name: "Cardboard", density: 680 },
      phenolic: { name: "Phenolic", density: 950 },
      fiberglass: { name: "Fiberglass", density: 1850 }
    },
    fins: {
      balsa: { name: "Balsa", density: 170 },
      basswood: { name: "Basswood", density: 500 },
      plywood: { name: "Birch plywood", density: 630 },
      fiberglass: { name: "Fiberglass", density: 1850 }
    }
  };

  const mm = v => v / 1000, g = v => v / 1000, circle = r => Math.PI * r * r;
  const motorById = id => window.RC_MOTORS.find(m => m.id === id) || window.RC_MOTORS[0];

  // ---------- Shapes ----------

  // Radius at distance x from the tip.
  function noseRadius(shape, x, L, R) {
    if (shape === "conical") return R * x / L;
    if (shape === "parabolic") return R * (2 * (x / L) - (x / L) ** 2);
    const rho = (R * R + L * L) / (2 * R); // tangent ogive
    return Math.sqrt(Math.max(0, rho * rho - (L - x) ** 2)) + R - rho;
  }
  const NOSE_CP = { conical: 2 / 3, ogive: 0.466, parabolic: 0.5 };

  // Where each part sits and how wide it is at each end, in mm.
  function layout(d) {
    let x = 0;
    return d.parts.map((p, i) => {
      const prev = d.parts[i - 1], next = d.parts[i + 1];
      const fore = p.type === "nose" ? 0 : p.type === "tube" ? p.diameter : prev.diameter;
      const aft = p.type === "tube" ? p.diameter : next ? next.diameter : p.aft;
      const at = { x, length: p.length, fore: fore / 2, aft: aft / 2 };
      x += p.length;
      return at;
    });
  }

  // Mass, center, and outside area of a hollow or solid shape, in thin slices.
  function revolve(radius, L, mat) {
    const N = 200, dx = L / N;
    let mass = 0, moment = 0, wet = 0;
    for (let i = 0; i < N; i++) {
      const r0 = radius(i * dx), r1 = radius((i + 1) * dx), r = (r0 + r1) / 2;
      const m = mat.density * (circle(r) - circle(mat.wall ? Math.max(0, r - mat.wall) : 0)) * dx;
      mass += m; moment += m * (i + 0.5) * dx;
      wet += 2 * Math.PI * r * Math.hypot(dx, r1 - r0);
    }
    return { mass, x: mass ? moment / mass : L / 2, wet };
  }

  // ---------- Mass, balance, and stability ----------

  // "cargo" is something extra on board: the upper stage's motor, while the booster flies.
  function analyze(d, cargo) {
    const motor = motorById(d.motor.id);
    const at = layout(d), last = at[at.length - 1];
    const length = mm(last.x + last.length);
    const dia = mm(Math.max(...d.parts.filter(p => p.type === "tube").map(p => p.diameter)));
    const Aref = circle(dia / 2);
    const parts = [], finSets = [], recovery = [];
    let cn = 0, cnMoment = 0, wetBody = 0, pressure = 0, aftSteps = 0;
    const addMass = (name, mass, x) => parts.push({ name, mass, x });
    const addLift = (c, x) => { cn += c; cnMoment += c * x; };
    const interference = n => n === 5 ? 0.948 : n >= 6 ? 0.913 : 1;

    d.parts.forEach((p, i) => {
      const x = mm(at[i].x), L = mm(p.length), rf = mm(at[i].fore), ra = mm(at[i].aft);

      if (p.type === "nose") {
        const s = revolve(v => noseRadius(p.shape, v, L, ra), L, MATERIALS.nose[p.material]);
        addMass("Nose cone", s.mass, x + s.x);
        if (p.weight) addMass("Nose weight", g(p.weight), x + L * 0.7);
        addLift(2 * circle(ra) / Aref, x + NOSE_CP[p.shape] * L);
        wetBody += s.wet;
        if (p.shape === "conical") pressure += 0.8 * Math.sin(Math.atan(ra / L)) ** 2 * circle(ra) / Aref;
        return;
      }

      if (p.type === "transition") {
        const s = revolve(v => rf + (ra - rf) * v / L, L, MATERIALS.nose[p.material]);
        addMass("Transition", s.mass, x + s.x);
        wetBody += s.wet;
        if (rf !== ra) {
          const k = rf / ra;
          addLift(2 * (circle(ra) - circle(rf)) / Aref, x + L / 3 * (1 + (1 - k) / (1 - k * k)));
        }
        if (ra > rf) pressure += 0.8 * Math.sin(Math.atan((ra - rf) / L)) ** 2 * (circle(ra) - circle(rf)) / Aref;
        else if (ra < rf) {
          // A gentle boat tail has little pressure drag; a blunt one acts like a flat base.
          const gentle = L / (2 * (rf - ra));
          aftSteps += (circle(rf) - circle(ra)) * Math.min(1, Math.max(0, (3 - gentle) / 2));
        }
        return;
      }

      const R = rf, inner = R - mm(p.wall);
      addMass("Body tube", MATERIALS.body[p.material].density * (circle(R) - circle(inner)) * L, x + L / 2);
      wetBody += 2 * Math.PI * R * L;
      // Two tubes of different sizes joined directly make a sharp step.
      if (d.parts[i - 1].type === "tube") {
        const step = circle(R) - circle(mm(at[i - 1].aft));
        if (step) addLift(2 * step / Aref, x);
        if (step > 0) pressure += 0.8 * step / Aref; else aftSteps -= step;
      }

      p.items.forEach(it => {
        if (it.type === "fins") {
          const cr = mm(it.root), ct = mm(it.tip), s = mm(it.height), sw = mm(it.sweep), th = mm(it.thickness);
          const x0 = x + L - mm(it.position) - cr, area = (cr + ct) / 2 * s;
          const cg = (sw * (cr + 2 * ct) + cr * cr + cr * ct + ct * ct) / (3 * (cr + ct));
          addMass("Fins", it.count * area * th * MATERIALS.fins[it.material].density, x0 + cg);
          const midChord = Math.hypot(s, sw + ct / 2 - cr / 2);
          addLift((1 + R / (s + R)) * interference(it.count) * 4 * it.count * (s / dia) ** 2 / (1 + Math.sqrt(1 + (2 * midChord / (cr + ct)) ** 2)),
            x0 + sw / 3 * (cr + 2 * ct) / (cr + ct) + (cr + ct - cr * ct / (cr + ct)) / 6);
          finSets.push({ count: it.count, area, thickness: th, span: s, chord: (cr + ct) / 2, cos: s / Math.hypot(s, sw), edge: it.edge });
        } else {
          let mass = g(it.mass || 0), label = it.name;
          if (it.type === "chute") {
            const area = circle(mm(it.diameter) / 2);
            mass = area * FABRIC; label = "Parachute";
            recovery.push({ label, deploy: it.deploy, altitude: it.altitude, color: it.color, cda: CHUTE_CD * area });
          } else if (it.type === "streamer") {
            const len = mm(it.length), area = len * mm(it.width);
            mass = area * FABRIC; label = "Streamer";
            recovery.push({ label, deploy: it.deploy, altitude: it.altitude, color: it.color, cda: 0.034 * (FABRIC + 0.025) / 0.105 * (len + 1) / len * area });
          }
          addMass(label, mass, x + mm(it.position));
        }
      });
    });

    if (cargo) addMass(cargo.name, cargo.mass, cargo.x);

    // The motor sits flush with the tail, inside the last tube and any boat tail.
    let t = d.parts.length - 1, room = 0, inner = Infinity;
    if (d.parts[t].type === "transition") { room += d.parts[t].length; inner = d.parts[t].aft - 1; t--; }
    room += d.parts[t].length;
    inner = Math.min(inner, d.parts[t].diameter - 2 * d.parts[t].wall);
    const motorX = length - mm(motor.length) / 2;

    const dryMass = parts.reduce((a, p) => a + p.mass, 0);
    const dryMoment = parts.reduce((a, p) => a + p.mass * p.x, 0);
    const balance = m => (dryMoment + m * motorX) / (dryMass + m);
    const cg = balance(g(motor.mass)), cgBurnout = balance(g(motor.mass - motor.propellant)), cp = cnMoment / cn;

    return {
      motor, parts, at, dia, Aref, length, finSets, recovery, wetBody, pressure, aftSteps,
      baseArea: circle(mm(last.aft)), motorArea: circle(mm(motor.diameter) / 2),
      dryMass, launchMass: dryMass + g(motor.mass),
      cg, cgBurnout, cp, margin: (cp - cg) / dia, marginBurnout: (cp - cgBurnout) / dia,
      motorRoom: { width: inner, length: room },
      motorFits: motor.diameter <= inner && motor.length <= room
    };
  }

  // Index of the booster's first tube, or -1 for a single-stage rocket.
  const boosterAt = d => d.booster ? d.parts.findIndex(p => p.booster) : -1;

  // The whole rocket on the pad, plus the upper stage by itself if there is one.
  function stages(d) {
    const k = boosterAt(d);
    if (k < 0) return { a: analyze(d), upper: null };
    const parts = d.parts.slice(0, k), tail = parts[k - 1];
    if (tail.type === "transition") parts[k - 1] = Object.assign({}, tail, { aft: d.parts[k].diameter });
    const upper = analyze(Object.assign({}, d, { parts }));
    const cargo = { name: "Upper stage motor", mass: g(upper.motor.mass), x: upper.length - mm(upper.motor.length) / 2 };
    return { a: analyze(Object.assign({}, d, { motor: d.booster }), cargo), upper };
  }

  // ---------- Air and drag ----------

  // Standard atmosphere above a launch site at the given elevation and temperature.
  function atmosphere(site) {
    const T0 = site.temperature + 273.15;
    const P0 = 101325 * (1 - 0.0065 * site.elevation / 288.15) ** 5.2559;
    return h => {
      const T = Math.max(216.65, T0 - 0.0065 * h);
      return { rho: P0 * (T / T0) ** 5.2559 / (287.05 * T), a: Math.sqrt(1.4 * 287.05 * T), nu: 1.48e-5 };
    };
  }

  function dragCoefficient(a, v, atm, thrusting) {
    const M = Math.min(v / atm.a, 0.9); // subsonic formulas only
    const Re = Math.max(v * a.length / atm.nu, 1e4);
    const cf = Math.max((1.5 * Math.log(Re) - 5.6) ** -2, 0.032 * (ROUGHNESS / a.length) ** 0.2) * (1 - 0.1 * M * M);
    const base = 0.12 + 0.13 * M * M;
    const baseArea = a.aftSteps + (thrusting ? Math.max(0, a.baseArea - a.motorArea) : a.baseArea);
    const round = (1 - M * M) ** -0.417 - 1;
    const square = 0.85 * (1 + M * M / 4 + M ** 4 / 40);

    let cd = cf * (1 + a.dia / (2 * a.length)) * a.wetBody / a.Aref + a.pressure + base * baseArea / a.Aref + LUG_CD;
    for (const f of a.finSets) {
      const c2 = f.cos ** 2;
      const edge = f.edge === "square" ? square * c2 + base : f.edge === "rounded" ? round * c2 + base / 2 : round * c2;
      cd += (cf * (1 + 2 * f.thickness / f.chord) * 2 * f.count * f.area + edge * f.count * f.span * f.thickness) / a.Aref;
    }
    return cd;
  }

  // ---------- Motor ----------

  function motorModel(motor) {
    const c = motor.curve, cum = [0];
    for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + (c[i][0] - c[i - 1][0]) * (c[i][1] + c[i - 1][1]) / 2);
    const total = cum[cum.length - 1], burn = c[c.length - 1][0];
    function at(t) {
      if (t >= burn) return { thrust: 0, used: 1 };
      let i = 1;
      while (c[i][0] <= t) i++;
      const [t0, f0] = c[i - 1], [t1, f1] = c[i];
      const f = f0 + (f1 - f0) * (t - t0) / (t1 - t0);
      return { thrust: f, used: (cum[i - 1] + (t - t0) * (f0 + f) / 2) / total };
    }
    return { at, burn, total, average: total / burn };
  }

  // ---------- Flight ----------

  // Positive launch angle and the rocket's tilt are both into the wind (-x);
  // the wind blows toward +x.
  // With opts.upper, "a" is the whole stack and "upper" is what's left after staging.
  function fly(a, d, opts) {
    const upper = opts.upper, top = upper || a;
    const first = motorModel(a.motor), main = upper ? motorModel(top.motor) : first, air = atmosphere(d.launch);
    const splitAt = upper ? first.burn : 0, lightAt = upper ? splitAt + d.booster.wait : 0, burnout = lightAt + main.burn;
    const wind = d.launch.wind, tilt = d.launch.angle * Math.PI / 180, rod = d.launch.rod;
    const ux = -Math.sin(tilt), uz = Math.cos(tilt);
    const ejectAt = burnout + d.motor.delay;
    let packed = opts.noChute ? [] : top.recovery.slice(), cda = 0, split = !upper, lit = !upper, dud = false;

    let t = 0, x = 0, z = 0, vx = 0, vz = 0, s = 0, phase = "rod";
    const r = { points: [], events: [], openings: [], maxSpeed: 0, maxMach: 0, maxAccel: 0, apogee: 0, apogeeTime: 0, burn: burnout, averageThrust: first.average };
    const mark = name => r.events.push({ name, t, z: Math.max(0, z), v: Math.hypot(vx, vz) });
    const bodyDrag = (b, v, atm, on) => 0.5 * atm.rho * v * v * b.Aref * dragCoefficient(b, v, atm, on);
    // What's flying at a given time, how heavy it is, and how hard it's being pushed.
    function now(time) {
      const below = upper && time < splitAt, body = below ? a : top;
      const m = below ? first.at(time) : time < lightAt || dud ? { thrust: 0, used: 0 } : main.at(time - lightAt);
      return { body, thrust: m.thrust, mass: body.launchMass - g(body.motor.propellant) * m.used };
    }

    function accel(time, height, wx, wz) {
      const { body, thrust, mass } = now(time);
      const rx = wx - wind, v = Math.hypot(rx, wz);
      const net = v > 1e-6 ? (thrust - bodyDrag(body, v, air(height), thrust > 0)) / (mass * v) : 0;
      return [net * rx, net * wz - G];
    }
    function record(ax, az) {
      const atm = air(z), v = Math.hypot(vx - wind, vz), { body, thrust } = now(t);
      r.points.push({
        t, z: Math.max(0, z), vz, x, accel: Math.hypot(ax, az) / G, mach: Math.hypot(vx, vz) / atm.a, thrust,
        drag: phase === "chute" ? 0.5 * atm.rho * v * v * cda : bodyDrag(body, v, atm, thrust > 0), chute: phase === "chute"
      });
    }

    let burned = false, apogeeSeen = false, nextPoint = 0, ax = 0, az = 0;
    while (t < 1200) {
      const dt = phase === "chute" ? 0.01 : 0.002;
      if (phase === "rod") {
        const { body, thrust, mass } = now(t), v = Math.hypot(vx, vz);
        let acc = (thrust - bodyDrag(body, v, air(0), thrust > 0)) / mass - G * uz;
        if (s === 0 && acc < 0) acc = 0; // the pad holds it up
        const vNew = v + acc * dt;
        if (t > first.burn && (s === 0 || vNew <= 0)) { r.failed = true; return r; }
        s += (v + vNew) / 2 * dt;
        ax = acc * ux; az = acc * uz;
        vx = vNew * ux; vz = vNew * uz; x = s * ux; z = s * uz;
        if (s >= rod) { phase = "free"; r.rodSpeed = vNew; mark("Leaves the rod"); }
      } else if (phase === "free") {
        const k1 = accel(t, z, vx, vz);
        [ax, az] = accel(t + dt / 2, z + vz * dt / 2, vx + k1[0] * dt / 2, vz + k1[1] * dt / 2);
        x += (vx + ax * dt / 2) * dt; z += (vz + az * dt / 2) * dt;
        vx += ax * dt; vz += az * dt;
      } else {
        // Implicit drag step: stays stable however suddenly a parachute opens.
        const rx = vx - wind, gz = vz - G * dt;
        const f = 1 / (1 + 0.5 * air(z).rho * cda / (dud ? top.launchMass : top.launchMass - g(top.motor.propellant)) * Math.hypot(rx, gz) * dt);
        ax = (wind + rx * f - vx) / dt; az = (gz * f - vz) / dt;
        vx = wind + rx * f; vz = gz * f;
        x += vx * dt; z += vz * dt;
      }
      t += dt;

      const speed = Math.hypot(vx, vz);
      if (phase !== "chute") {
        r.maxSpeed = Math.max(r.maxSpeed, speed);
        r.maxMach = Math.max(r.maxMach, speed / air(z).a);
        if (t <= burnout) r.maxAccel = Math.max(r.maxAccel, Math.hypot(ax, az));
      }
      if (z > r.apogee) { r.apogee = z; r.apogeeTime = t; }
      if (!split && t >= splitAt) {
        split = true; mark("Booster burns out and drops off");
        if (!opts.noChute) r.booster = fall(a, upper, { t, x, z, vx, vz }, air, wind);
      }
      if (!lit && !dud && t >= lightAt) {
        // Flight computers won't light a stage that's already on its way down.
        if (apogeeSeen) { dud = true; r.dud = true; }
        else {
          lit = true; mark("Upper stage lights");
          r.staging = { speed, z, tilt: Math.atan2(Math.abs(vx), vz) * 180 / Math.PI };
        }
      }
      if (!burned && lit && t >= burnout) { burned = true; mark(upper ? "Upper stage burnout" : "Motor burnout"); }
      if (!apogeeSeen && phase !== "rod" && vz <= 0) {
        apogeeSeen = true; mark("Apogee");
        if (opts.stopAtApogee) return r;
      }
      if (phase !== "rod" && packed.length) {
        packed = packed.filter(c => {
          const open = c.deploy === "eject" ? !dud && t >= ejectAt : apogeeSeen && (c.deploy === "apogee" || z <= c.altitude);
          if (open) {
            r.openings.push({ label: c.label, deploy: c.deploy, speed, climbing: vz > 0 });
            mark(c.label + " opens");
            cda += c.cda; phase = "chute";
          }
          return !open;
        });
      }
      if (t >= nextPoint) { record(ax, az); nextPoint = t + (t < burnout ? 0.02 : 0.05); }
      if (phase !== "rod" && z <= 0) { z = 0; break; }
    }
    r.landed = z <= 0;
    r.landingSpeed = Math.hypot(vx, vz);
    r.descentRate = Math.abs(vz);
    r.ballistic = phase !== "chute";
    r.neverOpened = packed.map(c => c.label);
    r.time = t; r.drift = x;
    record(ax, az);
    mark("Landing");
    return r;
  }

  // The empty booster's trip down after it separates. Its parachute, if it has one, opens at
  // its own peak. Without one it tumbles, using OpenRocket's drag estimate for tumbling stages.
  function fall(a, upper, from, air, wind) {
    const chutes = a.recovery.slice(upper.recovery.length), sets = a.finSets.slice(upper.finSets.length);
    const spread = [0, 0.5, 1, 1.41, 1.81, 1.73, 1.9];
    const tumble = 0.56 * a.dia * (a.length - upper.length) + sets.reduce((sum, f) => sum + 1.42 * spread[f.count] * f.area, 0);
    const mass = a.launchMass - g(a.motor.propellant) - upper.launchMass;
    let { t, x, z, vx, vz } = from, cda = tumble, open = false, next = 0;
    const points = [], dt = 0.005;
    while (z > 0 && t < 1200) {
      if (t >= next) { points.push({ t, x, z }); next = t + 0.05; }
      if (!open && vz <= 0 && chutes.length) { open = true; cda = chutes.reduce((sum, c) => sum + c.cda, 0); }
      const rx = vx - wind, gz = vz - G * dt, k = 1 / (1 + 0.5 * air(z).rho * cda / mass * Math.hypot(rx, gz) * dt);
      vx = wind + rx * k; vz = gz * k;
      x += vx * dt; z += vz * dt; t += dt;
    }
    points.push({ t, x, z: 0 });
    return { points, mass, time: t, drift: x, landingSpeed: Math.abs(vz), chute: open };
  }

  // Full analysis of a design. "problem" is set when no flight can be predicted.
  function simulate(d) {
    const { a, upper } = stages(d);
    if (!a.motorFits || (upper && !upper.motorFits)) return { a, upper, problem: "fit" };
    if (a.margin < 0 || (upper && upper.margin < 0)) return { a, upper, problem: "unstable" };
    const flight = fly(a, d, { upper });
    if (flight.failed) return { a, upper, flight, problem: "thrust" };
    const coast = fly(a, d, { upper, noChute: true, stopAtApogee: true });
    flight.bestDelay = Math.max(0, coast.apogeeTime - flight.burn);
    flight.thrustToWeight = flight.averageThrust / (a.launchMass * G);
    return { a, upper, flight };
  }

  const nearestDelay = (motor, want) => motor.delays.reduce((p, c) => Math.abs(c - want) < Math.abs(p - want) ? c : p);

  // Flies the design on every motor (in the upper stage, if there are two), each with its best available delay.
  function compareMotors(d) {
    return window.RC_MOTORS.map(motor => {
      const trial = Object.assign({}, d, { motor: { id: motor.id, delay: motor.delays[0] } });
      let res = simulate(trial);
      if (!res.problem) {
        trial.motor.delay = nearestDelay(motor, res.flight.bestDelay);
        res = simulate(trial);
      }
      return Object.assign({ motor, delay: trial.motor.delay }, res);
    });
  }

  // Designs saved by the first version of the simulator had one tube and one fin set.
  function upgrade(d) {
    if (d.v === 2) return d;
    const L = d.body.length;
    return {
      v: 2, name: d.name,
      parts: [
        { type: "nose", shape: d.nose.shape, length: d.nose.length, material: d.nose.material, weight: d.nose.weight },
        { type: "tube", length: L, diameter: d.body.diameter, wall: d.body.wall, material: d.body.material, items: [
          { type: "chute", diameter: d.recovery.diameter, deploy: "eject", altitude: 150, position: Math.round(L * 0.15) },
          { type: "mass", name: "Motor mount and glue", mass: d.hardware, position: Math.max(0, Math.round(L - motorById(d.motor.id).length / 2)) },
          Object.assign({ type: "fins" }, d.fins, { position: 0 })
        ] }
      ],
      motor: Object.assign({}, d.motor),
      launch: Object.assign({ elevation: 0, temperature: 15 }, d.launch)
    };
  }

  // Parts can have a "color", like "#2a78d6". Without one they use the standard colors.
  const COLORS = { tube: "#ffffff" };
  const colorOf = p => /^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color.toLowerCase() : COLORS[p.type] || "#ff6b35";

  window.RC_SIM = { colorOf, simulate, analyze, stages, boosterAt, DIRECT, layout, fly, compareMotors, nearestDelay, upgrade, noseRadius, motorModel, motorById, MATERIALS };
})();
