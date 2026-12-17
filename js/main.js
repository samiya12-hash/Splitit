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

memberForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = memberForm.elements.name.value.trim();
  if (name === "") {
    showError("#member-error", "Type a name first!");
    return;
  }

  const button = memberForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Saving…";

  try {
    await api.addMember(tripId, name);
    memberForm.reset();
    toggleMemberForm(false);
    await reload();
  } catch (err) {
    showError("#member-error", err.message);
  } finally {
    button.disabled = false;
    button.textContent = "Save";
  }
});

document.querySelector("#member-list").addEventListener("click", async (event) => {
  const button = event.target.closest(".remove");
  if (!button) return;
  const id = button.closest("li").dataset.id;

  try {
    await api.deleteMember(tripId, id);
    await reload();
  } catch (err) {
    showError("#member-error", err.message);
  }
});

const expenseForm = document.querySelector("#expense-form");

expenseForm.addEventListener("submit", async (event) => {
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

 const button = expenseForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Saving…";

  try {
    await api.addExpense(tripId, {
      title: title,
      amount: amount,
      paidBy: paidBy,
      splitBetween: splitBetween,
      category: "other",
    });
    showError("#expense-error", "");
    expenseForm.reset();          // reset BEFORE reload, like before
    await reload();
  } catch (err) {
    showError("#expense-error", err.message);
  } finally {
    button.disabled = false;
    button.textContent = "+ Add it!";
  }
});
// ---------- Delete an expense (event delegation, like removing a friend) ----------
document.querySelector("#expense-list").addEventListener("click", async(event) => {
  const button = event.target.closest(".delete");
  if (!button) return;               // the click was not on a × button

  const id = button.closest("li").dataset.id;
  const expense = state.expenses.find((e) => e.id === id);
  if (!confirm(`Delete "${expense.title}"?`)) return;

  try {
    await api.deleteExpense(tripId, id);
    await reload();
  } catch (err) {
    showError("#expense-error", err.message);
  }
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
document.querySelector("#payment-list").addEventListener("click", async (event) => {
  const button = event.target.closest(".paid");
  if (!button) return;
  const from = button.dataset.from;
  const to = button.dataset.to;
  const amount = Number(button.dataset.amount);
  const fromName = state.members.find((m) => m.id === from).name;
  const toName = state.members.find((m) => m.id === to).name;

  button.disabled = true;               // no double payments!
  try {
    await api.addExpense(tripId, {
      title: `${fromName} paid ${toName} back`,
      amount: amount,
      paidBy: from,
      splitBetween: [to],
      category: "settlement",
    });
    await reload();
  } catch (err) {
    showError("#app-error", err.message);
    button.disabled = false;
  } 
});
// ---------- TODO Step 8: reset button ----------
// ---------- Share link ----------
const shareButton = document.querySelector("#share-btn");

shareButton.addEventListener("click", async () => {
  const url = location.href;                 // the full address, with ?trip=...

  try {
    if (navigator.share) {                   // phone: open the share menu
      await navigator.share({ title: `${state.trip.name} · splitit`, url: url });
    } else {                                 // laptop: copy the link
      await navigator.clipboard.writeText(url);
      shareButton.textContent = "Link copied!";
      setTimeout(() => (shareButton.textContent = "Share link"), 1500);
    }
  } catch {
    // the user closed the share menu: that's fine, do nothing
  }
});

// ---------- New trip ----------
document.querySelector("#reset-btn").addEventListener("click", async () => {
  const name = prompt("Name your new trip:", "My trip");
  if (name === null) return;            // user pressed Cancel

  try {
    const trip = await api.createTrip(name.trim() || "My trip");
    location.search = `?trip=${trip.id}`;   // go to the new trip
  } catch (err) {
    showError("#app-error", err.message);
  }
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
