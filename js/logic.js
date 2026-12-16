// logic.js — pure functions. NO document, NO querySelector in this file.

/**
 * How much each member is owed (+) or owes (-).
 * @param {{id: string}[]} members
 * @param {{amount: number, paidBy: string, splitBetween: string[]}[]} expenses
 * @returns {Record<string, number>}  e.g. { m1: 0, m2: -800, m3: 2800, m4: -2000 }
 */
export function calculateBalances(members, expenses) {
  // TODO 1: create an empty object and set every member's id to 0
  // TODO 2: loop over expenses:
  //           payer gets            + amount
  //           each id in split gets - amount / splitBetween.length
  // TODO 3: round every balance:  Math.round(value * 100) / 100
  // TODO 4: return the object
  const balances = {};
  for (const m of members) {
    balances[m.id] = 0;
  }

  for (const e of expenses) {
    balances[e.paidBy] += e.amount;
    const share = e.amount/e.splitBetween.length;
    for (const id of e.splitBetween) {
      balances[id]-= share;
    }
  }

  for (const id in balances) {
    balances[id] = Math.round(balances[id]*100)/100;
  }
  return balances;
}

/**
 * Turn balances into the fewest payments (greedy).
 * @param {Record<string, number>} balances
 * @returns {{from: string, to: string, amount: number}[]}
 */
export function settleUp(balances) {
  // TODO: see Step 6 in the guide.
  //   creditors = balance > 0, biggest first
  //   debtors   = balance < 0, biggest debt first (store debt as a positive number)
  //   while both lists have people: pay Math.min(...), record it, subtract,
  //   remove anyone who is (almost) 0  ->  treat anything below 0.01 as 0
    const creditors = Object.entries(balances)
    .filter(([id, value]) => value > 0)
    .map(([id, value]) => ({ id, amount: value }))
    .sort((a, b) => b.amount - a.amount);

  const debtors = Object.entries(balances)
    .filter(([id, value]) => value < 0)
    .map(([id, value]) => ({ id, amount: -value }))
    .sort((a, b) => b.amount - a.amount);

  // 2. the first debtor pays the first creditor, until onelist is empty
  const payments = [];
  while (creditors.length > 0 && debtors.length > 0) {
    const creditor = creditors[0];
    const debtor = debtors[0];
    const amount = Math.round(Math.min(creditor.amount, debtor.amount) * 100) / 100;

    if (amount >= 0.01) {
      payments.push({ from: debtor.id, to: creditor.id, amount });
    }

    creditor.amount -= amount;
    debtor.amount -= amount;

    // 3. anyone who is (almost) 0 is finished: take them off the list
    if (creditor.amount < 0.01) creditors.shift();
    if (debtor.amount < 0.01) debtors.shift();
  }

  return payments;
   
}
