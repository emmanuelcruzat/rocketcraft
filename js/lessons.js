// Lesson text and quizzes, by course. Course titles and order are in data.js.
//
// Each lesson can list the lessons it "needs" first. With no "needs", it's open
// as soon as the course is. Equations use a subset of LaTeX, explained in math.js.
// Keep String.raw in front of each body so the backslashes survive.
//
// The worked examples all use the simulator's "First Flight" starter design on
// an Estes C6-5, so students can check the answers there.

(function () {
  "use strict";
  const T = String.raw;

  // ---------- Figures ----------

  const arrow = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${color}"/></marker>`;

  const FORCES = `<figure><svg viewBox="0 0 420 300" role="img" aria-label="Forces on a climbing rocket: thrust points up; weight and drag point down.">
    <defs>${arrow("ar1", "#14213d")}</defs>
    <path d="M210 60C224 80 226 96 226 110V210H194V110C194 96 196 80 210 60Z" fill="#eef1f7" stroke="#14213d" stroke-width="2"/>
    <path d="M194 175L172 214L194 210ZM226 175L248 214L226 210Z" fill="#ff6b35" stroke="#14213d" stroke-width="2"/>
    <g stroke="#14213d" stroke-width="3" marker-end="url(#ar1)"><path d="M210 285V222"/><path d="M210 140V196"/><path d="M290 70V130"/><path d="M130 130V70" /></g>
    <circle cx="210" cy="140" r="5" fill="#14213d"/>
    <text x="222" y="270">Thrust T</text><text x="234" y="150">Weight mg</text><text x="302" y="105">Drag D</text><text x="60" y="105">Velocity v</text></svg>
    <figcaption>During powered ascent, thrust points along the velocity. Weight and drag oppose it.</figcaption></figure>`;

  const STABILITY = `<figure><svg viewBox="0 0 520 250" role="img" aria-label="A tilted rocket. The normal force acts at the CP, behind the CG, and turns the nose back into the airflow.">
    <defs>${arrow("ar2", "#14213d")}${arrow("ar3", "#2a78d6")}</defs>
    <g stroke="#2a78d6" stroke-width="2" marker-end="url(#ar3)"><path d="M20 60H90"/><path d="M20 110H90"/><path d="M20 160H90"/></g><text x="20" y="40">Airflow v</text>
    <g transform="rotate(-14 260 140)"><path d="M120 140C150 122 170 120 190 120H400V160H190C170 160 150 158 120 140Z" fill="#eef1f7" stroke="#14213d" stroke-width="2"/>
    <path d="M350 120L385 80H410L400 120ZM350 160L385 200H410L400 160Z" fill="#ff6b35" stroke="#14213d" stroke-width="2"/>
    <circle cx="280" cy="140" r="8" fill="#14213d"/><circle cx="345" cy="140" r="8" fill="#fff" stroke="#d64545" stroke-width="3"/>
    <path d="M345 128V50" stroke="#14213d" stroke-width="3" marker-end="url(#ar2)"/><text x="268" y="180">CG</text><text x="332" y="180">CP</text><text x="272" y="74">Force N</text></g>
    <path d="M150 190A120 120 0 0 1 118 120" fill="none" stroke="#14213d" stroke-width="3" marker-end="url(#ar2)" transform="translate(0 30) rotate(180 134 155)"/><text x="60" y="236">Nose turns back into the airflow</text></svg>
    <figcaption>The force acts at the CP. Because the CP is behind the CG, the force lifts the tail and brings the nose back down.</figcaption></figure>`;

  // The real measured curve, from the simulator's motor data.
  function thrustCurve(id) {
    const m = window.RC_MOTORS.find(x => x.id === id), W = 520, H = 230, l = 46, b = 34, t = 16, r = 12;
    const t1 = 2, f1 = 16, X = v => l + v / t1 * (W - l - r), Y = v => H - b - v / f1 * (H - b - t);
    const line = m.curve.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("");
    const avg = 4.74, peak = m.curve.reduce((a, p) => p[1] > a[1] ? p : a);
    return `<figure><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Thrust of the Estes C6 over time: a short spike to 14 newtons, then a steady burn near 4.5 newtons until 1.86 seconds.">
      ${[0, 4, 8, 12, 16].map(v => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${v ? "#e1e6f0" : "#aab5cb"}"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}${v === 16 ? " N" : ""}</text>`).join("")}
      ${[0, 0.5, 1, 1.5, 2].map(v => `<text x="${X(v)}" y="${H - 12}" text-anchor="middle">${v} s</text>`).join("")}
      <path d="${line}Z" fill="#2a78d6" opacity=".12"/><path d="${line}" fill="none" stroke="#2a78d6" stroke-width="2" stroke-linejoin="round"/>
      <line x1="${l}" x2="${X(1.86)}" y1="${Y(avg)}" y2="${Y(avg)}" stroke="#4a5878" stroke-width="1.5" stroke-dasharray="6 4"/>
      <text x="${X(1.02)}" y="${Y(avg) - 12}">Average 4.7 N</text><text x="${X(peak[0]) + 10}" y="${Y(peak[1]) + 6}">Peak 14.1 N</text></svg>
      <figcaption>Measured thrust of an Estes C6. The shaded area is the total impulse, 8.8 N·s. Data: ThrustCurve.org.</figcaption></figure>`;
  }

  const example = (title, body) => `<div class="example"><h4>Worked example: ${title}</h4>${body}</div>`;
  const check = (q, a) => `<details class="try"><summary>Try it: ${q}</summary><div>${a}</div></details>`;

  // ================= Course 1: Rocketry Fundamentals =================

  const fundamentals = {
    lessons: [
      {
        id: "how-rockets-fly", icon: "🚀", title: "How Rockets Fly", minutes: 20,
        summary: "Momentum, the thrust equation, the forces in flight, and the rocket equation.",
        body: T`
<p>A rocket moves by throwing mass out of its nozzle at high speed. This lesson turns that idea into equations you can use to predict how a real model rocket accelerates.</p>

<h3>Thrust comes from momentum</h3>
<p>Newton's second law says force equals the rate of change of momentum. If the motor expels propellant at a mass flow rate $\dot{m}$ with exhaust velocity $v_e$ relative to the rocket, the reaction force on the rocket is</p>
$$T = \dot{m} v_e + (p_e - p_a) A_e$$
<p>The first term is momentum thrust. The second is pressure thrust: the exhaust pressure $p_e$ minus the outside air pressure $p_a$, acting over the nozzle exit area $A_e$. In model rocket motors the first term dominates, so it's common to fold both into one <strong>effective exhaust velocity</strong> and write $T = \dot{m} v_e$.</p>
<p>Nothing in this equation needs air to push against. In fact, thrust rises slightly as the outside pressure $p_a$ falls.</p>

<h3>Forces in flight</h3>
${FORCES}
<ul>
  <li><strong>Thrust $T$:</strong> from the motor, along the rocket's axis. It changes throughout the burn.</li>
  <li><strong>Weight $W = mg$:</strong> straight down, with $g = 9.81$ m/s². It falls as propellant burns.</li>
  <li><strong>Drag $D$:</strong> opposite to the motion through the air.</li>
  <li><strong>Normal force:</strong> sideways, and only when the rocket is tilted to the airflow. The fins use it to steer, as the stability lesson explains.</li>
</ul>
<p>Drag depends on air density $\rho$ (1.225 kg/m³ at sea level), speed $v$, the frontal area $A$, and a drag coefficient $C_D$ that captures the shape and finish:</p>
$$D = \frac{1}{2} \rho v^2 C_D A$$
<p>A typical model rocket has $C_D$ between 0.5 and 0.8. Because of the $v^2$, doubling the speed <em>quadruples</em> the drag.</p>

<h3>The equation of motion</h3>
<p>For a vertical flight, add up the forces and apply Newton's second law:</p>
$$m \frac{dv}{dt} = T - mg - \frac{1}{2} \rho v |v| C_D A$$
<p>Writing $v|v|$ instead of $v^2$ keeps drag pointing the right way on the way down too. At liftoff $v = 0$, so drag vanishes and</p>
$$a_0 = \frac{T}{m} - g = g \left( \frac{T}{W} - 1 \right)$$
<p>The <strong>thrust-to-weight ratio</strong> $T/W$ therefore sets how hard a rocket leaves the pad. It must be above 1 to lift off at all. The usual rule of thumb is at least 5:1, so the rocket is moving fast enough for its fins to work by the end of the launch rod.</p>

${example("liftoff on a C6", T`
<p>Our First Flight rocket has a launch mass of 53.2 g. An Estes C6 averages 4.74 N.</p>
$$W = 0.0532 \times 9.81 = 0.522 \text{ N}$$
$$\frac{T}{W} = \frac{4.74}{0.522} = 9.1$$
$$a_0 = 9.81 \times (9.1 - 1) = 79 \text{ m/s²} \approx 8 g$$
<p>The C6 briefly peaks at 14.1 N, so for an instant the acceleration is about 26 <em>g</em>.</p>`)}

<h3>The rocket equation</h3>
<p>Now let the mass change. In a small time $dt$ the rocket loses mass $dm$, and with no other forces $m \, dv = -v_e \, dm$. Integrating from launch mass $m_0$ to burnout mass $m_f$ gives Tsiolkovsky's rocket equation:</p>
$$\Delta v = v_e \ln \left( \frac{m_0}{m_f} \right)$$
<p>Flying straight up for a burn time $t_b$, gravity takes away $g t_b$. Drag takes away more.</p>

${example("how much does drag cost?", T`
<p>The C6 delivers 8.82 N·s from 10.8 g of propellant, so its effective exhaust velocity is</p>
$$v_e = \frac{8.82}{0.0108} = 816 \text{ m/s}$$
$$\Delta v = 816 \times \ln \left( \frac{53.2}{42.4} \right) = 185 \text{ m/s}$$
<p>Gravity costs $9.81 \times 1.86 = 18$ m/s, leaving 167 m/s. The simulator predicts a top speed of only 121 m/s. The missing 46 m/s is drag.</p>`)}

<h3>The phases of a flight</h3>
<ol>
  <li><strong>Powered ascent:</strong> $T > W + D$, and the rocket accelerates. This lasts one or two seconds.</li>
  <li><strong>Coast:</strong> $T = 0$. Gravity and drag both slow the rocket, so it decelerates at more than 1 <em>g</em> at first.</li>
  <li><strong>Apogee:</strong> the vertical speed reaches zero. This is the best moment to deploy a parachute.</li>
  <li><strong>Recovery:</strong> the rocket falls at a steady <strong>terminal velocity</strong>, where drag balances weight.</li>
</ol>
<p>Without drag, a rocket at speed $v$ would coast up a further $v^2 / 2g$. At 120 m/s that's 734 m. Our rocket really coasts about 225 m, so a drag-free estimate isn't close to good enough. Course 2 shows how to get the right answer.</p>

${check("a 90 g rocket uses the same C6. Is its thrust-to-weight ratio acceptable?", T`<p>$W = 0.090 \times 9.81 = 0.883$ N, so $T/W = 4.74 / 0.883 = 5.4$. It just clears the 5:1 rule, with little to spare on a windy day.</p>`)}
`
      },
      {
        id: "anatomy", icon: "🔧", title: "Anatomy of a Model Rocket", minutes: 20, needs: ["how-rockets-fly"],
        summary: "What each part does, and the geometry and equations behind nose cones, fins, and parachutes.",
        body: T`
<p>Every part of a rocket is a trade between mass, drag, strength, and stability. This lesson covers what each part does and how to put numbers on it.</p>

<h3>Nose cone</h3>
<p>The nose pushes the air aside smoothly. Its slenderness is described by the <strong>fineness ratio</strong>, its length divided by its base diameter, usually between 3 and 5. The most common shape is the <strong>tangent ogive</strong>: a circular arc that meets the body tube with no corner. For length $L$ and base radius $R$, the arc has radius</p>
$$\rho_o = \frac{R^2 + L^2}{2R}$$
<p>and the nose radius at distance $x$ from the tip is</p>
$$y(x) = \sqrt{\rho_o^2 - (L - x)^2} + R - \rho_o$$
<p>Below the speed of sound, any smooth, rounded nose has very little pressure drag. Blunt shapes and sharp corners at the joint are what hurt. Conical noses only pay off well above Mach 1.</p>

<h3>Body tube</h3>
<p>The body tube's outside diameter $d$ is called one <strong>caliber</strong>, and it's the yardstick for stability. It also sets the reference area used in every drag calculation:</p>
$$A = \frac{\pi d^2}{4}$$
<p>Drag is proportional to $A$, so a tube 10% narrower has 19% less frontal area. For a thin tube with wall thickness $w$ and length $L$, the mass is about</p>
$$m \approx \pi d w L \rho_m$$
<table class="table">
  <thead><tr><th>Material</th><th>Density (kg/m³)</th><th>Typical use</th></tr></thead>
  <tbody>
    <tr><td>Cardboard</td><td>about 680</td><td>Model rockets, light high-power kits</td></tr>
    <tr><td>Phenolic</td><td>about 950</td><td>High power. Stiff, but brittle in the cold</td></tr>
    <tr><td>Fiberglass</td><td>about 1850</td><td>High power and supersonic flights</td></tr>
  </tbody>
</table>

<h3>Fins</h3>
<p>Fins create the sideways force that keeps the rocket pointed forward. A trapezoidal fin is described by its root chord $c_r$ (along the body), tip chord $c_t$, span $s$ (height from the body), and sweep. Three numbers follow:</p>
$$S = \frac{c_r + c_t}{2} s \quad AR = \frac{s^2}{S} \quad \lambda = \frac{c_t}{c_r}$$
<p>These are the fin area, aspect ratio, and taper ratio. Taller fins (a higher aspect ratio) give more stability for the same area, but they're easier to break and more likely to flutter.</p>
<p><strong>Flutter</strong> is a violent vibration that can tear fins off in a fraction of a second. A widely used estimate of the speed where it starts, based on NACA Technical Note 4197, is</p>
$$v_f = a \sqrt{ \frac{G}{ \frac{1.337 \, AR^3 P (\lambda + 1)}{2 (AR + 2) (t / c_r)^3} } }$$
<p>Here $a$ is the speed of sound, $P$ the air pressure, $G$ the fin material's shear modulus, and $t$ its thickness. The important part is the $(t/c_r)^3$: because it sits under the square root, flutter speed grows as $t^{1.5}$. Stay well below the estimate, since it's only approximate.</p>

${example("how thick should these fins be?", T`
<p>A Level 1 rocket has plywood fins ($G \approx 0.62$ GPa) with $c_r = 170$ mm, $c_t = 80$ mm, and $s = 120$ mm. That gives $S = 0.015$ m², $AR = 0.96$, and $\lambda = 0.47$.</p>
<ul><li>At 3 mm thick, $v_f \approx 115$ m/s.</li><li>At 5 mm thick, $v_f \approx 247$ m/s.</li></ul>
<p>On an H128 this rocket reaches roughly 130 m/s. The 3 mm fins would probably fail, while the 5 mm fins have a comfortable margin.</p>`)}

<h3>Motor mount</h3>
<p>A smaller tube held by <strong>centering rings</strong> carries the motor and passes its thrust to the airframe. A thrust ring stops the motor from sliding forward. An engine hook or retainer stops the ejection charge from kicking it out the back.</p>

<h3>Recovery system</h3>
<p>Under a parachute, the rocket quickly settles at the speed where drag equals weight. Setting $D = mg$ and solving for the parachute diameter $D_p$ gives the sizing equation:</p>
$$D_p = \sqrt{ \frac{8 m g}{\pi \rho C_D v^2} }$$
<p>Use $C_D \approx 0.8$ for a flat sheet parachute and aim for $v$ between 4 and 6 m/s.</p>

${example("sizing a parachute", T`
<p>After burnout the First Flight rocket weighs 42.4 g. To land at 4.5 m/s:</p>
$$D_p = \sqrt{ \frac{8 \times 0.0424 \times 9.81}{\pi \times 1.225 \times 0.8 \times 4.5^2} } = 0.23 \text{ m}$$
<p>A 30 cm (12 inch) parachute is the nearest common size, and lands it at about 3.4 m/s.</p>`)}

<p>Bigger isn't always better. From an altitude $h$ in wind $w$, the rocket drifts about $w h / v$. Descending from 180 m at 3.4 m/s in a 3 m/s wind means landing nearly 160 m away.</p>
<ul>
  <li><strong>Recovery wadding:</strong> flame-resistant material that shields the parachute from the ejection charge.</li>
  <li><strong>Shock cord:</strong> ties the nose to the body. Make it at least two to three body lengths long, so the parts slow down before it snaps tight.</li>
  <li><strong>Streamer:</strong> a long ribbon with much less drag than a parachute. It suits small, light rockets and windy days.</li>
</ul>

<h3>Launch lug or rail buttons</h3>
<p>These guide the rocket along the rod or rail until it's fast enough to steer itself. They're small, but each one adds drag, so keep them aligned with the airflow.</p>

<div class="callout"><strong>Builder's tip:</strong> Most failed flights come down to the recovery system: a parachute packed too tight, too little wadding, or a shock cord that snaps. Check these every time you prep a rocket.</div>

${check("you double a fin's thickness. How much does its flutter speed change?", T`<p>It grows by $2^{1.5} = 2.8$ times. Drag and mass go up as well, so only make fins as thick as they need to be.</p>`)}
`
      },
      {
        id: "stability", icon: "⚖️", title: "Stability: CG and CP", minutes: 20, needs: ["anatomy"],
        summary: "Calculate the center of gravity, use the stability margin, and see why fins act like a spring.",
        body: T`
<p>An unstable rocket tumbles or heads for the crowd. Stability comes down to two points and the distance between them.</p>

<h3>Center of gravity</h3>
<p>The CG is the balance point, and a free-flying rocket rotates about it. For parts with masses $m_i$ at distances $x_i$ from the nose tip,</p>
$$x_{CG} = \frac{\sum m_i x_i}{\sum m_i}$$

${example("finding the CG", T`
<table class="table">
  <thead><tr><th>Part</th><th>Mass (g)</th><th>Position (mm)</th><th>Product (g·mm)</th></tr></thead>
  <tbody>
    <tr><td>Nose cone</td><td>6.8</td><td>45</td><td>306</td></tr>
    <tr><td>Parachute</td><td>4.7</td><td>115</td><td>541</td></tr>
    <tr><td>Body tube</td><td>5.5</td><td>220</td><td>1210</td></tr>
    <tr><td>Motor mount and glue</td><td>10.0</td><td>335</td><td>3350</td></tr>
    <tr><td>Fins</td><td>2.1</td><td>353</td><td>741</td></tr>
    <tr><td>C6 motor, loaded</td><td>24.1</td><td>335</td><td>8074</td></tr>
    <tr><td><strong>Total</strong></td><td><strong>53.2</strong></td><td></td><td><strong>14222</strong></td></tr>
  </tbody>
</table>
$$x_{CG} = \frac{14222}{53.2} = 267 \text{ mm}$$
<p>The motor is almost half the total mass and sits at the tail. That's why you always check the CG with a loaded motor installed.</p>`)}

<h3>Center of pressure</h3>
<p>When a rocket flies at an angle to the air, called the <strong>angle of attack</strong> $\alpha$, the air pushes on it sideways. The CP is where that force effectively acts. For small angles in radians, the force is</p>
$$N = \frac{1}{2} \rho v^2 A C_{N\alpha} \alpha$$
<p>$C_{N\alpha}$ is the normal force slope: how much sideways force each radian of tilt produces. Nearly all of it comes from the fins, so the CP sits near the tail. Course 2 shows how to calculate it with the Barrowman equations.</p>

<h3>Why CP must be behind CG</h3>
${STABILITY}
<p>The force $N$ acts at the CP, which gives it a lever arm about the CG. The resulting turning moment is</p>
$$M = -\frac{1}{2} \rho v^2 A C_{N\alpha} (x_{CP} - x_{CG}) \alpha$$
<p>If the CP is behind the CG, then $x_{CP} - x_{CG}$ is positive and the moment opposes the tilt: the rocket corrects itself. If the CP is in front, the moment <em>increases</em> the tilt, and the rocket tumbles.</p>

<h3>Stability margin</h3>
<p>Dividing by the body diameter $d$ lets you compare rockets of any size. The result is measured in calibers:</p>
$$\text{margin} = \frac{x_{CP} - x_{CG}}{d}$$
<ul>
  <li><strong>Below 0:</strong> unstable. Don't fly it.</li>
  <li><strong>0 to 1:</strong> marginal. Small errors in the CP estimate could make it unstable.</li>
  <li><strong>1 to 2:</strong> the usual target.</li>
  <li><strong>Well above 2:</strong> overstable. It turns sharply into the wind.</li>
</ul>

${example("the margin, and fixing it", T`
<p>This rocket's CP is at 308 mm and its diameter is 24.8 mm:</p>
$$\text{margin} = \frac{308 - 267}{24.8} = 1.6 \text{ calibers}$$
<p>Now add 3 g of clay in the nose, 49 mm from the tip. The CG moves to</p>
$$x_{CG} = \frac{14222 + 3 \times 49}{53.2 + 3} = 256 \text{ mm}$$
<p>The margin rises to 2.1 calibers. Three grams had a large effect because it was so far from the CG.</p>`)}
<p>As propellant burns, the tail gets lighter and the CG moves forward. This rocket reaches 2.3 calibers at burnout. The moment of least stability is usually liftoff, which is also when the rocket is slowest.</p>

<h3>A rocket is a spring</h3>
<p>A moment that grows with $\alpha$ and opposes it is exactly how a spring behaves. With pitch moment of inertia $I$, and ignoring damping, the rocket swings about the airflow at a natural frequency of</p>
$$\omega = \sqrt{ \frac{\rho v^2 A C_{N\alpha} (x_{CP} - x_{CG})}{2 I} }$$
<p>The frequency is proportional to speed. For this rocket it's about 1.6 Hz at 18 m/s and 9 Hz at 100 m/s. Off the rod the correction is slow and weak, which is why <strong>rod exit speed</strong> matters as much as the margin does.</p>

<h3>Weathercocking</h3>
<p>In a crosswind $w$, a rocket leaving the rod at speed $v$ sees the air coming from an angle</p>
$$\alpha = \arctan \left( \frac{w}{v} \right)$$
<p>A stable rocket turns into that airflow. At 18 m/s in a 5 m/s wind the angle is 15.5°, enough to send it well upwind. A faster launch or a smaller margin reduces the effect.</p>

${check("in the simulator, open First Flight and make the fins shorter. At what height does the margin drop below 1 caliber?", T`<p>Open the simulator, choose First Flight, click a fin, and drag the Height slider down while watching the Stability number. Notice that the CP moves a lot while the CG barely changes.</p>`)}
`
      },
      {
        id: "motors", icon: "🔥", title: "Motors and Thrust Curves", minutes: 20, needs: ["how-rockets-fly"],
        summary: "Total impulse, motor codes, specific impulse, and choosing the right delay.",
        body: T`
<p>The motor sets how high, how fast, and how safely a rocket flies. This lesson explains the numbers printed on its side.</p>

<h3>Total impulse</h3>
<p>A motor's thrust changes throughout the burn. Adding up thrust over time gives the <strong>total impulse</strong>, the area under the thrust curve:</p>
$$I_t = \int_0^{t_b} T(t) \, dt = \bar{T} t_b$$
<p>Here $\bar{T}$ is the average thrust and $t_b$ the burn time. Impulse is measured in newton-seconds, the same units as momentum.</p>
${thrustCurve("estes-c6")}
<p>The early spike is deliberate. It gets the rocket up to a safe speed before it leaves the rod, then the motor settles into a longer, gentler burn.</p>

<h3>Reading a motor code</h3>
<p>In <code>C6-5</code>:</p>
<ul>
  <li><strong>C</strong> is the impulse class. Each letter covers twice the range of the one before it.</li>
  <li><strong>6</strong> is the nominal average thrust in newtons. Measured values can differ: certification tests of the C6 average 4.7 N.</li>
  <li><strong>5</strong> is the delay in seconds from burnout to the ejection charge. A motor ending in <code>-0</code> has no delay and is used as a booster.</li>
</ul>
<p>From class A upward, the top of class $n$ (with A = 1, B = 2, and so on) is</p>
$$I_\text{max} = 2.5 \times 2^{n-1} \text{ N·s}$$
<table class="table">
  <thead><tr><th>Class</th><th>Total impulse (N·s)</th><th>Category</th></tr></thead>
  <tbody>
    <tr><td>A</td><td>1.26 – 2.50</td><td>Model rocket</td></tr>
    <tr><td>B</td><td>2.51 – 5.00</td><td>Model rocket</td></tr>
    <tr><td>C</td><td>5.01 – 10.00</td><td>Model rocket</td></tr>
    <tr><td>D</td><td>10.01 – 20.00</td><td>Model rocket</td></tr>
    <tr><td>E – G</td><td>20.01 – 160</td><td>Mid power</td></tr>
    <tr><td>H – I</td><td>160.01 – 640</td><td>High power, Level 1</td></tr>
    <tr><td>J – L</td><td>640.01 – 5120</td><td>High power, Level 2</td></tr>
    <tr><td>M and up</td><td>over 5120</td><td>High power, Level 3</td></tr>
  </tbody>
</table>

<h3>Specific impulse</h3>
<p>To compare propellants, divide the total impulse by the weight of propellant burned:</p>
$$I_{sp} = \frac{I_t}{m_p g} = \frac{v_e}{g}$$
<p>It's measured in seconds, and higher is better. For the C6, $I_{sp} = 8.82 / (0.0108 \times 9.81) = 83$ s. Black powder motors like this one manage about 80 s. Composite motors, which burn ammonium perchlorate in a rubber binder, reach roughly 180 to 220 s. That's how they fit much more impulse into the same size.</p>

<h3>Why thrust changes during the burn</h3>
<p>Solid propellant burns at its surface, at a rate that depends on chamber pressure $P_c$:</p>
$$r = a P_c^n$$
<p>The constants $a$ and $n$ belong to the propellant. Gas is produced at a rate $\dot{m} = \rho_p A_b r$, where $A_b$ is the area that's burning. So the <strong>shape</strong> of the propellant grain controls the thrust. An end-burning grain has a constant area and gives steady thrust. One with a hollow core has more area and burns harder and faster.</p>

<h3>Choosing a motor</h3>
<p>Two checks come first. The thrust-to-weight ratio should be at least 5, and the rod exit speed at least about 13 m/s. With constant acceleration $a$ along a rod of length $L$,</p>
$$v_\text{exit} = \sqrt{2 a L}$$

${example("rod exit speed", T`
<p>Using the C6's <em>average</em> thrust, the First Flight rocket accelerates at 79 m/s². On a 0.9 m rod,</p>
$$v_\text{exit} = \sqrt{2 \times 79 \times 0.9} = 12 \text{ m/s}$$
<p>That looks too slow. But the rocket is on the rod during the early thrust spike, and using the real curve the simulator gives 18 m/s. For rod speed, use the thrust at the start of the burn and not the average.</p>`)}

<h3>Choosing a delay</h3>
<p>The ejection charge should fire near apogee, when the rocket is slowest. The coast time with drag is</p>
$$t_c = \frac{v_t}{g} \arctan \left( \frac{v_b}{v_t} \right) \quad \text{with} \quad v_t = \sqrt{ \frac{2 m g}{\rho C_D A} }$$
<p>Here $v_b$ is the speed at burnout and $v_t$ is the terminal velocity the rocket would have falling nose first.</p>

${example("picking the C6 delay", T`
<p>At burnout the rocket weighs 42.4 g and moves at 120 m/s. With $C_D = 0.65$, its terminal velocity is $v_t = 46.5$ m/s.</p>
$$t_c = \frac{46.5}{9.81} \arctan \left( \frac{120}{46.5} \right) = 5.7 \text{ s}$$
<p>The C6 comes with delays of 3, 5, or 7 seconds, so the C6-5 is the best match. Ignoring drag would give $v_b / g = 12$ s, which is badly wrong.</p>`)}

${check("a motor has a total impulse of 30 N·s and burns for 2 s. What class is it, and what's its average thrust?", T`<p>30 N·s falls between 20.01 and 40, so it's an E. The average thrust is $30 / 2 = 15$ N, which makes it an E15.</p>`)}
`
      },
      {
        id: "safety", icon: "🦺", title: "Launch Safety and Certification", minutes: 15, needs: ["motors"],
        summary: "The safety code, the physics behind it, and what changes at high power.",
        body: T`
<p>The safety codes of the National Association of Rocketry (NAR) and Tripoli Rocketry Association are short, and each rule has a physical reason behind it.</p>

<h3>The energy involved</h3>
<p>A moving rocket carries kinetic energy</p>
$$E_k = \frac{1}{2} m v^2$$

${example("if the parachute fails", T`
<p>A 42 g rocket falling nose first reaches up to about 46 m/s:</p>
$$E_k = \frac{1}{2} \times 0.0424 \times 46.5^2 = 46 \text{ J}$$
<p>Landing under a parachute at 3.4 m/s, the same rocket has 0.25 J. Recovery removes more than 99% of the energy, which is why a working recovery system is a safety requirement.</p>`)}

<h3>The main rules</h3>
<ul>
  <li><strong>Motors:</strong> use only certified, commercially made motors, and never modify them.</li>
  <li><strong>Ignition:</strong> use an electrical launch system with a safety interlock and a switch that returns to off when released.</li>
  <li><strong>Misfires:</strong> remove the interlock and wait 60 seconds before anyone approaches the rocket.</li>
  <li><strong>Countdown:</strong> make sure everyone is paying attention and count down out loud.</li>
  <li><strong>Distance:</strong> stand at least 15 feet back for motors up to class D, and 30 feet for larger model rocket motors.</li>
  <li><strong>Angle:</strong> launch within 30° of vertical, with a blast deflector under the motor.</li>
  <li><strong>Weather:</strong> don't fly in winds above 20 mph (about 9 m/s) or into clouds.</li>
  <li><strong>Recovery:</strong> never try to retrieve a rocket from a power line or tall tree.</li>
</ul>

<h3>How big a field do you need?</h3>
<p>The NAR code gives a minimum launch site dimension for each class. It roughly doubles with each letter up to C, because altitude grows quickly with impulse.</p>
<table class="table">
  <thead><tr><th>Motor class</th><th>Minimum site dimension</th></tr></thead>
  <tbody><tr><td>A</td><td>100 ft (30 m)</td></tr><tr><td>B</td><td>200 ft (61 m)</td></tr><tr><td>C</td><td>400 ft (122 m)</td></tr><tr><td>D</td><td>500 ft (152 m)</td></tr><tr><td>E, F, G</td><td>1,000 ft (305 m)</td></tr></tbody>
</table>
<p>That's a minimum, not a guarantee. Estimate your own drift from the apogee $h$, wind speed $w$, and descent rate $v_d$:</p>
$$x \approx \frac{w h}{v_d}$$
<p>On a C6 the First Flight rocket reaches about 360 m. With a 3.4 m/s descent in a 2 m/s wind it drifts over 200 m, well beyond the minimum field for a C motor.</p>

<h3>When does it become high power?</h3>
<p>In the United States a rocket counts as high power if its motor has more than 160 N·s of total impulse, more than 80 N of average thrust, or more than 125 g of propellant, or if the rocket weighs more than 1,500 g at launch. Some G motors are high power because of their thrust alone.</p>
<table class="table">
  <thead><tr><th>Level</th><th>Motors</th><th>What you do</th></tr></thead>
  <tbody>
    <tr><td>Level 1</td><td>H and I</td><td>Build, fly, and safely recover a rocket on an H or I motor</td></tr>
    <tr><td>Level 2</td><td>J, K, and L</td><td>Pass a written exam, then make a successful flight</td></tr>
    <tr><td>Level 3</td><td>M and up</td><td>Get a design reviewed and documented, then make a successful flight</td></tr>
  </tbody>
</table>
<p>High-power flights also need permission from the Federal Aviation Administration to use the airspace. Clubs usually arrange this for their launches.</p>

<div class="callout"><strong>Before you fly:</strong> this lesson is a summary. Read the current NAR or Tripoli safety code in full, and follow the instructions of the range safety officer at your launch.</div>

${check("a rocket reaches 250 m and descends at 5 m/s in a 4 m/s wind. How far does it drift?", T`<p>It's in the air for $250 / 5 = 50$ s, and drifts $4 \times 50 = 200$ m. Angling the rod slightly into the wind brings the landing point closer.</p>`)}
`
      }
    ],
    quiz: {
      passPercent: 70,
      questions: [
        { q: "A motor expels 5 g of propellant per second at an effective exhaust velocity of 800 m/s. What is its thrust?", options: ["0.16 N", "4 N", "40 N", "160 N"], answer: 1, explain: "Thrust is mass flow rate times exhaust velocity: 0.005 × 800 = 4 N." },
        { q: "A rocket's speed doubles while everything else stays the same. What happens to its drag?", options: ["It stays the same", "It doubles", "It quadruples", "It increases eightfold"], answer: 2, explain: "Drag is ½ρv²C_D A, so doubling v multiplies drag by four." },
        { q: "A 100 g rocket has a motor averaging 10 N. Roughly what is its thrust-to-weight ratio?", options: ["1:1", "5:1", "10:1", "100:1"], answer: 2, explain: "Its weight is 0.1 × 9.81 = 0.98 N, so the ratio is about 10:1." },
        { q: "In the rocket equation, which change increases Δv?", options: ["A lower exhaust velocity", "A higher ratio of launch mass to burnout mass", "A heavier airframe", "Flying in denser air"], answer: 1, explain: "Δv = v_e ln(m₀/m_f), so a larger mass ratio or a higher exhaust velocity increases it." },
        { q: "You want to halve a rocket's descent speed. How much bigger should the parachute's diameter be?", options: ["1.4 times", "2 times", "4 times", "8 times"], answer: 1, explain: "The required diameter is proportional to 1/v, so half the speed needs twice the diameter, which is four times the area." },
        { q: "A rocket's CG is 400 mm from the nose, its CP is at 460 mm, and its diameter is 40 mm. What is the stability margin?", options: ["0.67 calibers", "1.5 calibers", "15 calibers", "It's unstable"], answer: 1, explain: "(460 − 400) / 40 = 1.5 calibers, with the CP behind the CG as it should be." },
        { q: "Why does the stability margin usually increase during the burn?", options: ["The fins get larger", "The CP moves back", "Propellant burns off at the tail, so the CG moves forward", "Drag decreases"], answer: 2, explain: "The motor is at the tail. As it gets lighter, the balance point shifts toward the nose." },
        { q: "What does the area under a motor's thrust curve represent?", options: ["Average thrust", "Total impulse", "Specific impulse", "Burn time"], answer: 1, explain: "Total impulse is the integral of thrust over time, in newton-seconds." },
        { q: "In the motor code C6-5, what does the 5 tell you?", options: ["Average thrust is 5 newtons", "Total impulse is 5 N·s", "The ejection charge fires 5 seconds after burnout", "The motor burns for 5 seconds"], answer: 2, explain: "The last number is the delay, in seconds, between burnout and the ejection charge." },
        { q: "Why is a rocket most vulnerable to wind just as it leaves the rod?", options: ["Its thrust is lowest there", "It's moving slowly, so the fins produce little corrective force", "The CP is in front of the CG", "The parachute might open"], answer: 1, explain: "The corrective force grows with v². At low speed it's weak, and a crosswind creates a large angle of attack." },
        { q: "A motor has a total impulse of 200 N·s. What do you need to fly it?", options: ["Nothing special", "Level 1 certification", "Level 2 certification", "Level 3 certification"], answer: 1, explain: "200 N·s is an H motor (160 to 320 N·s). Level 1 covers H and I motors." }
      ]
    }
  };

  // ================= Course 2: Designing and Simulating Rockets =================

  const design = {
    lessons: [
      {
        id: "design", icon: "📐", title: "Design a Rocket", minutes: 25,
        summary: "Turn a goal into a design: mass budget, sizing rules, and iteration in the simulator.",
        body: T`
<p>Good designs start from a goal, not from a shape. In this lesson you'll set limits with simple equations, make a first guess from rules of thumb, and improve it in the simulator.</p>

<h3>1. Write down the goal</h3>
<p>Be specific enough to know when you've succeeded. For example: <em>reach 250 m on a C6, land under 5 m/s, and fit a 122 m field in light wind.</em> Those goals pull against each other, since flying higher means drifting farther.</p>

<h3>2. Find the mass limit</h3>
<p>The 5:1 rule puts a ceiling on launch mass:</p>
$$m_\text{max} = \frac{\bar{T}}{5 g}$$
<p>For the C6, $m_\text{max} = 4.74 / (5 \times 9.81) = 97$ g. The motor takes 24 g of that, leaving about 73 g for everything else.</p>

<h3>3. Make a mass budget</h3>
<p>List each part with an estimate, and add 10 to 20% for glue and paint. Builders nearly always underestimate these. Track the position of each part too, since you'll need the CG.</p>

<h3>4. Size the airframe</h3>
<p>Good starting points, in body diameters $d$:</p>
<table class="table">
  <thead><tr><th>Dimension</th><th>Starting point</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Total length</td><td>10 to 20 $d$</td><td>Longer separates the CG and CP, but adds friction drag and flexes more</td></tr>
    <tr><td>Nose length</td><td>3 to 5 $d$</td><td>Smooth flow without extra surface area</td></tr>
    <tr><td>Fin root chord</td><td>2 $d$</td><td>A strong joint with the body</td></tr>
    <tr><td>Fin tip chord</td><td>1 $d$</td><td>Less area at the tip, where loads are highest</td></tr>
    <tr><td>Fin span</td><td>1.5 to 2 $d$</td><td>Moves the CP back</td></tr>
  </tbody>
</table>
<p>Use the smallest diameter that fits the motor and parachute. Frontal area, and so drag, grows with $d^2$.</p>

<h3>5. Is lighter always better?</h3>
<p>No. A lighter rocket burns out faster but coasts poorly, because drag slows it more. What matters in the coast is the <strong>ballistic coefficient</strong>:</p>
$$B = \frac{m}{C_D A}$$
<p>A higher $B$ means the rocket holds its speed better. Every combination of motor and airframe therefore has an optimum mass. It's often heavier than people expect for small, draggy rockets on powerful motors.</p>

<h3>6. Iterate in the simulator</h3>
<ol>
  <li>Open the <a href="#/simulator">simulator</a> and choose the First Flight starter.</li>
  <li>Click the motor and switch to the Estes C6 with a 5-second delay.</li>
  <li>Check the verdict at the bottom. Fix stability first, then rod speed, then the delay, then landing speed.</li>
  <li>Change one thing at a time, and note what happens to the apogee and the margin.</li>
</ol>

${example("which change helps most?", T`
<p>To decide where to spend effort, compare the percentage change in apogee with the percentage change in an input. This is the <strong>sensitivity</strong>:</p>
$$S = \frac{\Delta h / h}{\Delta x / x}$$
<p>If cutting fin thickness by 20% raises the apogee by 2%, then $S = -0.1$. If cutting body diameter by 20% raises it by 25%, then $S = -1.25$, and diameter is the better target. Try both in the simulator and calculate the real values.</p>`)}

${check("find your optimum mass. Add a mass to the First Flight rocket and change it in 5 g steps. Where does the apogee peak?", T`<p>Use "+ Mass" in the parts list and place it near the CG so the margin doesn't change much. For this rocket on a C6 you should find that extra mass lowers the apogee: it's already heavier than its optimum. Then try a narrower body with the same motor.</p>`)}
`
      },
      {
        id: "altitude", icon: "📈", title: "Predict Altitude", minutes: 30, needs: ["design"],
        summary: "Estimate drag, solve the flight by hand, then do it numerically as a simulator does.",
        body: T`
<p>There are two ways to predict altitude. You can solve the equation of motion with some simplifying assumptions, or step through it numerically. You'll do both, for the same rocket, and compare.</p>

<h3>Where drag comes from</h3>
<p>A simulator builds $C_D$ from separate sources, all referred to the body's frontal area $A$.</p>
<p><strong>Skin friction</strong> depends on the Reynolds number, the ratio of inertia to viscosity in the air:</p>
$$Re = \frac{v L}{\nu} \quad \text{with} \quad \nu \approx 1.5 \times 10^{-5} \text{ m²/s}$$
$$C_f = \frac{1}{(1.5 \ln Re - 5.6)^2}$$
<p>This is for turbulent flow over a smooth surface. Multiply it by the wetted area (all the surface the air touches) over $A$. For slender rockets this is often the largest part.</p>
<p><strong>Base drag</strong> is the low pressure behind the blunt tail. At Mach number $M$ below 1,</p>
$$C_{D,\text{base}} \approx 0.12 + 0.13 M^2$$
<p>While the motor burns, its exhaust fills part of that area and the base drag falls. A boat tail shrinks the base and lowers it for the whole flight.</p>
<p><strong>Fin and nose pressure drag</strong> depend on shape. Square fin edges are surprisingly costly, and rounding them is one of the cheapest improvements you can make.</p>

<h3>Solving it by hand: the burn</h3>
<p>Assume constant thrust $T$, constant mass $m$ (use the average during the burn), and constant $C_D$. Collect the drag terms into one constant:</p>
$$k = \frac{1}{2} \rho C_D A$$
$$m \frac{dv}{dt} = T - mg - k v^2$$
<p>The speed would level off at $v_T$, with a time scale $\tau$:</p>
$$v_T = \sqrt{ \frac{T - mg}{k} } \quad \tau = \frac{m}{\sqrt{k (T - mg)}}$$
<p>Separating variables and integrating gives the burnout speed and altitude:</p>
$$v_b = v_T \tanh \left( \frac{t_b}{\tau} \right)$$
$$h_b = \frac{m}{k} \ln \left[ \cosh \left( \frac{t_b}{\tau} \right) \right]$$

<h3>Solving it by hand: the coast</h3>
<p>With $T = 0$ and the burnout mass $m_f$, write $dv/dt = v \, dv/dh$ and integrate from $v_b$ down to zero:</p>
$$h_c = \frac{m_f}{2k} \ln \left( 1 + \frac{k v_b^2}{m_f g} \right)$$

${example("First Flight on a C6", T`
<p>Inputs: $A = 4.83 \times 10^{-4}$ m², $C_D = 0.65$, $T = 4.74$ N, $t_b = 1.86$ s, average mass 47.8 g, and burnout mass 42.4 g.</p>
$$k = \frac{1}{2} \times 1.225 \times 0.65 \times 4.83 \times 10^{-4} = 1.92 \times 10^{-4} \text{ kg/m}$$
$$v_T = 149 \text{ m/s} \quad \tau = 1.67 \text{ s}$$
$$v_b = 149 \times \tanh(1.116) = 120 \text{ m/s}$$
$$h_b = 130 \text{ m} \quad h_c = 225 \text{ m}$$
$$h = h_b + h_c = 355 \text{ m}$$
<p>The simulator, with the real thrust curve and changing mass and drag, gives <strong>362 m</strong> in still air. A hand calculation got within 2%.</p>`)}
<p>That agreement depends on a good value of $C_D$. With $C_D = 0.5$ the same equations predict a much higher flight. In practice, uncertainty in drag is the main source of error.</p>

<h3>Solving it numerically</h3>
<p>Real motors don't have constant thrust. So a simulator takes small steps $\Delta t$, treating the acceleration as constant within each one. The simplest scheme is Euler's method:</p>
$$v_{n+1} = v_n + a(t_n, v_n) \, \Delta t$$
$$h_{n+1} = h_n + v_{n+1} \, \Delta t$$
<p>In Python, the whole flight is a short loop:</p>
<pre><code>import math

g, rho = 9.81, 1.225
A  = math.pi * 0.0124**2      # frontal area, m^2
Cd = 0.65
thrust, burn = 4.74, 1.86     # N, s
m0, prop = 0.0532, 0.0108     # kg

t = v = h = 0.0
dt = 0.01
while v >= 0:
    on = t &lt; burn
    m  = m0 - prop * min(t / burn, 1)
    T  = thrust if on else 0
    a  = (T - m*g - 0.5*rho*Cd*A*v*abs(v)) / m
    v += a * dt
    h += v * dt
    t += dt

print(f"Apogee {h:.0f} m at {t:.1f} s")</code></pre>
<p>Smaller steps are more accurate but slower. Euler's error shrinks in proportion to $\Delta t$. Methods that sample the acceleration more than once per step do much better: halving the step of the midpoint method cuts its error by four, and for the fourth-order Runge-Kutta method it's sixteen. RocketCraft's simulator uses the midpoint method with a step of 2 milliseconds.</p>

<h3>Thinner air</h3>
<p>Density falls with altitude and temperature. From the ideal gas law,</p>
$$\rho = \frac{P}{R T} \quad \text{with} \quad R = 287 \text{ J/(kg·K)}$$
<p>On a 30 °C day at a site 1,600 m above sea level, density is about 20% below standard. The same rocket flies noticeably higher. You can test this under Launch conditions in the simulator.</p>

${check("run the Python code, then halve Cd. Does the apogee double?", T`<p>No. Drag matters less as it gets smaller, and gravity still limits the flight. The logarithms in $h_b$ and $h_c$ show the same thing: altitude depends on $k$ less strongly than $1/k$ suggests.</p>`)}
`
      },
      {
        id: "check", icon: "🧭", title: "Check Stability with Barrowman", minutes: 30, needs: ["design"],
        summary: "Calculate the center of pressure part by part, and know when the method breaks down.",
        body: T`
<p>In 1966 James Barrowman published a way to calculate a rocket's center of pressure with nothing more than algebra. It's still what hobby simulators use, including this one.</p>

<h3>The idea</h3>
<p>Each part produces its own normal force slope $C_{N\alpha,i}$, acting at its own position $x_i$. The total CP is their weighted average, exactly like a CG but with forces instead of masses:</p>
$$x_{CP} = \frac{\sum C_{N\alpha,i} \, x_i}{\sum C_{N\alpha,i}}$$

<h3>Nose cone</h3>
<p>Slender body theory gives a remarkably simple result. For any nose shape,</p>
$$C_{N\alpha,\text{nose}} = 2$$
<p>Only the position depends on the shape: $x = 0.666 L$ for a cone, $0.466 L$ for an ogive, and $0.5 L$ for a parabola.</p>

<h3>Body tube</h3>
<p>A straight tube contributes nothing at small angles of attack, because its cross-section doesn't change.</p>

<h3>Transitions</h3>
<p>Where the diameter changes from $d_1$ to $d_2$ there is a contribution, relative to the reference diameter $d$:</p>
$$C_{N\alpha,\text{tr}} = 2 \left[ \left( \frac{d_2}{d} \right)^2 - \left( \frac{d_1}{d} \right)^2 \right]$$
<p>A widening shoulder is positive. A boat tail is <strong>negative</strong>, so it pulls the CP forward and reduces stability, even though it also cuts drag.</p>

<h3>Fins</h3>
<p>For $N$ trapezoidal fins of span $s$ on a body of radius $R$, with $\ell$ the length of the mid-chord line,</p>
$$C_{N\alpha,\text{fins}} = \left( 1 + \frac{R}{s + R} \right) \frac{4 N (s / d)^2}{1 + \sqrt{1 + \left( \frac{2 \ell}{c_r + c_t} \right)^2}}$$
<p>The first bracket is the <strong>interference factor</strong>: air deflected by the body makes the fins work harder. Notice that span is squared and chord isn't, so height is what counts.</p>
<p>The fins' center of pressure, with sweep distance $x_r$ and the root starting at $x_f$, is</p>
$$x = x_f + \frac{x_r}{3} \cdot \frac{c_r + 2 c_t}{c_r + c_t} + \frac{1}{6} \left( c_r + c_t - \frac{c_r c_t}{c_r + c_t} \right)$$

${example("First Flight, start to finish", T`
<p><strong>Nose:</strong> an ogive 70 mm long. $C_{N\alpha} = 2$ at $0.466 \times 70 = 32.6$ mm.</p>
<p><strong>Fins:</strong> $N = 3$, $c_r = 50$, $c_t = 35$, $s = 40$, and $x_r = 25$ mm, on a body with $d = 24.8$ and $R = 12.4$ mm. The root starts at $x_f = 320$ mm. The mid-chord line has length</p>
$$\ell = \sqrt{40^2 + (25 + 17.5 - 25)^2} = 43.7 \text{ mm}$$
$$C_{N\alpha,\text{fins}} = \left( 1 + \frac{12.4}{52.4} \right) \times \frac{12 \times (40 / 24.8)^2}{1 + \sqrt{1 + (87.3 / 85)^2}} = 15.9$$
$$x = 320 + 11.8 + 10.7 = 342.5 \text{ mm}$$
<p><strong>Total:</strong></p>
$$x_{CP} = \frac{2 \times 32.6 + 15.9 \times 342.5}{2 + 15.9} = 308 \text{ mm}$$
<p>That matches the CP marker in the simulator. The fins provide almost 90% of the normal force.</p>`)}

<h3>What the method assumes</h3>
<ul>
  <li><strong>Small angles of attack</strong>, below about 10°. At larger angles the body tube does produce lift, and the CP moves forward. A long rocket in a strong crosswind can lose much of its margin this way.</li>
  <li><strong>Subsonic flow.</strong> Near and above Mach 1 the CP moves, and other methods are needed.</li>
  <li><strong>A slender, rigid, symmetrical rocket</strong> with thin, flat fins.</li>
</ul>
<p>These are the reasons to want a margin of at least 1 caliber, instead of just above zero. The margin covers both the wind and the errors in the method.</p>

<h3>How much margin for a long rocket?</h3>
<p>Calibers can mislead for very long, thin rockets. Many fliers also check the margin as a fraction of total length:</p>
$$\frac{x_{CP} - x_{CG}}{L} \ge 0.08 \text{ to } 0.10$$
<p>The First Flight rocket on a C6 has $41 / 370 = 11\%$, so it passes both tests.</p>

${check("keep everything else the same and use 4 fins instead of 3. Where does the CP move?", T`<p>$C_{N\alpha,\text{fins}}$ becomes $15.9 \times 4/3 = 21.2$. Then $x_{CP} = (65 + 21.2 \times 342.5) / 23.2 = 316$ mm. The CP moves back only 8 mm, because it can never go past the fins' own center of pressure. The fourth fin also adds mass at the tail and more drag.</p>`)}
`
      }
    ],
    quiz: {
      passPercent: 70,
      questions: [
        { q: "A motor averages 20 N. What's the heaviest launch mass that keeps a 5:1 thrust-to-weight ratio?", options: ["About 0.2 kg", "About 0.4 kg", "About 2 kg", "About 4 kg"], answer: 1, explain: "m = T / 5g = 20 / 49 = 0.41 kg." },
        { q: "Two rockets have the same shape, but one is twice as heavy. Which coasts better from the same burnout speed?", options: ["The lighter one", "The heavier one", "They're identical", "It depends on the motor"], answer: 1, explain: "Its ballistic coefficient m/(C_D A) is higher, so drag slows it less. It may burn out slower, though, which is why there's an optimum mass." },
        { q: "Which single change lowers a rocket's drag the most?", options: ["Making the body 20% narrower", "Painting it a lighter color", "Moving the parachute forward", "Using a longer delay"], answer: 0, explain: "Frontal area scales with diameter squared, so a 20% narrower body has 36% less area. The other changes don't affect drag." },
        { q: "What does a boat tail do?", options: ["Raises drag and moves the CP back", "Lowers base drag but moves the CP forward", "Lowers base drag and moves the CP back", "Has no effect below Mach 1"], answer: 1, explain: "It shrinks the blunt base, but its normal force is negative, which shifts the CP toward the nose." },
        { q: "In the Barrowman method, what is the normal force slope of a nose cone?", options: ["It depends on its length", "0.466", "2, for any shape", "Zero"], answer: 2, explain: "Every nose shape gives 2. Only the point where the force acts depends on the shape." },
        { q: "You double the fin span and change nothing else. In the Barrowman equation, what does the (s/d)² term do?", options: ["Stays the same", "Doubles", "Quadruples", "Halves"], answer: 2, explain: "It's squared, so it quadruples. The overall increase is smaller, because the mid-chord length in the denominator grows too." },
        { q: "You halve the time step of a simulation that uses Euler's method. What happens to the error?", options: ["Roughly halves", "Roughly quarters", "Stays the same", "Doubles"], answer: 0, explain: "Euler's method is first order: its error is proportional to the step size. The midpoint method would cut the error by four." },
        { q: "Why aim for at least 1 caliber of margin when anything above zero is stable in theory?", options: ["It makes the rocket fly faster", "It covers errors in the CP estimate and its shift at higher angles of attack", "It lowers drag", "It's only needed for high-power rockets"], answer: 1, explain: "The Barrowman method assumes small angles of attack. In a crosswind the CP moves forward, and the margin absorbs that." }
      ]
    }
  };

  window.RC_LESSONS = { fundamentals, "design-sim": design };
})();
