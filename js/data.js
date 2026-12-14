// RocketCraft courses, plans, and sample community data.
// Lesson text and quizzes are in lessons.js.

window.RC_DATA = {
  // Courses. "requires" lists the courses that unlock each one, and "at" is its
  // [column, row] on the flowchart. Lessons and quizzes are in lessons.js. Courses
  // that aren't written yet have available: false and a list of planned "topics".
  // Courses without free: true are part of the Pro plan.
  modules: [
    Object.assign({
      id: "fundamentals", title: "Rocketry Fundamentals", icon: "🚀", colors: ["#ff6b35", "#c2307a"],
      blurb: "The physics of flight, rocket parts, stability, motors, and safety.",
      level: "Beginner", at: [0, 2], requires: [], free: true, available: true
    }, window.RC_LESSONS.fundamentals),
    Object.assign({
      id: "design-sim", title: "Designing and Simulating Rockets", icon: "📐", colors: ["#2a78d6", "#5b3fc4"],
      blurb: "Size a rocket, predict its flight by hand, and check it in the simulator.",
      level: "Intermediate", at: [1, 1], requires: ["fundamentals"], free: true, available: true
    }, window.RC_LESSONS["design-sim"]),
    {
      id: "recovery", title: "Recovery Systems", icon: "🪂", colors: ["#12897b", "#1c5fa8"],
      blurb: "Parachute sizing, ejection charges, and dual deployment.",
      level: "Intermediate", at: [1, 3], requires: ["fundamentals"], available: false, lessons: [],
      topics: [["🪂", "Parachute Sizing"], ["💥", "Ejection Charge Calculations"], ["🎈", "Dual Deployment"]]
    },
    {
      id: "propulsion", title: "Rocket Propulsion", icon: "🔥", colors: ["#d64545", "#7a2a6b"],
      blurb: "Nozzles, combustion, and what makes one propellant better than another.",
      level: "Intermediate", at: [1, 0], requires: ["fundamentals"], available: false, lessons: [],
      topics: [["🌀", "Nozzle Theory"], ["🔥", "Combustion and Exhaust Velocity"], ["⚖️", "Comparing Solids, Hybrids, and Liquids"]]
    },
    {
      id: "level1", title: "Level 1 Certification", icon: "🥉", colors: ["#b8860b", "#a8431f"],
      blurb: "Build, fly, and recover your first high-power rocket on an H or I motor.",
      level: "Intermediate", at: [2, 2], requires: ["design-sim", "recovery"], available: false, lessons: [],
      topics: [["🛠️", "Build Your L1 Rocket"], ["📋", "Preflight and Paperwork"], ["🚀", "Fly and Recover"]]
    },
    {
      id: "aero", title: "High-Speed Aerodynamics", icon: "💨", colors: ["#3a5bd9", "#1b2a4a"],
      blurb: "Transonic drag, shock waves, and fin flutter near and past Mach 1.",
      level: "Advanced", at: [2, 1], requires: ["propulsion", "design-sim"], available: false, lessons: [],
      topics: [["📉", "Transonic Drag"], ["🔺", "Shock Waves"], ["〰️", "Fin Flutter"]]
    },
    {
      id: "avionics", title: "Avionics and Flight Data", icon: "📟", colors: ["#1f9d55", "#14606b"],
      blurb: "Altimeters, accelerometers, and filtering noisy flight data.",
      level: "Advanced", at: [2, 3], requires: ["recovery"], available: false, lessons: [],
      topics: [["🌡️", "Barometric Altimeters"], ["📈", "Accelerometers"], ["🧮", "Filtering Flight Data"]]
    },
    {
      id: "solids", title: "Solid Motors", icon: "🧨", colors: ["#e0662f", "#8c2f39"],
      blurb: "Burn rate, chamber pressure, and how grain shape sets the thrust curve.",
      level: "Advanced", at: [2, 0], requires: ["propulsion"], available: false, lessons: [],
      topics: [["⏱️", "Burn Rate and Chamber Pressure"], ["🧱", "Grain Geometry"], ["📊", "Reading Static Test Data"]]
    },
    {
      id: "level2", title: "Level 2 Certification", icon: "🥈", colors: ["#6b7a94", "#33425f"],
      blurb: "Pass the written exam and fly a J, K, or L motor.",
      level: "Advanced", at: [3, 2], requires: ["level1", "avionics"], available: false, lessons: [],
      topics: [["📝", "Preparing for the Written Exam"], ["🧮", "Simulating a J to L Flight"], ["📟", "Electronic Deployment"]]
    },
    {
      id: "composites", title: "Composite Airframes", icon: "🧵", colors: ["#4a5568", "#1b2a4a"],
      blurb: "Fiberglass and carbon fiber structures that survive high-power loads.",
      level: "Advanced", at: [3, 3], requires: ["level1"], available: false, lessons: [],
      topics: [["🧵", "Fiberglass and Carbon Fiber"], ["📐", "Airframe Loads"], ["🔩", "Joints and Fin Attachment"]]
    },
    {
      id: "hybrids", title: "Hybrid Rockets", icon: "⚗️", colors: ["#0e8fa8", "#2b4fa3"],
      blurb: "Solid fuel with a liquid oxidizer: regression rate, injectors, and tank pressure.",
      level: "Advanced", at: [3, 0], requires: ["solids"], available: false, lessons: [],
      topics: [["📏", "Fuel Regression Rate"], ["🚿", "Injectors and Oxidizer Flow"], ["🌡️", "Self-Pressurizing Tanks"]]
    },
    {
      id: "competition", title: "Competition Rocketry", icon: "🏆", colors: ["#7a4fd0", "#c2307a"],
      blurb: "Plan, document, and fly a team rocket for a university competition.",
      level: "Advanced", at: [3, 4], requires: ["aero", "level1", "avionics"], available: false, lessons: [],
      topics: [["🎯", "Mission Requirements"], ["📄", "Design Reviews"], ["🏁", "Launch Operations"]]
    },
    {
      id: "level3", title: "Level 3 Certification", icon: "🥇", colors: ["#d4a017", "#9c5a0b"],
      blurb: "Design, document, and fly an M-powered project with redundant electronics.",
      level: "Expert", at: [4, 2], requires: ["level2", "composites"], available: false, lessons: [],
      topics: [["📄", "The Design Package and Review"], ["🔁", "Redundant Recovery"], ["🚀", "Flying an M Motor"]]
    },
    {
      id: "staging", title: "Multistage Rockets", icon: "🪜", colors: ["#c2307a", "#5b3fc4"],
      blurb: "Split the rocket equation across stages, and light the second one safely.",
      level: "Expert", at: [4, 3], requires: ["level2"], available: false, lessons: [],
      topics: [["➗", "Splitting Delta-v Between Stages"], ["🔗", "Interstages and Separation"], ["⚡", "Air-Start Ignition and Lockouts"]]
    },
    {
      id: "liquids", title: "Liquid Engines", icon: "💧", colors: ["#1c7fd6", "#123a7a"],
      blurb: "Feed systems, injectors, and cooling a chamber hotter than its walls can take.",
      level: "Expert", at: [4, 0], requires: ["hybrids"], available: false, lessons: [],
      topics: [["🛢️", "Feed Systems"], ["🚿", "Injector Design"], ["❄️", "Regenerative Cooling"], ["🧪", "Static Fire Testing"]]
    },
    {
      id: "spaceshot", title: "Spaceshot", icon: "🌌", colors: ["#1b1f4b", "#6a2c91"],
      blurb: "Put it all together for a flight past the Kármán line, 100 km up.",
      level: "Expert", at: [5, 1], requires: ["aero", "level3", "staging"], available: false, lessons: [],
      topics: [["🗺️", "Trajectory and Landing Dispersion"], ["🌡️", "Aerodynamic Heating"], ["📡", "Tracking and Recovery from Space"], ["📜", "Licensing and Range Safety"]]
    },
    {
      id: "irec10", title: "IREC 10K", icon: "🎯", colors: ["#e0662f", "#9c2f5a"],
      blurb: "Build a team rocket that carries a 4.4 lb payload to 10,000 ft.",
      level: "Advanced", at: [4, 4], requires: ["competition"], available: false, lessons: [],
      topics: [["🧭", "Choosing a Category: COTS or SRAD"], ["📦", "Designing the 4.4 lb Payload"], ["📏", "Hitting 10,000 ft on Target"], ["📄", "The Project Technical Report"]]
    },
    {
      id: "srad", title: "IREC Student-Built Motors", icon: "🏭", colors: ["#b23a48", "#4a2a6b"],
      blurb: "Plan, test, and document an SRAD solid, hybrid, or liquid motor.",
      level: "Expert", at: [4, 5], requires: ["competition"], available: false, lessons: [],
      topics: [["📜", "SRAD Rules and Reviews"], ["📊", "Test Campaigns and Data"], ["⚠️", "Hazard Analysis"]]
    },
    {
      id: "irec30", title: "IREC 30K", icon: "📈", colors: ["#2a78d6", "#1b2a4a"],
      blurb: "Go supersonic on the way to 30,000 ft, and find the rocket afterward.",
      level: "Expert", at: [5, 4], requires: ["irec10"], available: false, lessons: [],
      topics: [["💨", "Designing for Supersonic Flight"], ["🌬️", "High-Altitude Winds and Drift"], ["📡", "GPS Tracking and Recovery"]]
    },
    {
      id: "irec45", title: "IREC 45K Two-Stage", icon: "🏁", colors: ["#7a4fd0", "#1b1f4b"],
      blurb: "Stage in flight and reach 45,000 ft, the competition's highest target.",
      level: "Expert", at: [6, 4], requires: ["irec30", "staging"], available: false, lessons: [],
      topics: [["🪜", "Choosing Both Motors"], ["🔒", "Staging Lockouts and Safety"], ["🎲", "Dispersion Analysis"]]
    }
  ],

  // What earns each one is in app.js: RULES for anything that can be counted, and award() for the rest.
  // Tiers run from easiest to hardest. Each achievement earns its tier's XP.
  tiers: [
    { id: "cloud", name: "Cloud", xp: 50, desc: "First steps around the site." },
    { id: "orbit", name: "Orbit", xp: 100, desc: "You're getting the hang of it." },
    { id: "moon", name: "Moon", xp: 200, desc: "These take real skill or steady practice." },
    { id: "sun", name: "Sun", xp: 500, desc: "Hard to reach. Plan on a lot of practice." },
    { id: "hole", name: "Black Hole", xp: 1000, desc: "The hardest of all." }
  ],
  achievements: [
    { id: "first-lesson", tier: "cloud", icon: "🚀", title: "Liftoff", desc: "Finish your first lesson." },
    { id: "quiz-pass", tier: "cloud", icon: "🎯", title: "On Target", desc: "Pass a course quiz." },
    { id: "night-launch", tier: "cloud", icon: "🌙", title: "Night Launch", desc: "Finish a lesson between 10 pm and 5 am." },
    { id: "first-flight", tier: "cloud", icon: "🕹️", title: "Test Pilot", desc: "Fly a rocket in the simulator." },
    { id: "first-design", tier: "cloud", icon: "📐", title: "Blueprint", desc: "Save a rocket design." },
    { id: "lawn-dart", tier: "cloud", icon: "🌱", title: "Lawn Dart", desc: "Simulate a flight that lands with no parachute open." },
    { id: "first-post", tier: "cloud", icon: "💬", title: "Mission Control", desc: "Start a forum thread." },
    { id: "first-reply", tier: "cloud", icon: "📻", title: "Copy That", desc: "Reply to a forum thread." },
    { id: "launch-report", tier: "cloud", icon: "📝", title: "Flight Report", desc: "Start a thread in Launch Reports." },
    { id: "lesson-talk", tier: "cloud", icon: "🙋", title: "Class Participation", desc: "Comment in a lesson's discussion." },
    { id: "friend-request", tier: "cloud", icon: "📨", title: "Reaching Out", desc: "Send a friend request." },
    { id: "wingmate", tier: "cloud", icon: "🤝", title: "Wingmate", desc: "Accept a friend request." },
    { id: "sightseer", tier: "cloud", icon: "🔭", title: "Sightseer", desc: "Zoom out to the Space Station on the Altitudes page." },

    { id: "five-lessons", tier: "orbit", icon: "📚", title: "Well Read", desc: "Finish 5 lessons." },
    { id: "module-reader", tier: "orbit", icon: "📘", title: "Bookworm", desc: "Finish every lesson in a course." },
    { id: "quiz-comeback", tier: "orbit", icon: "🔁", title: "Relaunch", desc: "Pass a quiz you failed before." },
    { id: "streak-3", tier: "orbit", icon: "🔥", title: "Ignition", desc: "Reach a 3-day streak." },
    { id: "xp-500", tier: "orbit", icon: "⚡", title: "Boost Phase", desc: "Earn 500 XP." },
    { id: "all-green", tier: "orbit", icon: "✅", title: "Go for Launch", desc: "Fly your own design with every check green." },
    { id: "three-designs", tier: "orbit", icon: "🏭", title: "Fleet Builder", desc: "Save 3 rocket designs." },
    { id: "two-stage", tier: "orbit", icon: "🪜", title: "Stage Two", desc: "Fly a rocket with two stages." },
    { id: "five-votes", tier: "orbit", icon: "👍", title: "Good Signal", desc: "Upvote 5 posts." },

    { id: "quiz-perfect", tier: "moon", icon: "🏆", title: "Perfect Apogee", desc: "Score 100% on a quiz." },
    { id: "two-courses", tier: "moon", icon: "🎓", title: "Double Major", desc: "Pass the quizzes in 2 courses." },
    { id: "streak-7", tier: "moon", icon: "☄️", title: "Sustained Burn", desc: "Reach a 7-day streak." },
    { id: "xp-1500", tier: "moon", icon: "🛰️", title: "Orbital Velocity", desc: "Earn 1,500 XP." },
    { id: "mach-07", tier: "moon", icon: "💨", title: "Pushing Mach", desc: "Reach Mach 0.7 in the simulator." },
    { id: "bullseye", tier: "moon", icon: "📍", title: "Spot Landing", desc: "Land within 10 m of the pad in wind of 3 m/s or more." },
    { id: "ten-posts", tier: "moon", icon: "📣", title: "Capcom", desc: "Write 10 posts, replies, or comments." },

    { id: "perfect-two", tier: "sun", icon: "💎", title: "Flawless Record", desc: "Score 100% on 2 quizzes." },
    { id: "streak-30", tier: "sun", icon: "🌋", title: "Full Duration", desc: "Reach a 30-day streak." },
    { id: "mile-high", tier: "sun", icon: "🏔️", title: "Mile High", desc: "Reach 5,280 ft (1,609 m) in the simulator." },
    { id: "xp-5000", tier: "sun", icon: "☀️", title: "Stellar", desc: "Earn 5,000 XP." },

    { id: "streak-100", tier: "hole", icon: "🌞", title: "Eternal Flame", desc: "Reach a 100-day streak." },
    { id: "streak-365", tier: "hole", icon: "🗓️", title: "Once Around the Sun", desc: "Reach a 365-day streak." },
    { id: "every-course", tier: "hole", icon: "🌌", title: "Event Horizon", desc: "Pass the quiz in every course on the map." },
    { id: "collector", tier: "hole", icon: "🌀", title: "Singularity", desc: "Earn every Cloud, Orbit, Moon, and Sun achievement." }
  ],

  // Invite link for the Discord server. While it's empty, the menu item says it's coming soon.
  discord: "",

  // Subscription plans. Prices and paid features are placeholders.
  currentPlan: "free",
  plans: [
    {
      id: "free", name: "Free", price: 0, per: "forever",
      blurb: "Everything you need for your first flights.",
      features: ["The first two courses and their quizzes", "Rocket simulator", "Forum and friends", "XP and achievements"]
    },
    {
      id: "pro", name: "Pro", price: 8, per: "per month",
      blurb: "For hobbyists working toward certification.",
      features: ["Everything in Free", "Every course, from Level 1 to spaceshot", "Designs synced across your devices", "Certification flight checklists"]
    },
    {
      id: "team", name: "Team", price: 49, per: "per month, up to 25 members",
      blurb: "For clubs and university rocketry teams.",
      features: ["Everything in Pro for every member", "Shared team designs", "Progress dashboard for team leads", "Private team forum"]
    }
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

  // Sample discussions shown at the end of each lesson.
  discussions: {
    "fundamentals/how-rockets-fly": {
      prompt: "Thrust stays fairly steady for most of a C6 burn. Why does the rocket's acceleration still change?",
      comments: [
        { author: "rail_button_rae", created: "2026-12-08T18:20:00", votes: 5, body: "I always assumed a rocket pushes against the air. So thrust really goes up as the air gets thinner?" },
        { author: "apogee_amy", created: "2026-12-08T19:05:00", votes: 8, body: "Yes, a little. Look at the pressure term: as the outside pressure drops, (pe − pa) gets bigger. On a model rocket the change is tiny, but it matters on the way to orbit." }
      ]
    },
    "fundamentals/anatomy": {
      prompt: "Which nose cone would you pick for a rocket that stays well below the speed of sound, and why?",
      comments: [
        { author: "streamer_sam", created: "2026-12-07T21:10:00", votes: 3, body: "I'd go with an ogive. A sharp cone looks faster, but it doesn't seem to help at these speeds." },
        { author: "ogive_owen", created: "2026-12-08T08:30:00", votes: 6, body: "Obviously I'm biased, but agreed. Below about Mach 0.8, skin friction and base drag matter more than the nose shape, as long as it's smooth." }
      ]
    },
    "fundamentals/stability": {
      prompt: "Your rocket has a margin of 0.6 calibers. Would you add nose weight or bigger fins? What does each one cost you?",
      comments: [
        { author: "finsfirst", created: "2026-12-09T13:40:00", votes: 7, body: "I tried 3 g of clay in First Flight's nose with a C6. The margin went from 1.6 to 2.1 and I only lost about 6 m of altitude." },
        { author: "deltav_dana", created: "2026-12-09T15:15:00", votes: 4, body: "Bigger fins add drag and catch more wind, so I'd start with a little nose weight too." }
      ]
    },
    "fundamentals/motors": {
      prompt: "When would you choose a motor with less total impulse than your rocket can handle?",
      comments: [
        { author: "deltav_dana", created: "2026-12-06T17:00:00", votes: 2, body: "Could I use a C6-7 in First Flight instead of a C6-5? It's all the store had." },
        { author: "ogive_owen", created: "2026-12-06T18:25:00", votes: 9, body: "The coast is about 5.7 s, so a 7 s delay fires more than a second after apogee. By then it's falling at about 12 m/s. The 5 is the better match." }
      ]
    },
    "fundamentals/safety": {
      prompt: "What would you put on your own preflight checklist?",
      comments: [
        { author: "apogee_amy", created: "2026-12-05T09:45:00", votes: 11, body: "Number one on mine: wadding in, parachute packed loosely, nose cone slides off easily. Most of the bad flights I've seen were recovery problems." },
        { author: "streamer_sam", created: "2026-12-05T12:10:00", votes: 3, body: "Adding \"check the wind again right before launch\" after last weekend's long walk." }
      ]
    },
    "design-sim/design": {
      prompt: "What's the mission for your next rocket, and which requirement drives the design most?",
      comments: [
        { author: "rail_button_rae", created: "2026-12-10T16:30:00", votes: 4, body: "Mine has to land inside a small park, so drift is the driver. I'm designing for a lower apogee on purpose." }
      ]
    },
    "design-sim/altitude": {
      prompt: "Which input to your altitude estimate are you least sure about, and how could you measure it?",
      comments: [
        { author: "streamer_sam", created: "2026-12-11T20:15:00", votes: 5, body: "My Python loop gives 351 m for First Flight on a C6, but the simulator says about 360. Did I make a mistake?" },
        { author: "apogee_amy", created: "2026-12-11T21:00:00", votes: 8, body: "No, that's close. The loop uses average thrust and a fixed drag coefficient. The simulator uses the measured thrust curve and works out drag as the speed changes." }
      ]
    },
    "design-sim/check": {
      prompt: "Barrowman ignores lift from the body tube. For which rockets does that matter most?",
      comments: [
        { author: "finsfirst", created: "2026-12-12T10:20:00", votes: 3, body: "Long, skinny ones in a crosswind, I think. The tube starts making lift at higher angles and that moves the CP forward." },
        { author: "ogive_owen", created: "2026-12-12T11:35:00", votes: 5, body: "Right, and it's worst just off the rod, when the rocket is slow and the wind angle is largest." }
      ]
    }
  },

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
