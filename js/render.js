// render.js — draws the page FROM state. Never changes state.

// Helper: make an element with a class and text in one line.
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent = safe for user text
  return node;
}

// 8000 -> "Tk 8,000"   (en-IN groups like 1,00,000 — the way we write lakh)
export const formatTk = (n) => "Tk " + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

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
  const dates = state.trip.dates ? `${state.trip.dates} · ` : "";
document.querySelector("#trip-meta").textContent = `${dates}${state.members.length} legends`;
  const spending = state.expenses.filter((expense) => expense.category !== "settlement");
  const total = spending.reduce((sum, expense) => sum + expense.amount, 0);
  document.querySelector("#trip-total").textContent = formatTk(total);
  const stack = document.querySelector("#avatar-stack");
  stack.innerHTML = "";
  for (const m of state.members){
    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;
    stack.append(avatar);
  }
}
export function renderExpenses(expenses, members) { 
  const list = document.querySelector("#expense-list");
  list.innerHTML = "";
  if(expenses.length===0){
    list.append(el("li", "muted", "No expenses yet. Add one!"));
    return;  
  }
  for (const expense of [...expenses].reverse()){
    const payer = members.find((m)=>m.id===expense.paidBy);
    const each = expense.amount/expense.splitBetween.length;
        const li = el("li", "expense");
    li.dataset.id = expense.id;
    const info = el("div","expense-info");
    info.append(
      el("strong","",expense.title),
      el("span", "muted", `${payer.name} paid · split ${expense.splitBetween.length} ways`)
    );
    const amounts = el("div", "expense-amounts");
    amounts.append(
      el("strong", "", formatTk(expense.amount)),
      el("span", "muted", `${formatTk(each)} each`)
    );
    const remove = el("button", "delete", "×");
    remove.setAttribute("aria-label", `Delete ${expense.title}`);
    li.append(info, amounts, remove);
    list.append(li);
  }
}
export function renderExpenseForm(members) {
  const paidBy = document.querySelector("#paid-by");
  paidBy.innerHTML = "";
  for (const m of members) {
    const label = el("label", "chip");
    const input = el("input");
    input.type = "radio";
    input.name = "paidBy";      
    input.value = m.id;   

    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;
    label.append(input, avatar, m.name);
    paidBy.append(label);
  };

  const splitBetween = document.querySelector("#split-between");
  splitBetween.innerHTML = "";
  for (const m of members) {
    const label = el("label", "chip");

    const input = el("input");
    input.type = "checkbox";        
    input.name = "splitBetween";
    input.value = m.id;
    input.checked = 0;  

    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;

    label.append(input, avatar, m.name);
    splitBetween.append(label);
  }
}
export function renderBalances(balances, members) {
  const list = document.querySelector("#balance-list");
  list.innerHTML = "";

  // the biggest amount, ignoring + / −  (|| 1 avoids dividing by 0 when everyone is 0)
  const max = Math.max(...Object.values(balances).map(Math.abs)) || 1;

  for (const m of members) {                    // loop members, not balances: keeps the squad order
    const value = Math.round(balances[m.id] ?? 0);

    let kind = "square";
    let text = "all square!";
    if (value > 0) { kind = "gets"; text = `+ ${formatTk(value)}`; }
    if (value < 0) { kind = "pays";    text = `− ${formatTk(Math.abs(value))}`; }

    const li = el("li", `balance ${kind}`);
    const avatar = el("span", "avatar", m.name[0].toUpperCase());
    avatar.style.background = m.color;

    const bar = el("span", "bar");
    const fill = el("span", "bar-fill");
    fill.style.width = `${Math.abs(value) / max * 100}%`;
    bar.append(fill);

    li.append(avatar, el("span", "balance-name", m.name), bar, el("span", "balance-amount", text));
    list.append(li);
  }
}
export function renderPayments(payments, members) {
  // 1. FIND + 2. CLEAR
  const list = document.querySelector("#payment-list");
  list.innerHTML = "";

  // nothing to pay? (same idea as "No expenses yet")
  if (payments.length === 0) {
    list.append(el("li", "muted", "Everyone is all square!"));
    return;
  }

  // 3. LOOP
  for (const p of payments) {
    // the payment only has ids, so look up the two people
    const from = members.find((m) => m.id === p.from);
    const to = members.find((m) => m.id === p.to);

    const li = el("li", "payment");

    // two avatars: the payer, then the receiver
    const fromAvatar = el("span", "avatar", from.name[0].toUpperCase());
    fromAvatar.style.background = from.color;
    const toAvatar = el("span", "avatar", to.name[0].toUpperCase());
    toAvatar.style.background = to.color;

    // "Tania pays Nadia " + bold amount
    const text = el("span", "payment-text", `${from.name} pays ${to.name} `);
    text.append(el("strong", "", formatTk(p.amount)));

    // the Paid! button remembers which payment it belongs to
    const button = el("button", "btn btn-pink paid", "Paid!");
    button.dataset.from = p.from;
    button.dataset.to = p.to;
    button.dataset.amount = p.amount;

    // 4. APPEND
    li.append(fromAvatar, toAvatar, text, button);
    list.append(li);
  }
}
