// Cheat sheets: the common formulas for each course, shown at #/cheats/:module.
// module id -> sections of [heading, formulas], each formula being [name, equation, note].
// A list of equations puts each on its own line. Equations use the LaTeX subset in math.js. Units are SI unless a note says otherwise.

(function () {
  "use strict";
  const t = String.raw;

  // Formulas that belong on more than one sheet
  const RHO = t`$\rho$ is air density, 1.225 kg/m³ at sea level.`;
  const dragForce = ["Drag", t`D = \frac{1}{2} \rho v^2 C_D A`, t`$A$ is the frontal area. ${RHO}`];
  const energy = ["Landing energy", t`E_k = \frac{1}{2} m v^2`, t`$m$ is the mass of each separate piece, and $v$ is its landing speed.`];
  const drift = ["Wind drift", t`x \approx \frac{w h}{v_d}`, t`$w$ is wind speed, $h$ is the height where the parachute opens, and $v_d$ is descent speed.`];
  const railSpeed = ["Speed leaving the rod or rail", t`v_\text{exit} = \sqrt{2 a L}`, t`$a$ is the acceleration at liftoff and $L$ is the guided length. Aim for at least 13 to 15 m/s.`];
  const chuteSize = ["Parachute diameter", t`D_p = \sqrt{ \frac{8 m g}{\pi \rho C_D v^2} }`, t`For a landing speed of $v$. Use $C_D \approx 0.75$ to 0.8 for a flat parachute and up to about 2.2 for a toroidal one.`];
  const maxMass = ["Heaviest safe liftoff mass", t`m_\text{max} = \frac{\bar{T}}{5 g}`, t`Keeps thrust-to-weight at 5:1 or better. $\bar{T}$ is average thrust.`];
  const powder = ["Black powder charge", t`m_{bp} = \frac{P V}{R_g T_g} \approx \frac{P V}{219000}`, t`In kg, with $P$ in Pa and $V$ in m³. Typical $P$ is 55 to 100 kPa. Always ground test.`];
  const coast = ["Coast time to apogee", t`t_c = \frac{v_t}{g} \arctan \left( \frac{v_b}{v_t} \right) \quad \text{with} \quad v_t = \sqrt{ \frac{2 m g}{\rho C_D A} }`, t`$v_b$ is burnout speed and $v_t$ is the speed where drag equals weight. Pick the ejection delay closest to $t_c$.`];
  const flutter = ["Fin flutter speed", t`v_f = a \sqrt{ \frac{G}{ \frac{1.337 \, AR^3 P (\lambda + 1)}{2 (AR + 2) (t / c_r)^3} } }`, t`$a$ is the speed of sound, $G$ the fin's shear modulus, $P$ the air pressure, $t$ the fin thickness. An estimate, so stay well below it.`];
  const hoop = ["Hoop stress", t`\sigma = \frac{P d}{2 t}`, t`For a thin tube with inside pressure $P$, diameter $d$, and wall thickness $t$. Keep it below the material's strength divided by your safety factor.`];
  const idealDv = ["Rocket equation", t`\Delta v = v_e \ln \left( \frac{m_0}{m_f} \right)`, t`$m_0$ is the mass at ignition and $m_f$ is the mass at burnout. Ignores drag and gravity.`];
  const maxQ = ["Dynamic pressure", t`q = \frac{1}{2} \rho v^2`, t`Its peak, called max q, is when the airframe is loaded hardest.`];
  const impulse = ["Total impulse", t`I_t = \int_0^{t_b} T(t) \, dt = \bar{T} t_b`, t`$\bar{T}$ is average thrust and $t_b$ is burn time. In N·s.`];
  const fromTest = ["Specific impulse", t`I_{sp} = \frac{I_t}{m_p g} = \frac{v_e}{g}`, t`$m_p$ is propellant mass. In seconds.`];
  const descent = ["Descent time with two parachutes", t`t = \frac{h_a - h_m}{v_d} + \frac{h_m}{v_m}`, t`$h_a$ is apogee, $h_m$ is where the main opens, and $v_d$ and $v_m$ are the drogue and main descent speeds.`];
  const margin = ["Static margin", t`\text{margin} = \frac{x_{CP} - x_{CG}}{d}`, t`In calibers, measured from the nose tip. Aim for 1 to 2. $d$ is body diameter.`];

  const pins = ["Most shear pins you can use", t`n \le \frac{P A}{SF \cdot F_s}`, t`$P$ is the ejection pressure, $A$ the bulkhead area, and $F_s$ the force that breaks one pin. Round down.`];
  const density = ["Air density with altitude", t`\rho = 1.225 \left( 1 - 2.256 \times 10^{-5} h \right)^{4.256}`, t`In kg/m³, with $h$ in meters above sea level, up to 11 km.`];
  const heating = ["Stagnation temperature", t`T_0 = T \left( 1 + 0.2 M^2 \right)`, t`How hot the air gets at the nose tip, in kelvin. $T$ is the outside air temperature.`];
  const pathLoss = ["Radio path loss", t`L_p = 20 \log d + 20 \log f + 32.4`, t`In dB, with $d$ in km and $f$ in MHz. Uses log base 10.`];
  const layers = ["Drift through layers of wind", t`x = \sum \frac{w_i \, \Delta h_i}{v_i}`, t`For each layer of air: wind speed, thickness, and descent speed. Use winds-aloft data.`];
  const stagesDv = ["Total delta-v", t`\Delta v = \sum v_{e,i} \ln \left( \frac{m_{0,i}}{m_{f,i}} \right)`, t`Each stage's masses include every stage above it. Ignores drag and gravity.`];
  const tilt = ["Vertical speed when tilted", t`v_z = v \cos \theta`, t`$\theta$ is the angle from vertical. A lockout should stop ignition if it's too large.`];
  const dragSep = ["When drag separates the stages", t`\frac{D_b}{m_b} \gt \frac{D_u}{m_u}`, t`After burnout, the booster has to slow down faster than the upper stage. Otherwise, push them apart.`];
  const ballast = ["Ballast to add", t`\Delta m \approx \frac{h_t - h}{\Delta h / \Delta m}`, t`$h_t$ is the target altitude. Get the slope on the bottom from two simulations with slightly different masses. It's negative.`];
  const trackPower = ["Received power", t`P_r = P_t + G_t + G_r - L_p`, t`In dBm and dBi. Keep it at least 10 dB above what the receiver needs.`];

  window.RC_CHEATS = {
    fundamentals: [
      ["Forces and motion", [
        ["Thrust", t`T = \dot{m} v_e + (p_e - p_a) A_e`, t`$\dot{m}$ is propellant flow, $v_e$ exhaust speed, $p_e$ and $p_a$ the exit and outside pressures, $A_e$ the nozzle exit area.`],
        dragForce,
        ["Acceleration at liftoff", t`a_0 = g \left( \frac{T}{W} - 1 \right)`, t`$T / W$ is thrust-to-weight. Aim for 5 or more.`],
        idealDv
      ]],
      ["Shape", [
        ["Frontal area", t`A = \frac{\pi d^2}{4}`, t`$d$ is the widest body diameter.`],
        ["Fin area, aspect ratio, taper", t`S = \frac{c_r + c_t}{2} s \quad AR = \frac{s^2}{S} \quad \lambda = \frac{c_t}{c_r}`, t`$c_r$ is the root chord, $c_t$ the tip chord, $s$ the fin's height from the body.`]
      ]],
      ["Stability", [
        ["Center of gravity", t`x_{CG} = \frac{\sum m_i x_i}{\sum m_i}`, t`Each part's mass times its distance from the nose tip, added up, over the total mass.`],
        margin,
        ["Angle of attack in wind", t`\alpha = \arctan \left( \frac{w}{v} \right)`, t`$w$ is wind speed and $v$ is the rocket's speed.`]
      ]],
      ["Motors", [
        impulse,
        ["Top of a motor class", t`I_\text{max} = 2.5 \times 2^{n-1} \text{ N·s}`, t`$n$ is the letter's place in the alphabet: A is 1, B is 2, C is 3. Each class doubles the one before.`],
        fromTest,
        railSpeed,
        coast
      ]],
      ["Coming down", [chuteSize, energy, drift]]
    ],

    "design-sim": [
      ["Sizing", [
        maxMass,
        ["Ballistic coefficient", t`B = \frac{m}{C_D A}`, t`Higher means it coasts farther. In kg/m².`],
        ["Sensitivity", t`S = \frac{\Delta h / h}{\Delta x / x}`, t`Percent change in altitude for each percent change in an input $x$.`]
      ]],
      ["Drag coefficient", [
        ["Reynolds number", t`Re = \frac{v L}{\nu}`, t`$L$ is the rocket's length, and $\nu \approx 1.5 \times 10^{-5}$ m²/s for air.`],
        ["Skin friction", t`C_f = \frac{1}{(1.5 \ln Re - 5.6)^2}`, t`For a smooth surface with turbulent flow.`],
        ["Base drag", t`C_{D,\text{base}} \approx 0.12 + 0.13 M^2`, t`Below Mach 1. $M$ is Mach number.`]
      ]],
      ["Altitude by hand", [
        ["Drag constant", t`k = \frac{1}{2} \rho C_D A`, t`In kg/m. Used in the four formulas below.`],
        ["Speed limit and time scale", t`v_T = \sqrt{ \frac{T - mg}{k} } \quad \tau = \frac{m}{\sqrt{k (T - mg)}}`, t`Use average thrust and the average mass during the burn.`],
        ["Burnout speed", t`v_b = v_T \tanh \left( \frac{t_b}{\tau} \right)`, t`$t_b$ is burn time.`],
        ["Burnout height", t`h_b = \frac{m}{k} \ln \left[ \cosh \left( \frac{t_b}{\tau} \right) \right]`, t`Height gained while the motor burns.`],
        ["Coast height", t`h_c = \frac{m_f}{2k} \ln \left( 1 + \frac{k v_b^2}{m_f g} \right)`, t`Apogee is $h_b + h_c$. $m_f$ is the mass after burnout.`]
      ]],
      ["Simulating", [
        ["One time step", t`v_{n+1} = v_n + a \, \Delta t \quad h_{n+1} = h_n + v_{n+1} \, \Delta t`, t`Work out $a$ from thrust, drag, and weight at the start of each step.`],
        ["Air density", t`\rho = \frac{P}{R T}`, t`$R = 287$ J/(kg·K), $P$ in Pa, $T$ in kelvin.`]
      ]],
      ["Barrowman stability", [
        ["Center of pressure", t`x_{CP} = \frac{\sum C_{N\alpha,i} \, x_i}{\sum C_{N\alpha,i}}`, t`Add up the nose, transitions, and fins.`],
        ["Nose cone", t`C_{N\alpha,\text{nose}} = 2`, t`Acts at about $0.466 L$ from the tip for an ogive and $0.667 L$ for a cone.`],
        ["Transition", t`C_{N\alpha,\text{tr}} = 2 \left[ \left( \frac{d_2}{d} \right)^2 - \left( \frac{d_1}{d} \right)^2 \right]`, t`$d_1$ is the front diameter, $d_2$ the rear, and $d$ the diameter at the nose's base.`],
        ["Fins", t`C_{N\alpha,\text{fins}} = \left( 1 + \frac{R}{s + R} \right) \frac{4 N (s / d)^2}{1 + \sqrt{1 + \left( \frac{2 \ell}{c_r + c_t} \right)^2}}`, t`$N$ is the number of fins, $R$ the body radius, and $\ell$ the length of the line joining the middles of the root and tip chords.`],
        ["Where the fins act", t`x = x_f + \frac{x_r}{3} \cdot \frac{c_r + 2 c_t}{c_r + c_t} + \frac{1}{6} \left( c_r + c_t - \frac{c_r c_t}{c_r + c_t} \right)`, t`$x_f$ is where the root chord starts, and $x_r$ is how far back the tip's front edge is swept.`],
        margin
      ]]
    ],

    recovery: [
      ["Parachutes", [
        ["Descent speed", t`v = \sqrt{ \frac{2 m g}{\rho C_D S} }`, t`$S$ is the parachute's area. ${RHO}`],
        chuteSize,
        ["Opening shock", t`F \approx C_x \cdot \frac{1}{2} \rho v^2 C_D S`, t`$v$ is the speed when it opens. $C_x$ is about 1.8 at worst for a flat parachute that opens all at once.`],
        energy
      ]],
      ["Ejection charges", [
        powder,
        ["The same in inches", t`m_{bp} \approx 0.006 \, D^2 L`, t`In grams for about 15 psi, with tube diameter $D$ and compartment length $L$ in inches.`],
        ["Push on the bulkhead", t`F = P \frac{\pi d^2}{4}`, t`$P$ is the ejection pressure and $d$ the tube's inside diameter.`],
        ["Most shear pins you can use", t`n \le \frac{P A}{SF \cdot F_s}`, t`$F_s$ is the force that breaks one pin and $SF$ a safety factor, such as 1.5 to 2. Round down.`]
      ]],
      ["Dual deployment", [
        descent,
        ["Total drift", t`x \approx w \, t`, t`$w$ is average wind speed and $t$ the whole descent time.`]
      ]]
    ],

    propulsion: [
      ["Performance", [
        ["Thrust", t`T = \dot{m} v_e + (p_e - p_a) A_e = C_F \, p_c A_t`, t`$C_F$ is the thrust coefficient, $p_c$ the chamber pressure, and $A_t$ the throat area.`],
        ["Specific impulse", t`I_{sp} = \frac{T}{\dot{m} g} = \frac{c^* C_F}{g}`, t`In seconds. $c^*$ rates the propellant and $C_F$ rates the nozzle.`],
        idealDv,
        ["Propellant mass fraction", t`\zeta = \frac{m_p}{m_p + m_i}`, t`$m_i$ is the mass of the motor without propellant.`]
      ]],
      ["Combustion", [
        ["Characteristic velocity, measured", t`c^* = \frac{p_c A_t}{\dot{m}}`, t`In m/s.`],
        ["Characteristic velocity, ideal", t`c^* = \sqrt{ \frac{R_u T_c}{\gamma M_w} } \left( \frac{\gamma + 1}{2} \right)^{ \frac{\gamma + 1}{2 (\gamma - 1)} }`, t`$R_u = 8.314$ J/(mol·K), $T_c$ is the flame temperature, $M_w$ the exhaust's molar mass in kg/mol, $\gamma$ its heat capacity ratio.`],
        ["Exhaust velocity", t`v_e = \sqrt{ \frac{2 \gamma}{\gamma - 1} \cdot \frac{R_u T_c}{M_w} \left[ 1 - \left( \frac{p_e}{p_c} \right)^{ \frac{\gamma - 1}{\gamma} } \right] }`, t`Hot, light exhaust is fastest.`],
        ["Mixture ratio", t`O/F = \frac{\dot{m}_o}{\dot{m}_f}`, t`Oxidizer flow over fuel flow, by mass.`]
      ]],
      ["Nozzles", [
        ["Pressure at the throat", t`\frac{p_t}{p_c} = \left( \frac{2}{\gamma + 1} \right)^{ \frac{\gamma}{\gamma - 1} }`, t`About 0.55 to 0.58 for rocket exhaust.`],
        ["Expansion ratio", t`\frac{A_e}{A_t} = \frac{1}{M} \left[ \frac{2}{\gamma + 1} \left( 1 + \frac{\gamma - 1}{2} M^2 \right) \right]^{ \frac{\gamma + 1}{2 (\gamma - 1)} }`, t`$M$ is the Mach number at the exit. Thrust is highest when $p_e = p_a$.`],
        ["Exit pressure", t`\frac{p_e}{p_c} = \left( 1 + \frac{\gamma - 1}{2} M^2 \right)^{ -\frac{\gamma}{\gamma - 1} }`, t`Use the exit Mach number from the expansion ratio.`],
        ["Cone nozzle loss", t`\eta = \frac{1 + \cos \theta}{2}`, t`$\theta$ is the cone's half angle. At 15° it's 0.983.`]
      ]]
    ],

    solids: [
      ["Burning", [
        ["Burn rate", t`r = a P_c^n`, t`$a$ and $n$ are measured for each propellant. Check their units before using them. Keep $n$ well below 1.`],
        ["Effect of temperature", t`a = a_0 e^{ \sigma_p (T - T_0) }`, t`Hot propellant burns faster. $\sigma_p$ is often 0.001 to 0.005 per °C.`],
        ["Gas produced", t`\dot{m} = \rho_p A_b r`, t`$\rho_p$ is propellant density and $A_b$ the burning area.`]
      ]],
      ["Chamber pressure", [
        ["Burning area to throat ratio", t`K_n = \frac{A_b}{A_t}`, t`It changes as the grain burns. Design for its peak.`],
        ["Steady chamber pressure", t`P_c = \left( K_n \, a \, \rho_p \, c^* \right)^{ \frac{1}{1 - n} }`, t`In Pa, with $a$ in m/s per Pa$^n$.`],
        hoop
      ]],
      ["BATES grains", [
        ["Burning area", t`A_b = N \pi \left[ \frac{D^2 - d^2}{2} + d L \right]`, t`$N$ grains of outside diameter $D$, core $d$, and length $L$, burning on the core and both ends.`],
        ["After burning a depth x", t`d \to d + 2x \quad L \to L - 2x`, t`Put these into the burning area to draw $K_n$ over time.`],
        ["Length for a level thrust curve", t`L \approx \frac{3D + d}{2}`, t`Makes the burning area the same at the start and end.`],
        ["Burn time", t`t_b \approx \frac{D - d}{2 r}`, t`The web thickness over the average burn rate.`],
        ["Port to throat ratio", t`\frac{A_p}{A_t} = \left( \frac{d}{d_t} \right)^2`, t`$d_t$ is the throat diameter. Stay above about 2 to limit erosive burning.`]
      ]],
      ["Static test data", [
        impulse,
        fromTest,
        ["Characteristic velocity", t`c^* = \frac{A_t}{m_p} \int_0^{t_b} P_c \, dt`, t`Compare it with the ideal value to get combustion efficiency.`],
        ["Thrust coefficient", t`C_F = \frac{T}{P_c A_t}`, t`Usually 1.2 to 1.6 at sea level.`]
      ]]
    ],

    hybrids: [
      ["Fuel regression", [
        ["Regression rate", t`\dot{r} = a G_o^n`, t`$a$ and $n$ are measured for each fuel and oxidizer. $n$ is usually 0.5 to 0.8.`],
        ["Oxidizer flux", t`G_o = \frac{\dot{m}_o}{\pi R^2}`, t`$R$ is the port radius. In kg/(m²·s). It falls as the port opens up.`],
        ["Port radius over time", t`R(t) = \left[ R_0^{2n+1} + a (2n + 1) \left( \frac{\dot{m}_o}{\pi} \right)^n t \right]^{ \frac{1}{2n + 1} }`, t`For one round port with steady oxidizer flow and $a$ in SI units.`],
        ["Fuel flow", t`\dot{m}_f = 2 \pi R L \rho_f \dot{r}`, t`$L$ is grain length and $\rho_f$ fuel density.`],
        ["Mixture ratio", t`O/F = \frac{\dot{m}_o}{\dot{m}_f}`, t`It shifts during the burn, so aim for the best value at the middle.`]
      ]],
      ["Chamber", [
        ["Chamber pressure", t`P_c = \frac{(\dot{m}_o + \dot{m}_f) c^*}{A_t}`, t`$c^*$ depends on the mixture ratio.`],
        ["Thrust", t`T = C_F P_c A_t`, t`$C_F$ is the thrust coefficient and $A_t$ the throat area.`]
      ]],
      ["Injector and tank", [
        ["Injector flow", t`\dot{m}_o = C_d N A_h \sqrt{2 \rho_o \Delta P}`, t`$N$ holes of area $A_h$, with $C_d$ about 0.6 to 0.8. Nitrous oxide can boil in the holes, which makes the real flow lower.`],
        ["Injector pressure drop", t`\Delta P \ge 0.2 P_c`, t`A rule of thumb that helps keep combustion stable.`],
        ["Oxidizer in the tank", t`m_o = V \left[ (1 - u) \rho_l + u \rho_v \right]`, t`$u$ is the fraction of the tank left as vapor. $\rho_l$ and $\rho_v$ are the liquid and vapor densities.`],
        ["Nitrous oxide at 20 °C", t`P \approx 5.1 \text{ MPa} \quad \rho_l \approx 785 \text{ kg/m³}`, t`Pressure climbs fast with temperature. Above 36.4 °C there's no separate liquid.`],
        hoop
      ]]
    ],

    aero: [
      ["Mach number and heating", [
        ["Speed of sound", t`a = \sqrt{\gamma R T} \quad M = \frac{v}{a}`, t`$\gamma = 1.4$ and $R = 287$ J/(kg·K) for air. $a$ is 340 m/s at 15 °C.`],
        ["Dynamic pressure", t`q = \frac{1}{2} \rho v^2 = \frac{\gamma}{2} p M^2`, t`$p$ is the air pressure at that altitude.`],
        ["Stagnation temperature", t`T_0 = T \left( 1 + \frac{\gamma - 1}{2} M^2 \right)`, t`The air temperature at the nose tip, in kelvin.`],
        ["Skin temperature limit", t`T_r = T \left( 1 + 0.89 \cdot \frac{\gamma - 1}{2} M^2 \right)`, t`The hottest the surface can get behind turbulent air flow.`]
      ]],
      ["Drag and lift near Mach 1", [
        ["Below Mach 1", t`C = \frac{C_0}{\sqrt{1 - M^2}}`, t`Corrects a low-speed pressure or lift coefficient $C_0$. Good to about Mach 0.7.`],
        ["Thin fin above Mach 1", t`C_{L\alpha} = \frac{4}{\sqrt{M^2 - 1}}`, t`Per radian, ignoring tip losses. Fins lose lift as speed rises, so check the margin at top speed.`],
        ["Fin wave drag", t`C_D = \frac{4 (t / c)^2}{\sqrt{M^2 - 1}}`, t`For a double-wedge fin, based on fin area. $t / c$ is thickness over chord.`],
        ["Base drag above Mach 1", t`C_{D,\text{base}} \approx \frac{0.25}{M}`, t`Based on base area, with the motor off.`]
      ]],
      ["Shock waves", [
        ["Mach cone angle", t`\mu = \arcsin \left( \frac{1}{M} \right)`, t`30° at Mach 2.`],
        ["Mach number after a normal shock", t`M_2^2 = \frac{1 + \frac{\gamma - 1}{2} M_1^2}{\gamma M_1^2 - \frac{\gamma - 1}{2}}`, t`Always below 1.`],
        ["Pressure jump", t`\frac{p_2}{p_1} = 1 + \frac{2 \gamma}{\gamma + 1} (M_1^2 - 1)`, t`Across a normal shock.`],
        ["Density jump", t`\frac{\rho_2}{\rho_1} = \frac{(\gamma + 1) M_1^2}{(\gamma - 1) M_1^2 + 2}`, t`Across a normal shock. Never more than 6 for air.`],
        ["Angled shock", t`\tan \theta = \frac{2}{\tan \beta} \cdot \frac{M^2 \sin^2 \beta - 1}{M^2 (\gamma + \cos 2 \beta) + 2}`, t`$\theta$ is how far the surface turns the air, and $\beta$ is the shock's angle.`]
      ]],
      ["Fin flutter", [flutter]]
    ],

    avionics: [
      ["Barometric altitude", [
        ["Altitude from pressure", t`h = 44330 \left[ 1 - \left( \frac{p}{p_0} \right)^{0.1903} \right]`, t`In meters, for a standard day. $p_0$ is the pressure at the pad.`],
        ["Temperature correction", t`h_\text{true} \approx h \frac{T}{T_\text{std}}`, t`Both are average air temperatures in kelvin. Hot days make altimeters read low.`],
        ["Pressure noise to altitude noise", t`\Delta h \approx \frac{\Delta p}{\rho g}`, t`About 8.3 m for each hPa at sea level.`],
        ["Static port diameter", t`d = 6.4 \sqrt{ \frac{V}{1.64 \, n} }`, t`In mm, for $n$ equal holes and a bay volume $V$ in liters. Comes from the rule of one ¼ inch hole per 100 in³.`]
      ]],
      ["Accelerometers", [
        ["Speed and altitude", t`v = \int (a_m - g) \, dt \quad h = \int v \, dt`, t`For a vertical flight. $a_m$ is the sensor reading, which is $g$ when sitting on the pad.`],
        ["Error from a constant offset", t`\Delta v = b t \quad \Delta h = \frac{1}{2} b t^2`, t`$b$ is the sensor's offset. Altitude error grows with time squared.`],
        ["Sensor resolution", t`\Delta = \frac{\text{range}}{2^N}`, t`$N$ is the number of bits. Range is the full span, so ±16 g is 32 g.`]
      ]],
      ["Filtering", [
        ["Low-pass filter", t`y_n = \alpha x_n + (1 - \alpha) y_{n-1} \quad \alpha = \frac{\Delta t}{\tau + \Delta t}`, t`Smaller $\alpha$ is smoother but lags more.`],
        ["Cutoff frequency", t`f_c = \frac{1}{2 \pi \tau}`, t`Faster changes than this get smoothed away.`],
        ["Sample rate", t`f_s \gt 2 f_\text{max}`, t`The least needed to capture a signal at $f_\text{max}$. Use 5 to 10 times it in practice.`],
        ["Averaging", t`\sigma_\text{avg} = \frac{\sigma}{\sqrt{n}}`, t`Averaging $n$ independent readings cuts random noise.`],
        ["Kalman filter update", [t`K = \frac{P}{P + R}`, t`\hat{x} \to \hat{x} + K (z - \hat{x}) \quad P \to (1 - K) P`], t`For one value. $P$ is the estimate's variance, $R$ the sensor's, and $z$ the new reading.`]
      ]],
      ["Power", [
        ["Battery life", t`t = \frac{C}{I}`, t`$C$ in mAh and $I$ in mA gives hours. Plan for long waits on the pad.`]
      ]]
    ],

    level1: [
      ["Picking a motor", [
        ["Level 1 motors", t`160 \lt I_t \le 640 \text{ N·s}`, t`H goes up to 320 N·s and I goes up to 640 N·s.`],
        maxMass,
        railSpeed,
        coast
      ]],
      ["Quick altitude check", [
        ["Burnout speed", t`v_b \approx \frac{I_t}{m} - g t_b`, t`Ignores drag, so the real speed is lower. $m$ is the average mass during the burn.`],
        ["Highest possible apogee", t`h \approx \frac{1}{2} v_b t_b + \frac{v_b^2}{2 g}`, t`Also ignores drag. Simulate it to get a real number for the waiver.`]
      ]],
      ["Balance and strength", [
        margin,
        ["Nose weight needed", t`m_a = m \frac{x_{CG} - x_\text{new}}{x_\text{new} - x_a}`, t`Moves the CG from $x_{CG}$ to $x_\text{new}$ with weight added at $x_a$. All measured from the nose tip.`],
        ["Stress in the motor mount glue", t`\tau = \frac{T_\text{max}}{\pi d L}`, t`$d$ is the motor tube's outside diameter and $L$ the total glued length across all the rings.`]
      ]],
      ["Recovery", [chuteSize, energy, drift]]
    ],

    level2: [
      ["Motors", [
        ["Level 2 motors", t`640 \lt I_t \le 5120 \text{ N·s}`, t`J goes up to 1,280, K up to 2,560, and L up to 5,120 N·s.`],
        impulse,
        ["Cluster or stages", t`I_\text{total} = I_1 + I_2 + I_3`, t`Add up every motor to find the rocket's total impulse.`],
        maxMass
      ]],
      ["Flight", [
        ["Burnout speed", t`v_b \approx v_e \ln \left( \frac{m_0}{m_f} \right) - g t_b`, t`Ignores drag, so the real speed is lower.`],
        ["Air density with altitude", t`\rho = 1.225 \left( 1 - 2.256 \times 10^{-5} h \right)^{4.256}`, t`In kg/m³, with $h$ in meters above sea level, up to 11 km.`],
        maxQ,
        flutter
      ]],
      ["Electronic deployment", [
        powder,
        ["Most shear pins you can use", t`n \le \frac{P A}{SF \cdot F_s}`, t`$F_s$ is the force that breaks one pin. Round down.`],
        descent,
        ["Altitude from pressure", t`h = 44330 \left[ 1 - \left( \frac{p}{p_0} \right)^{0.1903} \right]`, t`In meters. $p_0$ is the pressure at the pad.`],
        energy
      ]]
    ],

    composites: [
      ["Laminates", [
        ["Stiffness along the fibers", t`E_1 = V_f E_f + (1 - V_f) E_m`, t`$V_f$ is the fraction of volume that's fiber. $E_f$ and $E_m$ are the fiber and resin stiffness.`],
        ["Stiffness across the fibers", t`\frac{1}{E_2} = \frac{V_f}{E_f} + \frac{1 - V_f}{E_m}`, t`Much lower, so angle some layers.`],
        ["Fiber volume from weight", t`V_f = \frac{w_f / \rho_f}{w_f / \rho_f + w_m / \rho_m}`, t`$w_f$ and $w_m$ are the weights of fiber and resin. Hand layups reach about 0.4 to 0.5.`],
        ["Laminate thickness", t`t = \frac{n W}{\rho_f V_f}`, t`$n$ layers of cloth with areal weight $W$ in kg/m².`]
      ]],
      ["Airframe loads", [
        ["Compression", t`\sigma = \frac{F}{\pi d t}`, t`For a thin tube of diameter $d$ and wall $t$. $F$ is the thrust and drag passing through it.`],
        ["Bending", t`\sigma = \frac{M d}{2 I} \quad I \approx \frac{\pi d^3 t}{8}`, t`$M$ is the bending moment, highest near max q in a gust.`],
        ["Long tube buckling", t`F_{cr} = \frac{\pi^2 E I}{(K L)^2}`, t`$K = 1$ for ends that can pivot and $K = 2$ for one fixed end and one free end.`],
        ["Wall buckling", t`\sigma_{cr} \approx 0.6 \, k \frac{E t}{R}`, t`$k$ is 0.2 to 0.5 to allow for flaws. For a material equally stiff in every direction.`],
        hoop
      ]],
      ["Joints and fins", [
        ["Glued overlap", t`\tau = \frac{F}{b L}`, t`$b$ is the joint's width, or the tube's circumference, and $L$ is the overlap.`],
        ["Screws in shear", t`\tau = \frac{4 F}{n \pi d^2}`, t`$n$ screws of diameter $d$.`],
        ["Bearing on the tube wall", t`\sigma = \frac{F}{n d t}`, t`The screws pressing on the edges of their holes.`],
        ["Bending at the fin root", t`\sigma = \frac{6 M}{c_r t^2}`, t`$M$ is the side force on the fin times its distance from the root. $t$ is fin thickness.`],
        ["Margin of safety", t`MS = \frac{\sigma_\text{allow}}{SF \cdot \sigma} - 1`, t`Must be above zero. $SF$ is the safety factor.`]
      ]]
    ],

    competition: [
      ["Hitting the target altitude", [
        ["Altitude error", t`e = \frac{|h - h_t|}{h_t} \times 100 \%`, t`$h_t$ is the target. Check this year's rules for how it's scored.`],
        ["Ballast to add", t`\Delta m \approx \frac{h_t - h}{\Delta h / \Delta m}`, t`Get the slope on the bottom from two simulations with slightly different masses. It's negative.`],
        ["Coast height left", t`h_c = \frac{m}{2k} \ln \left( 1 + \frac{k v^2}{m g} \right) \quad k = \frac{1}{2} \rho C_D A`, t`What airbrakes work from. Opening them raises $C_D$ and $A$.`]
      ]],
      ["Uncertainty", [
        ["Average and spread", t`\bar{x} = \frac{\sum x_i}{n} \quad \sigma = \sqrt{ \frac{\sum (x_i - \bar{x})^2}{n - 1} }`, t`For repeated tests or simulations.`],
        ["Combined uncertainty", t`\sigma_h = \sqrt{ \sum \left( \frac{\partial h}{\partial x_i} \sigma_i \right)^2 }`, t`For inputs that don't depend on each other, such as mass, drag, and impulse.`],
        ["Mass with growth allowance", t`m = m_\text{est} (1 + p)`, t`$p$ might be 0.2 early in the design and 0.05 once parts are weighed.`]
      ]],
      ["Reliability", [
        ["Everything has to work", t`R = R_1 R_2 R_3`, t`Multiply the chance that each part works.`],
        ["One backup", t`R = 1 - (1 - R_1)(1 - R_2)`, t`Only if the two can't fail for the same reason.`]
      ]],
      ["Launch operations", [
        railSpeed,
        ["Stability by length", t`\frac{x_{CP} - x_{CG}}{L} \ge 0.08 \text{ to } 0.10`, t`Better than calibers for long, thin rockets.`],
        descent,
        ["Radio path loss", t`L_p = 20 \log d + 20 \log f + 32.4`, t`In dB, with $d$ in km and $f$ in MHz. Uses log base 10.`],
        ["Received power", t`P_r = P_t + G_t + G_r - L_p`, t`In dBm and dBi. Keep it at least 10 dB above what the receiver needs.`]
      ]]
    ],

    level3: [
      ["Motor and flight", [
        ["M motors", t`5120 \lt I_t \le 10240 \text{ N·s}`, t`Level 3 covers M and above.`],
        maxMass,
        railSpeed,
        maxQ,
        flutter
      ]],
      ["Structure", [
        ["Push on a bulkhead", t`F = P \frac{\pi d^2}{4}`, t`From ejection pressure $P$ on a bulkhead of diameter $d$.`],
        ["Compression in the airframe", t`\sigma = \frac{F}{\pi d t}`, t`$F$ is largest near full thrust, just above the motor.`],
        ["Margin of safety", t`MS = \frac{\sigma_\text{allow}}{SF \cdot \sigma} - 1`, t`Must be above zero. List one for each main part in your design package.`]
      ]],
      ["Redundant recovery", [
        ["Both systems failing", t`P_\text{fail} = p_1 p_2`, t`Only if each has its own battery, altimeter, switch, and charges.`],
        powder,
        ["Pins to stop early separation", t`n \ge \frac{SF \cdot m a}{F_s}`, t`$m$ is the mass ahead of the joint, $a$ the hardest slowdown after burnout, and $F_s$ the strength of one pin.`],
        ["Peak load in the harness", t`F = v \sqrt{k m}`, t`For a stretchy harness stopping a mass $m$ moving at $v$. $k$ is its stiffness in N/m.`],
        ["Opening shock", t`F \approx C_x \cdot \frac{1}{2} \rho v^2 C_D S`, t`$C_x$ is about 1.8 at worst for a flat parachute. Slow openings are lower.`],
        descent,
        energy
      ]]
    ],

    staging: [
      ["Splitting the work", [
        stagesDv,
        ["Two identical mass ratios", t`\Delta v = 2 v_e \ln r`, t`$r$ is each stage's mass ratio. With the same motor type in both, an even split is close to the best one.`],
        ["Structural fraction", t`\varepsilon = \frac{m_s}{m_s + m_p}`, t`$m_s$ is the empty stage and $m_p$ its propellant. Lower is better.`]
      ]],
      ["Separation", [
        dragSep,
        ["Speed from a separation charge", t`\Delta v = J \left( \frac{1}{m_b} + \frac{1}{m_u} \right)`, t`How fast the stages move apart after an impulse $J$ pushes on both.`],
        ["Bending in the interstage", t`\sigma = \frac{M d}{2 I} \quad I \approx \frac{\pi d^3 t}{8}`, t`$M$ is the bending moment at the joint, $d$ its diameter, and $t$ its wall thickness.`]
      ]],
      ["Lighting the upper stage", [
        ["Speed after coasting", t`v \approx v_b - g t - \frac{D}{m} t`, t`For a short coast of $t$ seconds. Keep enough speed for the fins to work.`],
        tilt,
        ["How fast gravity tips it over", t`\frac{d\theta}{dt} = \frac{g \sin \theta}{v}`, t`In radians per second. Slow rockets tip over quickest, so short coasts stay straighter.`],
        ["Igniter current", t`I = \frac{V}{R_b + R_w + R_i}`, t`Battery, wiring, and igniter resistance. Aim for at least twice the igniter's all-fire current.`]
      ]]
    ],

    liquids: [
      ["Propellant flow", [
        ["Total flow", t`\dot{m} = \frac{T}{I_{sp} g} = \frac{p_c A_t}{c^*}`, t`$T$ is thrust, $p_c$ chamber pressure, $A_t$ throat area, and $c^*$ characteristic velocity.`],
        ["Splitting it", t`\dot{m}_f = \frac{\dot{m}}{1 + O/F} \quad \dot{m}_o = \dot{m} - \dot{m}_f`, t`$O/F$ is the mixture ratio by mass.`],
        ["Injector flow", t`\dot{m} = C_d A \sqrt{2 \rho \Delta p}`, t`For each propellant. $C_d$ is about 0.6 to 0.8. Measure it with water.`],
        ["Chamber size", t`L^* = \frac{V_c}{A_t}`, t`Chamber volume over throat area. Each propellant pair needs its own $L^*$, often 0.8 to 1.5 m.`]
      ]],
      ["Feed system", [
        ["Tank pressure", t`p_\text{tank} = p_c + \Delta p_\text{inj} + \Delta p_\text{line} + \Delta p_\text{cool}`, t`The injector drop is usually at least 20% of $p_c$.`],
        ["Pipe friction", t`\Delta p = f \frac{L}{D} \cdot \frac{1}{2} \rho v^2`, t`$f$ is the friction factor, about 0.02 for smooth pipe.`],
        ["Pump power", t`P = \frac{\dot{m} \, \Delta p}{\rho \eta}`, t`$\eta$ is pump efficiency.`],
        hoop
      ]],
      ["Cooling", [
        ["Heat into the wall", t`q = h_g (T_g - T_w)`, t`In W/m². $T_g$ is the gas temperature at the wall. Highest at the throat.`],
        ["How heating scales", t`h_g \propto \frac{p_c^{0.8}}{D_t^{0.2}}`, t`Higher pressure and smaller throats are harder to cool.`],
        ["Temperature drop through the wall", t`\Delta T = \frac{q t}{k}`, t`$t$ is wall thickness and $k$ its thermal conductivity.`],
        ["Coolant temperature rise", t`\Delta T = \frac{Q}{\dot{m}_c c_p}`, t`$Q$ is the total heat in watts. Keep the coolant below boiling.`]
      ]],
      ["Static fire", [impulse, fromTest]]
    ],

    spaceshot: [
      ["Getting there", [
        stagesDv,
        ["Gravity with altitude", t`g = g_0 \left( \frac{R_E}{R_E + h} \right)^2`, t`$R_E = 6371$ km. Gravity is still 97% as strong at 100 km.`],
        ["Coast height above the air", t`h = \frac{v^2}{2 g_0} \cdot \frac{1}{1 - \frac{v^2}{2 g_0 R_E}}`, t`Going straight up with no drag. Reaching 100 km from the ground takes 1,390 m/s before any losses.`],
        ["Air pressure with altitude", t`p \approx p_0 e^{-h / H}`, t`$H$ is about 7 to 8 km. A rough guide.`]
      ]],
      ["Heating", [
        heating,
        ["Heating at the nose tip", t`q = 1.74 \times 10^{-4} \sqrt{ \frac{\rho}{r_n} } \, v^3`, t`In W/m², with nose tip radius $r_n$ in meters. Blunter tips heat less.`]
      ]],
      ["Where it lands", [
        ["Distance from a tilted flight", t`x \approx \frac{v^2 \sin 2 \theta}{g}`, t`$\theta$ is the angle from vertical after the last burnout. Small tilts move the landing point by kilometers.`],
        layers,
        ["Landing spread", t`\sigma_x = \sqrt{ \sum \left( \frac{\partial x}{\partial p_i} \sigma_i \right)^2 }`, t`Combines independent errors such as wind, thrust, and launch angle. Use many simulations for the real answer.`]
      ]],
      ["Tracking", [pathLoss, trackPower]]
    ],

    irec10: [
      ["Targets", [
        ["Altitude and payload", t`h_t = 3048 \text{ m} \quad m_\text{payload} \ge 2 \text{ kg}`, t`10,000 ft and 4.4 lb. Check this year's rules.`],
        ["Altitude error", t`e = \frac{|h - h_t|}{h_t} \times 100 \%`, t`Keep it small for a better flight score.`],
        ballast
      ]],
      ["Liftoff and flight", [
        maxMass,
        railSpeed,
        ["Stability by length", t`\frac{x_{CP} - x_{CG}}{L} \ge 0.08 \text{ to } 0.10`, t`Better than calibers for long, thin rockets.`],
        flutter
      ]],
      ["Recovery", [powder, pins, descent, energy, drift]]
    ],

    srad: [
      ["Motor design", [
        ["Steady chamber pressure", t`P_c = \left( K_n \, a \, \rho_p \, c^* \right)^{ \frac{1}{1 - n} }`, t`For a solid motor. $K_n$ is burning area over throat area, and $a$ and $n$ come from your own burn rate tests.`],
        hoop,
        ["Push on a closure", t`F = P \frac{\pi d^2}{4}`, t`The bolts or snap ring have to hold this with a safety factor.`],
        ["Bolts in shear", t`\tau = \frac{4 F}{n \pi d_b^2}`, t`$n$ bolts of diameter $d_b$. Check the case wall around the holes too.`],
        ["Proof test", t`P_\text{test} = k P_\text{max}`, t`$P_\text{max}$ is the highest pressure you expect. $k$ is often 1.5. Use what the rules require, and test with water, not gas.`]
      ]],
      ["Test data", [
        ["Impulse from samples", t`I_t \approx \sum \frac{T_i + T_{i+1}}{2} \Delta t`, t`Adds up the area under a recorded thrust curve.`],
        fromTest,
        ["Combustion efficiency", t`\eta = \frac{c^*_\text{test}}{c^*_\text{ideal}} \quad c^*_\text{test} = \frac{A_t}{m_p} \int P_c \, dt`, t`Student motors often reach 0.85 to 0.95.`],
        ["Uncertainty of an average", t`\sigma_\text{avg} = \frac{\sigma}{\sqrt{n}}`, t`$\sigma$ is the spread across $n$ firings.`]
      ]],
      ["Hazard analysis", [
        ["Risk score", t`\text{risk} = \text{likelihood} \times \text{severity}`, t`Score each from 1 to 5, before and after your fix.`],
        ["Everything has to work", t`R = R_1 R_2 R_3`, t`Multiply the chance that each part works.`]
      ]]
    ],

    irec30: [
      ["Supersonic flight", [
        ["Altitude target", t`h_t = 9144 \text{ m}`, t`30,000 ft.`],
        ["Mach number", t`M = \frac{v}{\sqrt{\gamma R T}}`, t`$\gamma = 1.4$, $R = 287$ J/(kg·K), and $T$ is the air temperature in kelvin. Sound is slower in cold air.`],
        heating,
        maxQ,
        flutter,
        margin
      ]],
      ["High-altitude winds", [
        density,
        ["Descent speed up high", t`v = v_0 \sqrt{ \frac{\rho_0}{\rho} }`, t`$v_0$ is the speed at sea level. Parachutes fall about 60% faster at 9 km.`],
        layers,
        descent
      ]],
      ["Finding it", [pathLoss, trackPower, ["Distance to the horizon", t`d \approx 3.57 \sqrt{h}`, t`In km, with $h$ in meters. A rocket on the ground has almost no radio range, so log its last position.`]]]
    ],

    irec45: [
      ["Both motors", [
        ["Altitude target", t`h_t = 13716 \text{ m}`, t`45,000 ft.`],
        stagesDv,
        ["Total impulse", t`I_\text{total} = I_1 + I_2`, t`Counts both stages. Check it against the rules.`],
        ["Upper stage thrust-to-weight", t`\frac{T_2}{m_2 g}`, t`$m_2$ is only the upper stage. It can be lower than at liftoff, since it's already moving.`]
      ]],
      ["Staging safely", [
        dragSep,
        tilt,
        ["How fast gravity tips it over", t`\frac{d\theta}{dt} = \frac{g \sin \theta}{v}`, t`In radians per second.`],
        ["Both lockouts failing", t`P_\text{fail} = p_1 p_2`, t`Only if they don't share a sensor, battery, or computer.`]
      ]],
      ["Flight loads", [maxQ, heating, flutter]],
      ["Dispersion", [
        ["Distance from a tilted flight", t`x \approx \frac{v^2 \sin 2 \theta}{g}`, t`With no drag. $\theta$ is the angle from vertical at upper stage burnout.`],
        layers,
        ["Average and spread", t`\bar{x} = \frac{\sum x_i}{n} \quad \sigma = \sqrt{ \frac{\sum (x_i - \bar{x})^2}{n - 1} }`, t`Over many simulated flights with random winds, thrust, and tilt.`]
      ]]
    ]
  };
})();
