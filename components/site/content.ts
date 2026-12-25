export const AS_PATH = "M232 402L390 118Q400 101 422 101H448Q470 101 480 118L592 323H846C872 323 872 283 846 283H710C582 283 582 101 710 101H938V178H712C686 178 686 218 712 218H848C973 218 973 401 848 401H545L520 355H375L410 291H490L436 190L328 402Z";
// The five stages of the scroll journey. One piece of equipment each.
export const STAGES = [
  { id: "foundation", name: "Foundation", line: "Learn the movement first. The weight comes after." },
  { id: "discipline", name: "Discipline", line: "Same bar, same hour, one more small plate. Repeat it until it is who you are." },
  { id: "strength", name: "Strength", line: "Heavy things stop feeling heavy. That is the whole idea." },
  { id: "performance", name: "Performance", line: "Load what you have earned, then put it to use." },
  { id: "evolution", name: "Evolution", line: "Nobody hands you this one. You build it, rep by rep." },
] as const;
// Example programs. Dre still has to confirm what he offers.
export const PROGRAMS = [
  { name: "Strength and muscle", pic: "strength", what: "Build muscle and move heavier weight, with your form watched on every set.", parts: ["Warm-up", "Main lifts", "Accessory work"] },
  { name: "Athletic performance", pic: "performance", what: "Speed, power and control for sport or for life.", parts: ["Movement prep", "Power drills", "Strength"] },
  { name: "Conditioning", pic: "conditioning", what: "Raise your engine so hard things take less out of you.", parts: ["Warm-up", "Circuits", "Cooldown"] },
  { name: "Body recomposition", pic: "recomposition", what: "Train for muscle while you work on body fat.", parts: ["Strength", "Conditioning", "Habit check-in"] },
  { name: "Mobility and recovery", pic: "mobility", what: "Move better between the hard sessions.", parts: ["Assessment", "Mobility flow", "Breathing"] },
  { name: "Built around you", pic: "personal", what: "Your own plan, set after your first assessment.", parts: ["Assessment", "Your plan", "Review"] },
] as const;
// Dre's real prices, confirmed 2026-12-25. A package session is 60 minutes, so its credits come from the rule in lib/booking/config.ts.
export const PACKAGES = [{ id: "4", sessions: 4, price: 240 }, { id: "8", sessions: 8, price: 400 }, { id: "12", sessions: 12, price: 540 }] as const;
export const ONLINE = [{ id: "workout", name: "Workout program", price: 55 }, { id: "personalized", name: "Personalized program", price: 150 }, { id: "monthly", name: "Monthly program", price: 50 }] as const;
/** What someone who came from a price is asking for, ready to edit. Anything else in the address is ignored. */
export const wanted = (id: string | null) => { const p = PACKAGES.find((x) => x.id === id), o = ONLINE.find((x) => x.id === id); return p ? `I’d like the ${p.sessions} session package.` : o ? `I’d like the ${o.name.toLowerCase()}.` : ""; };
export const METHOD = [
  ["Assess", "Understand your goals, your experience and where you are starting from."],
  ["Design", "Build a training approach with a reason behind every part."],
  ["Execute", "Train in structured, personal sessions."],
  ["Evolve", "Measure it, adjust it and keep going."],
] as const;
export const METRICS: [string, string, number[]][] = [
  ["Deadlift", "lb", [225, 235, 245, 250, 260, 270, 275, 285]],
  ["Squat", "lb", [185, 195, 200, 205, 215, 220, 225, 235]],
  ["Bench press", "lb", [135, 140, 140, 145, 150, 155, 155, 160]],
  ["Bodyweight", "lb", [190, 189, 188, 186, 186, 184, 183, 182]],
  ["Weekly volume", "lb", [18000, 19500, 21000, 20500, 23000, 24500, 25000, 26500]],
  ["Sessions attended", "%", [67, 75, 75, 83, 83, 92, 92, 100]],
];
