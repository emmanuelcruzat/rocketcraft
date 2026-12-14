// Rocketry clubs near the Northeast US, shown at #/clubs. Checked in December 2026 against club sites,
// or search results and club directories where a site couldn't be opened (CATO, CMASS, JSRS, MDRA, NOVAAR, PARSEC,
// SPAAR, URRG, and NJIT). "at" is the [latitude, longitude] of the launch field, or of the town when the
// field isn't listed, and is only used to estimate distance. Don't add people's names or home addresses.

window.RC_CLUBS = {
  // Places to measure from
  areas: [
    { id: "newark", name: "Newark, NJ", at: [40.736, -74.172] },
    { id: "nyc", name: "New York, NY", at: [40.713, -74.006] },
    { id: "trenton", name: "Trenton, NJ", at: [40.217, -74.743] },
    { id: "philadelphia", name: "Philadelphia, PA", at: [39.953, -75.164] },
    { id: "lancaster", name: "Lancaster, PA", at: [40.038, -76.306] },
    { id: "pittsburgh", name: "Pittsburgh, PA", at: [40.441, -79.996] },
    { id: "albany", name: "Albany, NY", at: [42.653, -73.756] },
    { id: "syracuse", name: "Syracuse, NY", at: [43.048, -76.147] },
    { id: "rochester", name: "Rochester, NY", at: [43.157, -77.615] },
    { id: "hartford", name: "Hartford, CT", at: [41.764, -72.685] },
    { id: "boston", name: "Boston, MA", at: [42.360, -71.058] },
    { id: "baltimore", name: "Baltimore, MD", at: [39.290, -76.612] },
    { id: "washington", name: "Washington, DC", at: [38.907, -77.037] }
  ],

  clubs: [
    { name: "NJIT Rocketry", town: "Newark, NJ", at: [40.742, -74.179], orgs: "NAR #983", about: "The rocketry club at the New Jersey Institute of Technology.", url: "https://nar.org/?p=42238", link: "NAR listing" },
    { name: "CENJARS", full: "Central New Jersey Area Rocketry Society", town: "Wall, NJ", at: [40.163, -74.082], orgs: "NAR #698", about: "Monthly launches at the Wall High School Athletic Field Complex.", url: "https://cenjars.org/" },
    { name: "JSRS", full: "Jersey Shore Rocketry Society", town: "Keyport, NJ", at: [40.433, -74.200], orgs: "NAR #898", about: "Joined NAR in 2022. Look it up in the NAR club finder for launch details.", url: "https://nar.org/localclub", link: "NAR club finder" },
    { name: "PARSEC", full: "Pocono Area Rocketry Section", town: "Blairstown, NJ", at: [40.983, -74.960], orgs: "NAR #968", about: "One of NAR's newer clubs, in northwestern New Jersey.", url: "https://nar.org/?p=40416", link: "NAR listing" },
    { name: "METRA", town: "New Hampton, NY", at: [41.3371, -74.4849], orgs: "Tripoli #94", about: "Weekend launches on a working farm, with certification flights.", url: "https://metrarocketclub.org/" },
    { name: "CATO", full: "CATO Rocketry Club", town: "Durham, CT", at: [41.478, -72.681], orgs: "NAR #581 and Tripoli", about: "Flies at White's Farm Field, behind the Durham Fairgrounds.", url: "https://www.catorockets.org/" },
    { name: "SPAAR", full: "Southern Pennsylvania Area Association of Rocketry", town: "Lancaster, PA", at: [40.038, -76.306], orgs: "NAR #503", about: "Sport launches and contests around Lancaster. Look it up in the NAR club finder for dates.", url: "https://nar.org/localclub", link: "NAR club finder" },
    { name: "ASTRE", full: "Albany-Schenectady-Troy Rocket Enthusiasts", town: "Greenwich, NY", at: [43.091, -73.499], orgs: "NAR #471", about: "Saturday afternoon model rocket launches from spring to fall.", url: "https://astre471.org/" },
    { name: "Syracuse Rocket Club", town: "Van Buren, NY", at: [43.120, -76.350], orgs: "NAR #566", about: "Family-friendly monthly launches on a hay farm, plus beginner help at meetings.", url: "https://www.syracuserocketclub.org/" },
    { name: "URRG", full: "Upstate Research Rocketry Group", town: "Potter, NY", at: [42.705, -77.180], orgs: "NAR #765 and Tripoli #139", about: "Model and high-power launches at Torrey Farms.", url: "https://urrg.us/" },
    { name: "MARS", full: "Monroe Astronautical Rocket Society", town: "Geneseo, NY", at: [42.799, -77.842], orgs: "NAR #136 and Tripoli #162", about: "Flies at the National Warplane Museum airfield and hosts NYPOWER.", url: "https://marsclub.org/" },
    { name: "CMASS", full: "Central Massachusetts Spacemodeling Society", town: "Amesbury, MA", at: [42.858, -70.930], orgs: "NAR #464", about: "Sport and high-power launches, usually at Woodsom Farm.", url: "https://cmass.clubexpress.com/" },
    { name: "NARHAMS", town: "Mount Airy, MD", at: [39.376, -77.155], orgs: "NAR #139", about: "Founded in 1965, the oldest continuously running model rocket club in the US.", url: "https://www.narhams.org/" },
    { name: "MDRA", full: "Maryland Delaware Rocketry Association", town: "Price, MD", at: [39.100, -75.960], orgs: "Independent", about: "Mid- and high-power launches on Maryland's Eastern Shore.", url: "https://mdra.clubexpress.com/" },
    { name: "NOVAAR", full: "Northern Virginia Association of Rocketry", town: "The Plains, VA", at: [38.860, -77.770], orgs: "NAR #205", about: "Public launches at Great Meadow.", url: "https://nar.org/?p=2346", link: "NAR listing" }
  ]
};
