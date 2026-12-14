// The certifications guide (#/certifications) and the company pages: #/about, #/contact, #/investors, #/careers, #/terms, #/privacy and #/safety.
// This is prototype copy. Nothing here should claim customers, funding, or staff that don't exist.

(function () {
  "use strict";
  const draft = `<div class="card notice">Draft for a class prototype. A lawyer hasn't reviewed it, and it isn't a binding agreement.</div>`;

  const out = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const level = (n, motors, impulse, intro, steps) => `
<section class="card cert">
  <div class="cert-badge" aria-hidden="true">L${n}</div>
  <div>
    <h2>Level ${n}</h2>
    <p class="cert-motors"><strong>${motors}</strong> · ${impulse}</p>
    <p>${intro}</p>
    <ul>${steps.map(s => `<li>${s}</li>`).join("")}</ul>
  </div>
</section>`;

  window.RC_PAGES = {
    // Checked in December 2026 against search results from nar.org and tripoli.org. Recheck before relying on it.
    certifications: {
      title: "Certifications", lead: "In the US, you need to be certified to buy and fly high-power rocket motors. There are three levels, and you earn them in order.",
      body: `
<h2>Do you need one?</h2>
<p>Not for most model rockets. You need at least Level 1 if any of these is true of your motor:</p>
<ul>
  <li>Its total impulse is over 160 N·s, which means class H or above.</li>
  <li>Its average thrust is over 80 N. This includes some F and G motors.</li>
  <li>It holds more than 125 g of propellant.</li>
</ul>
<p>Two organizations certify flyers: the ${out("https://www.nar.org/HPRCertification", "National Association of Rocketry (NAR)")} and the ${out("https://www.tripoli.org/Certification", "Tripoli Rocketry Association")}. You have to be a member of the one that certifies you.</p>

${level(1, "H and I motors", "160 to 640 N·s", "Build a rocket yourself, fly it on an H or I motor, and get it back in good shape.", [
  "Be at least 18.",
  "Pass the flight in person, in front of certified members. Video doesn't count.",
  "Recover the rocket in a condition to fly again without repairs.",
  "There's no written exam in NAR's adult Level 1 steps."])}
${level(2, "J, K, and L motors", "640 to 5,120 N·s", "Pass an exam, then make a successful flight on a J, K, or L motor.", [
  "Hold Level 1 first.",
  "Pass the exam before your flight. It covers regulations, safety, and technical topics.",
  "Tripoli's exam is online, in two parts, and you need 90% on each."])}
${level(3, "M, N, and O motors", "over 5,120 N·s", "Design, document, and fly a large rocket while experienced members review your work.", [
  "Hold Level 2 first. NAR also asks for a log of at least three Level 2 flights.",
  "Have your design reviewed before you build. At Tripoli, two Technical Advisory Panel members must approve it. NAR reviews go through its Level 3 committee.",
  "Tripoli requires two fully independent electronic recovery systems, in case one fails."])}

<h2>If you're under 18</h2>
<ul>
  <li><strong>${out("https://nar.org/JuniorHPRParticipationProgramProcedures", "NAR Junior Level 1")}</strong> is for ages 14 to 17. You pass an online exam and fly an H or I motor. An adult has to handle and install the motor.</li>
  <li><strong>${out("https://www.tripoli.org/TMP", "Tripoli Mentoring Program")}</strong> is for ages 12 to 17. You pass an online exam, then fly with a Senior member who is responsible for the flight. A parent or guardian has to agree in writing.</li>
</ul>

<h2>What certification doesn't cover</h2>
<p>Being certified isn't permission to launch anywhere. Larger flights also need FAA authorization, and state and local rules still apply. Clubs usually arrange this for their launches, which is one more reason to fly with one.</p>

<h2>How to get started</h2>
<ol>
  <li>Learn the basics in <a href="#/module/fundamentals">Rocketry Fundamentals</a>.</li>
  <li>Find a <a href="#/clubs">club near you</a> and watch a launch.</li>
  <li>Join NAR or Tripoli, and ask the club who can certify you.</li>
  <li>Try your design in the <a href="#/simulator">simulator</a>. The <strong>Level 1 Trainer</strong> starter is a good place to begin.</li>
</ol>
<div class="card notice">Rules, exams, and fees change. Check the current steps with ${out("https://www.nar.org/HPRCertification", "NAR")} or ${out("https://www.tripoli.org/Certification", "Tripoli")} before you buy a motor or start building. RocketCraft doesn't certify anyone.</div>`
    },
    about: {
      title: "About us", lead: "RocketCraft teaches people to design, simulate, and safely fly their own rockets.",
      body: `
<h2>Why we're building it</h2>
<p>Getting into rocketry usually means piecing together forum threads, PDFs, and software that assumes you already know the physics. We want one place that takes you from your first kit to a certification flight.</p>
<h2>What you can do here</h2>
<ul>
  <li><strong>Learn</strong> with <a href="#/course">courses</a> that show the real equations and work through them.</li>
  <li><strong>Design</strong> a rocket in the <a href="#/simulator">simulator</a> and see how it would fly.</li>
  <li><strong>Connect</strong> in the <a href="#/forum">forum</a>, and find a <a href="#/clubs">club near you</a> to fly with.</li>
</ul>
<h2>Where we are now</h2>
<p>RocketCraft is an early prototype, started as a project for ENTR 440 at NJIT. Two courses are written, and 18 more are planned.</p>`
    },
    contact: {
      title: "Contact us", lead: "Questions, ideas, or something that looks wrong? Tell us.",
      body: `
<form class="card composer" data-form="contact">
  <label>Topic<select name="topic"><option>General question</option><option>Report a mistake in a lesson</option><option>Clubs and schools</option><option>Investors</option><option>Press</option></select></label>
  <label>Your email<input name="email" type="email" required autocomplete="email"></label>
  <label>Message<textarea name="message" rows="6" required></textarea></label>
  <div><button class="btn btn-primary">Send message</button></div>
  <p class="small muted">This form is a demo. Messages aren't sent or saved yet.</p>
</form>
<p>For help with a build or a flight, the <a href="#/forum">forum</a> is the fastest place to ask.</p>`
    },
    investors: {
      title: "Investors", lead: "We're building the place people learn rocketry, from first kit to high-power certification.",
      body: `
<h2>The problem</h2>
<p>Students, hobbyists, and university teams learn from scattered sources. That makes it hard for beginners to start, and for teams to train new members each year.</p>
<h2>The product</h2>
<p>Courses, a flight simulator, and a community that work together. You learn an idea, try it on your own design, and ask about it in the same place.</p>
<h2>How we plan to make money</h2>
<ul>
  <li><strong>Free:</strong> the first two courses, the simulator, and the forum.</li>
  <li><strong>Pro, $8 per month:</strong> every course, for hobbyists working toward certification.</li>
  <li><strong>Team, $49 per month:</strong> shared designs and progress tracking for clubs and university teams.</li>
</ul>
<p>Prices are placeholders for now. See the <a href="#/plans">plans</a>.</p>
<h2>Where we are now</h2>
<p>We have a working prototype and no paying customers yet. We aren't raising money at the moment.</p>
<p><a class="btn btn-primary" href="#/contact">Get in touch</a></p>
<p class="small muted">This page is for information only. It isn't an offer to sell securities.</p>`
    },
    careers: {
      title: "Careers", lead: "We don't have any open roles right now.",
      body: `
<p>When we start hiring, openings will be listed here. The first ones will likely be for people who can write courses, especially anyone with high-power or competition experience.</p>
<p>Want to help before then? <a href="#/contact">Send us a note</a>, or answer questions in the <a href="#/forum">forum</a>.</p>`
    },
    terms: {
      title: "Terms of use", legal: true, lead: "The short version: be decent, fly safely, and check our numbers.",
      body: draft + `
<h2>Using RocketCraft</h2>
<p>You can use the site to learn and to plan your own rockets. Don't use it to harm people or property, or to break the law.</p>
<h2>What you post</h2>
<p>Your posts and designs stay yours. By posting, you let us show them on the site. Don't post anything that's illegal, abusive, or someone else's work.</p>
<h2>Paid plans</h2>
<p>Paid plans aren't on sale yet. When they are, prices and cancellation terms will be shown before you pay.</p>
<h2>No guarantee</h2>
<p>Lessons, formulas, and simulator results are estimates and may contain mistakes. You're responsible for your own rocket and flights. See the <a href="#/safety">safety notice</a>.</p>`
    },
    privacy: {
      title: "Privacy", legal: true, lead: "This prototype keeps your information in your own browser.",
      body: draft + `
<h2>What's saved</h2>
<p>Your demo name and email, progress, streak, rocket designs, posts, and votes are saved in this browser. We don't have a server, so none of it is sent to us.</p>
<h2>Your location</h2>
<p>If you choose "Use my location" on the <a href="#/clubs">clubs page</a>, your browser uses it to sort the list. RocketCraft doesn't save it.</p>
<h2>Maps</h2>
<p>Images on the club map come from the <a href="https://www.usgs.gov" target="_blank" rel="noopener">US Geological Survey</a>. Its servers see your IP address and which area of the map you're looking at. With "Use my location", that's the area around you.</p>
<h2>Tracking</h2>
<p>There are no ads, analytics, or tracking cookies.</p>
<h2>Links to other sites</h2>
<p>Club sites, NAR, and Tripoli have their own privacy policies.</p>
<h2>Deleting your data</h2>
<p>Choose "Reset demo progress" at the bottom of most pages, or clear this site's data in your browser.</p>`
    },
    safety: {
      title: "Safety notice", legal: true, lead: "Rockets can seriously hurt people. A simulation isn't permission to fly.",
      body: `
<ul>
  <li>Follow the <a href="https://www.nar.org" target="_blank" rel="noopener">NAR</a> or <a href="https://www.tripoli.org" target="_blank" rel="noopener">Tripoli</a> safety code, and your local laws.</li>
  <li>You need certification to buy and fly high-power motors, and larger flights need FAA authorization.</li>
  <li>Check every calculation yourself, and have someone experienced look over your rocket.</li>
  <li>Ejection charges, motor building, and pressure testing need hands-on supervision. Don't learn them from a website alone.</li>
  <li>The launch site's safety officer always has the final say.</li>
</ul>
<p>New to this? Start with the <a href="#/lesson/fundamentals/safety">launch safety lesson</a>, then find a <a href="#/clubs">club near you</a>.</p>`
    }
  };
})();
