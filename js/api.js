// api.js — Phase 2: every call to the FastAPI backend lives here.
const API_URL = "http://127.0.0.1:8000";

// One helper that every function below uses.
async function request(path, options = {}) {
  const response = await fetch(API_URL + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    const message = typeof error.detail === "string" ? error.detail : "Something went wrong";
    throw new Error(`${message} (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

// ---------- Worked example ----------
export function createTrip(name) {
  return request("/trips", { method: "POST", body: JSON.stringify({ name }) });
}

// ---------- TODO: one small function per endpoint ----------
// export function getTrip(tripId) { ... }
// export function addMember(tripId, name) { ... }
// export function addExpense(tripId, expense) { ... }
// export function deleteExpense(tripId, expenseId) { ... }
// export function getSettlement(tripId) { ... }
