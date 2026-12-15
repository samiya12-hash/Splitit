// main.js — wires events to state. The golden loop lives here:
//   event -> change state -> saveState() -> update()
import { state, saveState, loadState, COLORS } from "./state.js";
import { calculateBalances, settleUp } from "./logic.js";
import { render } from "./render.js";

function update() {
  const balances = calculateBalances(state.members, state.expenses) ?? {};
  const payments = settleUp(balances) ?? [];
  render(state, balances, payments);
}

// ---------- TODO Step 4: add a member ----------
// document.querySelector("#member-form").addEventListener("submit", (event) => {
//   event.preventDefault();            // stop the page from reloading
//   read + trim the name, reject empty or duplicate names,
//   push { id: crypto.randomUUID(), name, color: COLORS[...] } into state.members,
//   saveState(); update(); event.target.reset();
// });

// ---------- TODO Step 4: remove a member (event delegation) ----------
// ONE listener on the <ul>, not one per button:
// document.querySelector("#member-list").addEventListener("click", (event) => {
//   const button = event.target.closest(".remove");
//   if (!button) return;               // the click was not on a × button
//   const id = button.closest("li").dataset.id;
//   ...
// });

// ---------- TODO Step 5: add an expense ----------
// ---------- TODO Step 7: copy payments, delete expense ----------
// ---------- TODO Step 8: reset button ----------

loadState();
update();
