// render.js — draws the page FROM state. Never changes state.

// Helper: make an element with a class and text in one line.
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent = safe for user text
  return node;
}

// 8000 -> "Tk 8,000"   (en-IN groups like 1,00,000 — the way we write lakh)
export const formatTk = (n) => "Tk " + new Intl.NumberFormat("en-IN").format(n);

// ---------- Worked example: copy this pattern for every list ----------
export function renderMembers(members) {
  const list = document.querySelector("#member-list");
  list.innerHTML = "";                                   // 1. clear the old list
  for (const m of members) {                             // 2. loop over the data
    const li = el("li", "member");
    li.dataset.id = m.id;                                // 3. remember who this is
    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;
    const remove = el("button", "remove", "×");
    remove.setAttribute("aria-label", `Remove ${m.name}`);
    li.append(avatar, el("span", "member-name", m.name), remove);
    list.append(li);                                     // 4. put it on the page
  }
}

// ---------- TODO: your turn (same 4 steps each time) ----------
export function renderExpenseForm(members) { /* paid-by radios + split checkboxes */ }
export function renderExpenses(expenses, members) { /* newest first, empty state */ }
export function renderBalances(balances, members) { /* bar width = |value| / max */ }
export function renderPayments(payments, members) { /* "Tania → Nadia  Tk 2,000" */ }

// One function that redraws everything — call it after every change.
export function render(state, balances, payments) {
  renderHero(state);
  renderMembers(state.members);
  renderExpenseForm(state.members);
  renderExpenses(state.expenses, state.members);
  renderBalances(balances, state.members);
  renderPayments(payments, state.members);
}
export function renderHero(state)
{
  document.querySelector("#trip-name").textContent = state.trip.name;
  document.querySelector("#trip-meta").textContent = `${state.trip.dates} · ${state.members.length} legends`;
  const total = state.expenses.reduce((sum,expense)=>sum+expense.amount,0);
  document.querySelector("#trip-total").textContent = formatTk(total);
  const stack = document.querySelector("#avatar-stack");
  stack.innerHTML = "";
  for (const m of state.members){
    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;
    stack.append(avatar);
  }
}