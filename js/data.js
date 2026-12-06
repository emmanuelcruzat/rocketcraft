// RocketCraft course content and sample community data.
// Everything the prototype shows comes from this file, so new lessons,
// quizzes and modules can be added here without touching app.js.

window.RC_DATA = {
  modules: [
    {
      id: "fundamentals",
      number: 1,
      title: "Rocketry Fundamentals",
      blurb: "How rockets fly, what they're made of, and how to pick a motor that keeps them stable.",
      level: "Beginner",
      minutes: 35,
      available: true,
      lessons: [
        {
          id: "how-rockets-fly",
          title: "How Rockets Fly",
          minutes: 10,
          summary: "Newton's laws and the four forces acting on a rocket.",
          body: `
<p>A rocket works by throwing mass out of one end very quickly. The motor burns propellant, producing hot gas that rushes out through the nozzle. Pushing that gas backward pushes the rocket forward. This is <strong>Newton's Third Law</strong>: every action has an equal and opposite reaction.</p>

<p>Unlike a jet engine, a rocket doesn't need air to push against. It carries everything it needs to burn, which is why rockets work in space.</p>

<h3>The four forces</h3>
<p>At any moment in flight, four forces act on a rocket:</p>
<ul>
  <li><strong>Thrust:</strong> the push from the motor, acting along the rocket's body.</li>
  <li><strong>Weight:</strong> gravity pulling the rocket down. Weight drops slightly during the burn as propellant is used up.</li>
  <li><strong>Drag:</strong> air resistance opposing the rocket's motion. Drag grows quickly with speed, roughly with the square of velocity.</li>
  <li><strong>Lift:</strong> a sideways force, produced mostly by the fins when the rocket tilts. On a model rocket it acts as a restoring force that keeps the nose pointed forward, not as something that holds the rocket up.</li>
</ul>

<div class="callout"><strong>Key idea:</strong> To leave the pad, thrust must be greater than weight. Experienced rocketeers aim for a <em>thrust-to-weight ratio</em> of at least 5:1 so the rocket is moving fast enough for the fins to work by the time it leaves the launch rod.</div>

<h3>The phases of a flight</h3>
<ol>
  <li><strong>Powered ascent:</strong> the motor burns and the rocket accelerates. This usually lasts only one or two seconds.</li>
  <li><strong>Coast:</strong> the motor burns out, and the rocket keeps climbing on momentum while gravity and drag slow it down.</li>
  <li><strong>Apogee:</strong> the highest point of the flight, where upward speed reaches zero.</li>
  <li><strong>Recovery:</strong> an ejection charge deploys a parachute or streamer so the rocket comes down slowly enough to fly again.</li>
</ol>
<p>Newton's Second Law (<em>F = ma</em>) ties these together: the net force on the rocket at each moment sets how fast it speeds up or slows down. A rocket simulator, like the one RocketCraft is building, does this calculation thousands of times per flight.</p>
`
        },
        {
          id: "anatomy",
          title: "Anatomy of a Model Rocket",
          minutes: 10,
          summary: "The parts of a typical model rocket and what each one does.",
          body: `
<p>Most model rockets, from a first kit to a club competition build, share the same basic parts. Knowing what each one does makes it much easier to build and fix rockets.</p>

<h3>Airframe</h3>
<ul>
  <li><strong>Nose cone:</strong> the pointed front of the rocket. Its shape reduces drag, and it often holds weight that helps with stability. Common shapes are ogive, conical, and parabolic.</li>
  <li><strong>Body tube:</strong> the main cylinder of the rocket, usually cardboard on small rockets and fiberglass or phenolic on high-power ones. Its outside diameter is called the rocket's <em>caliber</em>.</li>
  <li><strong>Fins:</strong> usually three or four, mounted at the back. They keep the rocket flying straight, much like the feathers on an arrow.</li>
</ul>

<h3>Propulsion</h3>
<ul>
  <li><strong>Motor mount:</strong> a smaller inner tube with centering rings that holds the motor in place and passes its thrust to the airframe.</li>
  <li><strong>Engine hook or motor retainer:</strong> keeps the motor from being pushed out the back when the ejection charge fires.</li>
</ul>

<h3>Recovery system</h3>
<ul>
  <li><strong>Recovery wadding:</strong> flame-resistant material packed above the motor so the hot ejection gases don't burn the parachute.</li>
  <li><strong>Shock cord:</strong> an elastic or Kevlar cord connecting the nose cone to the body so that the parts stay together after ejection.</li>
  <li><strong>Parachute or streamer:</strong> slows the descent. Parachutes suit heavier rockets, while streamers suit small, light rockets and windy days because they drift less.</li>
</ul>

<h3>Launch hardware</h3>
<ul>
  <li><strong>Launch lug or rail buttons:</strong> small guides on the side of the body that slide along the launch rod or rail. They keep the rocket pointed in a safe direction until it's moving fast enough to stabilize itself.</li>
</ul>

<div class="callout"><strong>Builder's tip:</strong> Most failed flights come down to the recovery system: a parachute packed too tight, too little wadding, or a shock cord that snaps. Check these every time you prep a rocket.</div>
`
        },
        {
          id: "stability-motors",
          title: "Stability, Motors, and Safety",
          minutes: 15,
          summary: "Center of gravity vs. center of pressure, reading motor codes, and launching safely.",
          body: `
<h3>Stability: CG and CP</h3>
<p>Two points on a rocket decide whether it flies straight:</p>
<ul>
  <li><strong>Center of gravity (CG):</strong> the balance point of the rocket. You can find it by balancing the rocket, with its motor installed, on your finger.</li>
  <li><strong>Center of pressure (CP):</strong> the point where the aerodynamic forces effectively act. Large fins at the back pull the CP rearward.</li>
</ul>
<p>For a rocket to be stable, <strong>the CG must be ahead of (closer to the nose than) the CP</strong>. If the rocket tilts, the air pushes on the fins behind the CG and swings the nose back into the wind.</p>
<p>The distance between the two, measured in body diameters, is the <strong>stability margin</strong>. A margin of about <strong>1 to 2 calibers</strong> is the usual target. Less than 1 and the rocket may wobble or tumble. Much more than 2 and it becomes "overstable," turning hard into any crosswind (called weathercocking).</p>

<div class="callout"><strong>Quick fix:</strong> If a rocket is unstable, add weight to the nose (moving the CG forward) or use larger fins (moving the CP back).</div>

<h3>Reading a motor code</h3>
<p>Model rocket motors use a standard code such as <code>B6-4</code>:</p>
<ul>
  <li><strong>Letter (B):</strong> the total impulse class, or how much total "push" the motor delivers. Each letter has up to twice the total impulse of the one before it, so a C motor can deliver up to twice the impulse of a B.</li>
  <li><strong>First number (6):</strong> average thrust in newtons.</li>
  <li><strong>Last number (4):</strong> the delay in seconds between burnout and the ejection charge. This delay lets the rocket coast up to apogee before the parachute deploys. A motor ending in <code>-0</code> has no delay and is used as a booster stage.</li>
</ul>

<table class="table">
  <thead><tr><th>Class</th><th>Total impulse (N·s)</th><th>Category</th></tr></thead>
  <tbody>
    <tr><td>A</td><td>1.26 – 2.50</td><td>Model rocket</td></tr>
    <tr><td>B</td><td>2.51 – 5.00</td><td>Model rocket</td></tr>
    <tr><td>C</td><td>5.01 – 10.00</td><td>Model rocket</td></tr>
    <tr><td>D – G</td><td>10.01 – 160</td><td>Model rocket (larger)</td></tr>
    <tr><td>H and up</td><td>over 160</td><td>High power, needs certification</td></tr>
  </tbody>
</table>

<h3>High-power certification</h3>
<p>In the United States, buying and flying H-class motors and larger requires certification from the National Association of Rocketry (NAR) or Tripoli Rocketry Association. Level 1 covers H and I motors, Level 2 covers J through L, and Level 3 covers M and above. Later RocketCraft modules will walk you through the Level 1 process.</p>

<h3>Launch safety basics</h3>
<ul>
  <li>Use commercially made, certified motors, and never modify them.</li>
  <li>Use an electrical launch system with a safety interlock, and count down before launch.</li>
  <li>Stand back the minimum safe distance for your motor: at least 15 feet for small motors, more for larger ones.</li>
  <li>Launch within 30 degrees of vertical, and never at a target, over people, or near power lines or tall trees.</li>
  <li>Don't fly in high winds, and don't try to recover a rocket from a power line or other dangerous place.</li>
</ul>
<p>Always check the full safety code of the NAR or Tripoli before you fly.</p>
`
        }
      ],
      quiz: {
        passPercent: 70,
        questions: [
          {
            q: "Which of Newton's laws best explains why a rocket moves forward when its motor fires?",
            options: ["First law (inertia)", "Second law (F = ma)", "Third law (action and reaction)", "The law of universal gravitation"],
            answer: 2,
            explain: "The motor pushes exhaust gas backward, and the gas pushes the rocket forward with an equal and opposite force."
          },
          {
            q: "Which force on a model rocket grows roughly with the square of its speed?",
            options: ["Weight", "Drag", "Thrust", "Gravity"],
            answer: 1,
            explain: "Drag (air resistance) grows quickly with speed, roughly with velocity squared."
          },
          {
            q: "What is apogee?",
            options: ["The moment the motor ignites", "The highest point of the flight", "The moment the parachute opens", "The fastest point of the flight"],
            answer: 1,
            explain: "Apogee is the peak of the flight, where the rocket's upward speed reaches zero."
          },
          {
            q: "What is the job of recovery wadding?",
            options: ["It adds weight to the nose", "It protects the parachute from hot ejection gases", "It holds the motor in place", "It reduces drag"],
            answer: 1,
            explain: "Wadding sits between the ejection charge and the parachute so the hot gases don't burn or melt it."
          },
          {
            q: "When is a streamer usually a better choice than a parachute?",
            options: ["For heavy rockets", "For small, light rockets or windy days", "For rockets with no shock cord", "Only for high-power flights"],
            answer: 1,
            explain: "Streamers bring rockets down faster and drift less, which suits small rockets and windy conditions."
          },
          {
            q: "For a rocket to be stable, where must the center of gravity (CG) be?",
            options: ["Behind the center of pressure", "Exactly at the center of pressure", "Ahead of (closer to the nose than) the center of pressure", "It doesn't matter"],
            answer: 2,
            explain: "With the CG ahead of the CP, the fins swing the nose back into line whenever the rocket tilts."
          },
          {
            q: "A rocket's stability margin is about 0.3 calibers. What's a reasonable fix?",
            options: ["Add weight to the nose cone", "Make the fins smaller", "Add weight near the tail", "Use a longer delay motor"],
            answer: 0,
            explain: "Adding nose weight moves the CG forward, increasing the margin toward the 1 to 2 caliber target."
          },
          {
            q: "In the motor code C6-5, what does the 5 tell you?",
            options: ["Average thrust is 5 newtons", "Total impulse is 5 N·s", "The ejection charge fires 5 seconds after burnout", "The motor burns for 5 seconds"],
            answer: 2,
            explain: "The last number is the delay, in seconds, between burnout and the ejection charge."
          },
          {
            q: "Compared with a B motor, a C motor can deliver up to:",
            options: ["The same total impulse", "Twice the total impulse", "Ten times the total impulse", "Half the total impulse"],
            answer: 1,
            explain: "Each letter class has up to double the total impulse of the class before it."
          },
          {
            q: "Which motor class is the first that requires high-power certification?",
            options: ["D", "F", "G", "H"],
            answer: 3,
            explain: "H motors (over 160 N·s) are high power. Level 1 certification covers H and I motors."
          }
        ]
      }
    },
    {
      id: "design-sim",
      number: 2,
      title: "Designing and Simulating Rockets",
      blurb: "Use the RocketCraft simulator to design a rocket, predict its altitude, and check its stability before you build.",
      level: "Beginner",
      minutes: 45,
      available: false,
      lessons: []
    },
    {
      id: "recovery",
      number: 3,
      title: "Recovery Systems",
      blurb: "Parachute sizing, dual deployment, and altimeters for bigger flights.",
      level: "Intermediate",
      minutes: 40,
      available: false,
      lessons: []
    },
    {
      id: "level1",
      number: 4,
      title: "High-Power Level 1 Prep",
      blurb: "Everything you need to build, fly, and recover your Level 1 certification rocket.",
      level: "Intermediate",
      minutes: 60,
      available: false,
      lessons: []
    }
  ],

  achievements: [
    { id: "first-lesson", icon: "🚀", title: "Liftoff", desc: "Finish your first lesson." },
    { id: "module-reader", icon: "📘", title: "Bookworm", desc: "Finish every lesson in a module." },
    { id: "quiz-pass", icon: "🎯", title: "On Target", desc: "Pass a module quiz." },
    { id: "quiz-perfect", icon: "🏆", title: "Perfect Apogee", desc: "Score 100% on a quiz." },
    { id: "first-post", icon: "💬", title: "Mission Control", desc: "Start a forum thread." }
  ],

  // Sample community data. In the prototype this stands in for the
  // account system and back end, which are out of scope for the MVP.
  me: { name: "You", handle: "you" },

  users: [
    { handle: "apogee_amy", name: "Amy Torres", club: "Garden State Rocketry Club", xp: 1840, level: "L1 certified", online: true },
    { handle: "finsfirst", name: "Marcus Lee", club: "NJIT Rocketry", xp: 1325, level: "Student", online: true },
    { handle: "ogive_owen", name: "Owen Brooks", club: "Hudson Valley Rocketeers", xp: 990, level: "L2 certified", online: false },
    { handle: "streamer_sam", name: "Sam Patel", club: "NJIT Rocketry", xp: 610, level: "Student", online: false },
    { handle: "rail_button_rae", name: "Rae Kim", club: "Philly Area Launchers", xp: 455, level: "Hobbyist", online: true },
    { handle: "deltav_dana", name: "Dana Novak", club: "Long Island Rocket Society", xp: 380, level: "Hobbyist", online: false }
  ],

  friends: ["apogee_amy", "finsfirst", "ogive_owen"],
  friendRequests: ["rail_button_rae"],

  forum: {
    categories: [
      { id: "general", name: "General", desc: "Introductions and anything rocketry." },
      { id: "build", name: "Build Help", desc: "Construction questions, techniques, and build logs." },
      { id: "motors", name: "Motors & Recovery", desc: "Choosing motors, delays, and recovery setups." },
      { id: "cert", name: "Certification", desc: "NAR and Tripoli Level 1 to 3 certification." },
      { id: "launches", name: "Launch Reports", desc: "Share flights, photos, and data." }
    ],
    threads: [
      {
        id: "t1", category: "motors", author: "streamer_sam", title: "B6-4 or C6-5 for a first flight?",
        created: "2026-12-04T15:20:00", votes: 14,
        body: "Just finished my first kit (about 40 g with no motor). The instructions list both B6-4 and C6-5. Which one should I start with?",
        replies: [
          { author: "apogee_amy", created: "2026-12-04T16:02:00", votes: 9, body: "Start with the B6-4. You'll fly lower, which makes it much easier to watch the whole flight and recover the rocket. Move up to the C once you trust your recovery system." },
          { author: "ogive_owen", created: "2026-12-04T18:45:00", votes: 4, body: "+1 to the B. Also check the wind first. A small field and a C motor on a breezy day means a long walk." }
        ]
      },
      {
        id: "t2", category: "cert", author: "finsfirst", title: "Level 1 cert attempt at the January launch, any tips?",
        created: "2026-12-02T10:05:00", votes: 21,
        body: "Planning an H motor flight on a 3-inch fiberglass rocket. Simulated stability margin is 1.6 calibers. Anything people wish they'd known before their L1?",
        replies: [
          { author: "ogive_owen", created: "2026-12-02T12:30:00", votes: 12, body: "Bring a checklist and use it. Most failed L1s I've seen were recovery problems, not motor problems. Do a ground test of your ejection setup if you can." }
        ]
      },
      {
        id: "t3", category: "build", author: "rail_button_rae", title: "Fin fillets: wood glue or epoxy?",
        created: "2026-11-29T20:40:00", votes: 7,
        body: "For a cardboard body tube and basswood fins, is wood glue strong enough for the fillets, or should I switch to epoxy?",
        replies: []
      },
      {
        id: "t4", category: "launches", author: "apogee_amy", title: "Flight report: 2-stage to 1,900 ft",
        created: "2026-11-27T09:15:00", votes: 33,
        body: "Clean staging on a C6-0 to C6-7 stack. The altimeter read 1,912 ft and the simulation predicted 2,040, so it came in about 6% under. I think the paint finish added more drag than I modeled.",
        replies: [
          { author: "deltav_dana", created: "2026-11-27T11:00:00", votes: 3, body: "Nice! 6% is really close. Did you include the launch lug in the drag estimate?" }
        ]
      },
      {
        id: "t5", category: "general", author: "deltav_dana", title: "New here, coming back to rocketry after 20 years",
        created: "2026-11-25T14:00:00", votes: 11,
        body: "Flew Estes kits as a kid and just picked it back up. Glad to find a place with lessons and a forum together.",
        replies: []
      }
    ]
  }
};
