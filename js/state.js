// state.js — the single source of truth. The page is just a picture of this object.
// One fun color per friend: sky, yellow, lilac, pink, mint, red (from tokens.css)
export const COLORS = ["#6EC6FF", "#FFD23F", "#B79CFF", "#FF8FB1", "#5BD9A0", "#FF6B6B"];
const STORAGE_KEY = "splitit:v1";

export const sampleState = {
  trip: { name: "kuakata", dates: "12–14 Dec" },
  members: [
    { id: "m1", name: "Rahim", color: COLORS[0] },
    { id: "m2", name: "Karim", color: COLORS[1] },
    { id: "m3", name: "Nadia", color: COLORS[2] },
    { id: "m4", name: "Tania", color: COLORS[3] },
  ],
  expenses: [
    { id: "e1", title: "Bus to Cox's Bazar", amount: 2000, paidBy: "m1",
      splitBetween: ["m1", "m2", "m3", "m4"], category: "transport" },
    { id: "e2", title: "Hotel · 2 nights", amount: 4800, paidBy: "m3",
      splitBetween: ["m1", "m2", "m3", "m4"], category: "stay" },
    { id: "e3", title: "Dinner at Poushee", amount: 1200, paidBy: "m2",
      splitBetween: ["m1", "m2", "m3", "m4"], category: "food" },
  ],
};

// A deep copy, so changing `state` never changes `sampleState`.
export const state = { trip: { name: "Loading…", dates: "" }, members: [], expenses: [] };

export function saveState() {
  // localStorage can only keep text, so turn the object into a string first
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return;          // first visit: keep the sample data

  try {
    Object.assign(state, JSON.parse(saved));   // copy the saved values into state
  } catch {
    console.warn("Saved data was broken, so the sample trip is shown instead.");
  }
}
export function clearState() {
  state.trip = { name: "New trip", dates: "No dates yet" };
  state.members = [];
  state.expenses = [];
  localStorage.removeItem(STORAGE_KEY);   // forget the saved copy too (matters after Step 8)
}