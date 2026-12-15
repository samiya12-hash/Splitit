// state.js — the single source of truth. The page is just a picture of this object.
export const COLORS = ["#4CC9F0", "#FFB547", "#7C6CFF", "#FF6B5B", "#34E0A1", "#D4FF3F"];
const STORAGE_KEY = "splitit:v1";

export const sampleState = {
  trip: { name: "Cox's Bazar Trip", dates: "12–14 Dec" },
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
export const state = structuredClone(sampleState);

export function saveState() {
  // TODO (Step 8): turn `state` into a string with JSON.stringify
  //                and store it with localStorage.setItem(STORAGE_KEY, ...)
}

export function loadState() {
  // TODO (Step 8): read it back with localStorage.getItem(STORAGE_KEY)
  //   - null (first visit)?  keep the sample data, do nothing
  //   - a string?  JSON.parse it inside try { } catch { }
  //     then copy it into state:  Object.assign(state, parsed)
}
