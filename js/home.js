import * as api from "./api.js";

const form = document.querySelector("#new-trip-form");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = form.elements.name.value.trim() || "My trip";   // empty → "My trip"

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Creating…";

  try {
    const trip = await api.createTrip(name);
    location.href = `trip.html?trip=${trip.id}`;   // go to the new trip's page
  } catch (err) {
    const box = document.querySelector("#home-error");
    box.textContent = `Couldn't create the trip: ${err.message}. Is the server running?`;
    box.hidden = false;
    button.disabled = false;
    button.textContent = "+ Let's go!";
  }
});