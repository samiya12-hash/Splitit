// Run from the project folder:   node js/logic.test.js
import { calculateBalances, settleUp } from "./logic.js";
import { sampleState } from "./state.js";

let passed = 0, failed = 0;
function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  ok ? passed++ : failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) console.log("      expected:", expected, "\n      got:     ", actual);
}

// 1. The Cox's Bazar trip from the design
const trip = calculateBalances(sampleState.members, sampleState.expenses);
check("trip balances", trip, { m1: 0, m2: -800, m3: 2800, m4: -2000 });
check("trip settle-up", settleUp(trip), [
  { from: "m4", to: "m3", amount: 2000 },
  { from: "m2", to: "m3", amount: 800 },
]);

// 2. Not everyone shares every expense
const people = [{ id: "a" }, { id: "b" }, { id: "c" }];
const bills = [
  { amount: 900, paidBy: "a", splitBetween: ["a", "b", "c"] },
  { amount: 300, paidBy: "b", splitBetween: ["b", "c"] },
];
const partial = calculateBalances(people, bills);
check("partial split balances", partial, { a: 600, b: -150, c: -450 });
check("partial split settle-up", settleUp(partial), [
  { from: "c", to: "a", amount: 450 },
  { from: "b", to: "a", amount: 150 },
]);

// 3. Money never appears or disappears
const sum = Object.values(trip ?? {}).reduce((total, v) => total + v, 0);
check("balances sum to 0", Math.round(sum), 0);

// 4. Amounts that don't divide evenly
const odd = calculateBalances(
  [{ id: "x" }, { id: "y" }, { id: "z" }],
  [{ amount: 1000, paidBy: "x", splitBetween: ["x", "y", "z"] }],
);
check("rounding to 2 decimals", odd, { x: 666.67, y: -333.33, z: -333.33 });

// 5. Nothing to settle
check("no expenses", settleUp(calculateBalances(people, [])), []);

console.log(`\n${passed} passed, ${failed} failed`);
