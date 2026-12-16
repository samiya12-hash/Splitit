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


function showError(id, message) {
  const box = document.querySelector(id);
  box.textContent = message;
  box.hidden = !message;     
}

const memberForm = document.querySelector("#member-form");

memberForm.addEventListener("submit", (event) => {
  event.preventDefault();                   

  const name = memberForm.elements.name.value.trim();   

  if (name === "") {
    showError("#member-error", "Type a name first!");
    return;                                   
  }

  const taken = state.members.some(
    (m) => m.name.toLowerCase() === name.toLowerCase()
  );
  if (taken) {
    showError("#member-error", `${name} is already in the squad.`);
    return;
  }

  state.members.push({
    id: crypto.randomUUID(),
    name: name,
    color: COLORS[state.members.length % COLORS.length],
  });

  showError("#member-error", "");   
  saveState();                      
  update();                        
  memberForm.reset();               
});

document.querySelector("#member-list").addEventListener("click", (event) => {
  const button = event.target.closest(".remove");
  if (!button) return;                  

  const id = button.closest("li").dataset.id; 
  const member = state.members.find((m) => m.id === id);
  const used = state.expenses.some(
    (e) => e.paidBy === id || e.splitBetween.includes(id)
  );
  if (used) {
    showError("#member-error", `${member.name} is in an expense, so they can't leave the squad yet.`);
    return;
  }

  state.members = state.members.filter((m) => m.id !== id); 
  showError("#member-error", "");
  saveState();
  update();
});

// ---------- TODO Step 5: add an expense ----------
// ---------- TODO Step 7: copy payments, delete expense ----------
// ---------- TODO Step 8: reset button ----------

loadState();
update();
