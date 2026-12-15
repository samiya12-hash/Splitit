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
}
