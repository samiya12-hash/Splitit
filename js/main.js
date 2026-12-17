// main.js — wires events to state. The golden loop lives here:
//   event -> change state -> saveState() -> update()
import * as api from "./api.js";
import { state, saveState, loadState, COLORS, clearState } from "./state.js";
import { calculateBalances, settleUp } from "./logic.js";
import { render,formatTk } from "./render.js";

function update() {
  const balances = calculateBalances(state.members, state.expenses) ?? {};
  const payments = settleUp(balances) ?? [];
  render(state, balances, payments);
  showError("#member-error", "");   // a successful change clears the old squad error
}


function showError(id, message) {
  const box = document.querySelector(id);
  box.textContent = message;
  box.hidden = !message;     
}

const memberForm = document.querySelector("#member-form");
const showMemberForm = document.querySelector("#show-member-form");

// Open or close the name box in "The squad"
function toggleMemberForm(open) {
  memberForm.hidden = !open;
  showMemberForm.textContent = open ? "Close" : "+ Add";
  showMemberForm.setAttribute("aria-expanded", open);   // tells screen readers
  showError("#member-error", "");
  if (open) memberForm.elements.name.focus();           // ready to type
}

showMemberForm.addEventListener("click", () => {
  toggleMemberForm(memberForm.hidden);   // hidden now? then open it
});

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

  saveState();                      
  update();                        
  memberForm.reset();               
  toggleMemberForm(false);   // close the box (this clears the error too)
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

const expenseForm = document.querySelector("#expense-form");

expenseForm.addEventListener("submit", (event) => {
  event.preventDefault();

  // 1. read the form (each key is an input's name="...")
  const data = new FormData(expenseForm);
  const title = data.get("title").trim();
  const amount = Number(data.get("amount"));        // form values are always text
  const paidBy = data.get("paidBy");                // null if nobody is chosen
  const splitBetween = data.getAll("splitBetween"); // a list of member ids

  // 2. check it
  if (title === "") {
    showError("#expense-error", "What was it for?");
    return;
  }
  if (!(amount > 0)) {
    showError("#expense-error", "Type an amount bigger than 0.");
    return;
  }
  if (!paidBy) {
    showError("#expense-error", "Who paid?");
    return;
  }
  if (splitBetween.length === 0) {
    showError("#expense-error", "Pick at least one person to split with.");
    return;
  }

  // 3. change state
  state.expenses.push({
    id: crypto.randomUUID(),
    title: title,
    amount: amount,
    paidBy: paidBy,
    splitBetween: splitBetween,
    category: "other",
  });

  // 4. save and redraw
  showError("#expense-error", "");
  saveState();
  expenseForm.reset();   // before update(): reset() unticks the chips,
  update();              // then update() draws them ticked again
});

// ---------- Delete an expense (event delegation, like removing a friend) ----------
document.querySelector("#expense-list").addEventListener("click", (event) => {
  const button = event.target.closest(".delete");
  if (!button) return;               // the click was not on a × button

  const id = button.closest("li").dataset.id;
  const expense = state.expenses.find((e) => e.id === id);
  if (!confirm(`Delete "${expense.title}"?`)) return;
  state.expenses = state.expenses.filter((e) => e.id !== id);
  saveState();
  update();
});

// ---------- TODO Step 7: copy payments ----------
const copyButton = document.querySelector("#copy-btn");

copyButton.addEventListener("click", async () => {
  // 1. Work out the payments: the same maths update() uses
  const payments = settleUp(calculateBalances(state.members, state.expenses));

  // 2. A tiny helper: id → name
  const nameOf = (id) => state.members.find((m) => m.id === id).name;

  // 3. One line of text per payment
  const lines = payments.map(
    (p) => `${nameOf(p.from)} pays ${nameOf(p.to)} ${formatTk(p.amount)}`
  );

  // 4. Put the lines together, one per row ("\n" = new line)
  const text = lines.length > 0 ? lines.join("\n") : "Everyone is all square!";

  // 5. Copy: this might fail, so try/catch
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = "Copied!";
  } catch {
    copyButton.textContent = "Couldn't copy";
  }

  // 6. Put the label back after 2 seconds (2000 milliseconds)
  setTimeout(() => {
    copyButton.textContent = "Copy";
  }, 1500);
});

// ---------- Paid! button (event delegation) ----------
document.querySelector("#payment-list").addEventListener("click", (event) => {
  const button = event.target.closest(".paid");      // the class you gave the Paid! button
  if (!button) return;

  // read back what renderPayments stored on the button
  const from = button.dataset.from;
  const to = button.dataset.to;
  const amount = Number(button.dataset.amount);        // dataset values are strings!

  const fromName = state.members.find((m) => m.id === from).name;
  const toName = state.members.find((m) => m.id === to).name;

  state.expenses.push({
    id: crypto.randomUUID(),
    title: `${fromName} paid ${toName} back`,
    amount: amount,
    paidBy: from,              // who handed over the money?
    splitBetween: [to],      // who "received" it? (an array with one id)
    category: "settlement",   // marks it as a payback, not real spending
  });

  saveState();
  update();
});
// ---------- TODO Step 8: reset button ----------


document.querySelector("#reset-btn").addEventListener("click", () => {
  const sure = confirm("Start over? This deletes every friend and expense.");
  if (!sure) return;                 // user clicked Cancel → do nothing

  clearState();                             // empty the state
  showError("#member-error", "");    // hide any old error messages
  showError("#expense-error", "");
  saveState();
  update();                             // redraw the page from the (now empty) state
});
// which trip? read ?trip=... from the address bar (BOM: location)
const tripId = new URLSearchParams(location.search).get("trip");

// ask the server for the latest data, copy it into state, redraw
async function reload() {
  const fresh = await api.getTrip(tripId);
  Object.assign(state, fresh);
  update();
}

async function start() {
  try {
    if (!tripId) {
      // no trip in the URL yet → make one and put its id in the address bar
      const name = prompt("Name your trip:", "My trip") || "My trip";
      const trip = await api.createTrip(name);
      location.search = `?trip=${trip.id}`;   // this reloads the page with the new id
      return;
    }
    await reload();
  } catch (err) {
    showError("#app-error", `Couldn't load this trip: ${err.message}. Is the server running?`);
  }
}

start();
