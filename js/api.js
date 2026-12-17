// api.js — Phase 2: every call to the FastAPI backend lives here.
// On my laptop → local server. On GitHub Pages → the Render server.
const IS_LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const API_URL = IS_LOCAL
  ? "http://127.0.0.1:8000"
  : "https://splitit-api-82wb.onrender.com"; 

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
function toState(data) {
  return {
    trip: { id: data.trip.id, name: data.trip.name, dates: "" },
    members: data.members,            // id, name, color: already the same names
    expenses: data.expenses.map((e) => ({
      id: e.id,
      title: e.title,
      amount: e.amount,
      paidBy: e.paid_by,
      splitBetween: e.split_between,
      category: e.category,
    })),
  };
}
export async function getTrip(tripId) {
  const data = await request(`/trips/${tripId}`);
  return toState(data);
}

export function addMember(tripId, name) {
  return request(`/trips/${tripId}/members`, {
    method: "POST",
    body: JSON.stringify({name}),
  });
}

export function deleteMember(tripId, memberId) {
  return request(`/trips/${tripId}/members/${memberId}`, { method: "DELETE" });
}

export function addExpense(tripId, expense) {
  return request(`/trips/${tripId}/expenses`, {
    method: "POST",
    body: JSON.stringify({               // JS names → Python names
      title: expense.title,
      amount: expense.amount,
      paid_by: expense.paidBy,
      split_between: expense.splitBetween,
      category: expense.category,
    }),
  });
}

export function deleteExpense(tripId, expenseId) {
  return request(`/trips/${tripId}/expenses/${expenseId}`, { method: "DELETE" });
}
